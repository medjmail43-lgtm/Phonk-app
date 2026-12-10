import { EQ_BAND_FREQS } from '../data/presetsAndTracks';
import { AudioSettingsState, Track } from '../types/void';
import { convertNativeFileSrc } from '../utils/androidScanner';
import { getLocalTrackBlob } from '../utils/voidDb';

type TimeCallback = (currentTime: number, duration: number) => void;
type EndCallback = () => void;
type ErrorCallback = (message: string) => void;

export class VoidAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private crossfadeGain: GainNode | null = null;
  private mediaBus: GainNode | null = null;

  private bassFilter: BiquadFilterNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private shaper: WaveShaperNode | null = null;

  private virtualizerDry: GainNode | null = null;
  private virtualizerWet: GainNode | null = null;
  private splitter: ChannelSplitterNode | null = null;
  private merger: ChannelMergerNode | null = null;
  private delayL: DelayNode | null = null;
  private delayR: DelayNode | null = null;

  private reverbDry: GainNode | null = null;
  private reverbWet: GainNode | null = null;
  private convolver: ConvolverNode | null = null;

  private panner: StereoPannerNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private limiterBypassDry: GainNode | null = null;
  private limiterWet: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private mediaSource: MediaElementAudioSourceNode | null = null;
  private activeObjectUrl: string | null = null;

  private currentTrack: Track | null = null;
  private audioSettings: AudioSettingsState | null = null;
  private isPlayingState = false;
  private volume = 0.88;

  private onTimeUpdate: TimeCallback | null = null;
  private onTrackEnded: EndCallback | null = null;
  private onPlaybackError: ErrorCallback | null = null;

  public setCallbacks(
    onTimeUpdate: TimeCallback,
    onTrackEnded: EndCallback,
    onPlaybackError?: ErrorCallback
  ) {
    this.onTimeUpdate = onTimeUpdate;
    this.onTrackEnded = onTrackEnded;
    this.onPlaybackError = onPlaybackError ?? null;
  }

  private ensureContext() {
    if (this.ctx) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.mediaBus = ctx.createGain();
    this.crossfadeGain = ctx.createGain();
    this.crossfadeGain.gain.value = 1.0;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.volume;

    // 1. Bass Boost Lowshelf (85 Hz)
    this.bassFilter = ctx.createBiquadFilter();
    this.bassFilter.type = 'lowshelf';
    this.bassFilter.frequency.value = 85;
    this.bassFilter.gain.value = 6;

    // 2. 10-Band Equalizer
    this.eqFilters = EQ_BAND_FREQS.map((freq, idx) => {
      const f = ctx.createBiquadFilter();
      f.type = idx === 0 ? 'lowshelf' : idx === EQ_BAND_FREQS.length - 1 ? 'highshelf' : 'peaking';
      f.frequency.value = freq;
      f.Q.value = 1.25;
      f.gain.value = 0;
      return f;
    });

    // 3. Analog Saturation WaveShaper
    this.shaper = ctx.createWaveShaper();
    this.shaper.oversample = '2x';
    this.shaper.curve = this.makeSaturationCurve(0.25);

    // 4. Stereo Virtualizer (Haas spatial delay network)
    this.virtualizerDry = ctx.createGain();
    this.virtualizerWet = ctx.createGain();
    this.virtualizerDry.gain.value = 1;
    this.virtualizerWet.gain.value = 0.3;

    this.splitter = ctx.createChannelSplitter(2);
    this.merger = ctx.createChannelMerger(2);
    this.delayL = ctx.createDelay(0.05);
    this.delayR = ctx.createDelay(0.05);
    this.delayL.delayTime.value = 0.004;
    this.delayR.delayTime.value = 0.013;

    // 5. Convolver Reverb
    this.reverbDry = ctx.createGain();
    this.reverbWet = ctx.createGain();
    this.reverbDry.gain.value = 0.9;
    this.reverbWet.gain.value = 0.16;

    this.convolver = ctx.createConvolver();
    this.convolver.buffer = this.createReverbImpulse(ctx, 2.2, 2.7);

    // 6. Stereo Panner (Balance)
    this.panner = ctx.createStereoPanner();
    this.panner.pan.value = 0;

    // 7. Volume Normalization / Limiter
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -10;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 6;
    this.compressor.attack.value = 0.003;
    this.compressor.release.value = 0.2;

    this.limiterWet = ctx.createGain();
    this.limiterBypassDry = ctx.createGain();
    this.limiterWet.gain.value = 1;
    this.limiterBypassDry.gain.value = 0;

    // 8. Real-time Analyser
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;

    // Signal Routing Graph
    this.mediaBus.connect(this.bassFilter);

    let chain: AudioNode = this.bassFilter;
    for (const eq of this.eqFilters) {
      chain.connect(eq);
      chain = eq;
    }
    chain.connect(this.shaper);

    // Virtualizer parallel path
    this.shaper.connect(this.virtualizerDry);
    this.shaper.connect(this.splitter);
    this.splitter.connect(this.delayL, 0);
    this.splitter.connect(this.delayR, 1);
    this.delayL.connect(this.merger, 0, 1);
    this.delayR.connect(this.merger, 0, 0);
    this.merger.connect(this.virtualizerWet);

    const postVirt = ctx.createGain();
    this.virtualizerDry.connect(postVirt);
    this.virtualizerWet.connect(postVirt);

    // Reverb parallel path
    postVirt.connect(this.reverbDry);
    postVirt.connect(this.convolver);
    this.convolver.connect(this.reverbWet);

    const postVerb = ctx.createGain();
    this.reverbDry.connect(postVerb);
    this.reverbWet.connect(postVerb);

    // Panner -> Limiter -> Crossfade -> Master -> Analyser -> Destination
    postVerb.connect(this.panner);
    this.panner.connect(this.compressor);
    this.compressor.connect(this.limiterWet);
    this.panner.connect(this.limiterBypassDry);

    this.limiterWet.connect(this.crossfadeGain);
    this.limiterBypassDry.connect(this.crossfadeGain);

    this.crossfadeGain.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    const audioEl = new Audio();
    audioEl.crossOrigin = 'anonymous';
    audioEl.preload = 'auto';

    audioEl.addEventListener('ended', () => {
      this.isPlayingState = false;
      this.onTrackEnded?.();
    });

    audioEl.addEventListener('timeupdate', () => {
      if (this.currentTrack && this.audioEl) {
        this.onTimeUpdate?.(
          this.audioEl.currentTime,
          Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : this.currentTrack.duration
        );
      }
    });

    audioEl.addEventListener('error', () => {
      this.isPlayingState = false;
      this.onPlaybackError?.('Unable to decode or access this audio file.');
    });

    this.mediaSource = ctx.createMediaElementSource(audioEl);
    this.mediaSource.connect(this.mediaBus);
    this.audioEl = audioEl;

    if (this.audioSettings) {
      this.applySettings(this.audioSettings);
    }
  }

  private makeSaturationCurve(amount: number): Float32Array<ArrayBuffer> {
    const k = Math.max(0.02, amount) * 38;
    const samples = 2048;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private createReverbImpulse(ctx: AudioContext, duration: number, decay: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * duration);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const channelData = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const n = (length - i) / length;
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(n, decay);
      }
    }
    return impulse;
  }

  public applySettings(s: AudioSettingsState) {
    this.audioSettings = s;
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (this.bassFilter) {
      this.bassFilter.gain.setTargetAtTime(s.bassBoostEnabled ? s.bassBoost : 0, now, 0.03);
    }

    if (this.eqFilters.length === 10) {
      this.eqFilters.forEach((f, idx) => {
        f.gain.setTargetAtTime(s.eqEnabled ? (s.eqBands[idx] ?? 0) : 0, now, 0.03);
      });
    }

    if (this.shaper) {
      this.shaper.curve = this.makeSaturationCurve(s.saturation);
    }

    if (this.virtualizerDry && this.virtualizerWet) {
      const virt = s.virtualizerEnabled ? Math.min(0.8, Math.max(0, s.virtualizer)) : 0;
      this.virtualizerWet.gain.setTargetAtTime(virt * 0.65, now, 0.03);
      this.virtualizerDry.gain.setTargetAtTime(1 - virt * 0.25, now, 0.03);
    }

    if (this.reverbDry && this.reverbWet) {
      const wet = Math.min(0.85, Math.max(0, s.reverbMix));
      this.reverbWet.gain.setTargetAtTime(wet, now, 0.04);
      this.reverbDry.gain.setTargetAtTime(1 - wet * 0.3, now, 0.04);
    }

    if (this.panner) {
      this.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, s.balance)), now, 0.02);
    }

    if (this.limiterWet && this.limiterBypassDry) {
      this.limiterWet.gain.setTargetAtTime(s.normalizeVolume ? 1 : 0, now, 0.03);
      this.limiterBypassDry.gain.setTargetAtTime(s.normalizeVolume ? 0 : 1, now, 0.03);
    }

    if (this.audioEl) {
      this.audioEl.playbackRate = s.speed;
      const elWithPitch = this.audioEl as HTMLAudioElement & {
        preservesPitch?: boolean;
        webkitPreservesPitch?: boolean;
      };
      elWithPitch.preservesPitch = s.preservePitch;
      elWithPitch.webkitPreservesPitch = s.preservePitch;
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public getFrequencyData(outArray: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteFrequencyData(outArray);
    return true;
  }

  public getTimeDomainData(outArray: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser) return false;
    this.analyser.getByteTimeDomainData(outArray);
    return true;
  }

  public async loadAndPlay(track: Track, startAt = 0): Promise<boolean> {
    this.ensureContext();
    if (!this.ctx || !this.audioEl) return false;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    const fadeSec = this.audioSettings?.crossfadeSeconds ?? 0;
    if (this.crossfadeGain && fadeSec > 0.2) {
      const now = this.ctx.currentTime;
      this.crossfadeGain.gain.cancelScheduledValues(now);
      this.crossfadeGain.gain.setValueAtTime(0.05, now);
      this.crossfadeGain.gain.linearRampToValueAtTime(1.0, now + Math.min(fadeSec, 2.5));
    }

    this.audioEl.pause();
    this.isPlayingState = false;
    this.currentTrack = track;

    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }

    let srcUrl: string | null = null;
    if (track.filePath) {
      srcUrl = convertNativeFileSrc(track.filePath);
    } else {
      const blob = await getLocalTrackBlob(track.id);
      if (blob) {
        this.activeObjectUrl = URL.createObjectURL(blob);
        srcUrl = this.activeObjectUrl;
      }
    }

    if (!srcUrl) {
      this.onPlaybackError?.('Audio file not found on device.');
      return false;
    }

    this.audioEl.src = srcUrl;
    this.audioEl.playbackRate = this.audioSettings?.speed ?? 1.0;
    const elWithPitch = this.audioEl as HTMLAudioElement & {
      preservesPitch?: boolean;
      webkitPreservesPitch?: boolean;
    };
    const preserve = this.audioSettings?.preservePitch ?? false;
    elWithPitch.preservesPitch = preserve;
    elWithPitch.webkitPreservesPitch = preserve;
    this.audioEl.currentTime = startAt;

    try {
      await this.audioEl.play();
      this.isPlayingState = true;
      return true;
    } catch {
      this.isPlayingState = false;
      return false;
    }
  }

  public async togglePlayPause(track: Track): Promise<boolean> {
    this.ensureContext();
    if (!this.ctx || !this.audioEl) return false;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (!this.currentTrack || this.currentTrack.id !== track.id) {
      return this.loadAndPlay(track, 0);
    }

    if (this.isPlayingState) {
      this.pause();
      return false;
    } else {
      try {
        await this.audioEl.play();
        this.isPlayingState = true;
        return true;
      } catch {
        this.isPlayingState = false;
        return false;
      }
    }
  }

  public pause() {
    this.isPlayingState = false;
    this.audioEl?.pause();
  }

  public seek(seconds: number) {
    if (!this.currentTrack || !this.audioEl) return;
    const maxDur = Number.isFinite(this.audioEl.duration)
      ? this.audioEl.duration
      : this.currentTrack.duration;
    const clamped = Math.max(0, Math.min(seconds, maxDur));
    this.audioEl.currentTime = clamped;
    this.onTimeUpdate?.(clamped, maxDur);
  }

  public dispose() {
    this.audioEl?.pause();
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
