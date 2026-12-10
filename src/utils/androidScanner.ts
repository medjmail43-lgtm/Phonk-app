import { DEFAULT_COVER_DATA_URI } from '../data/presetsAndTracks';
import { AudioSettingsState, RepeatMode, Track } from '../types/void';

interface AndroidMediaItem {
  id: string;
  albumId?: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  folder: string;
  duration: number;
  filePath: string;
  coverPath?: string;
  addedAt: number;
  fileSize?: number;
  mimeType?: string;
  lyrics?: string;
}

interface PluginListenerHandle {
  remove: () => Promise<void> | void;
}

interface VoidMediaScannerBridge {
  checkAudioPermission(): Promise<{ granted: boolean }>;
  requestAudioPermission(): Promise<{ granted: boolean }>;
  scanAudio(opts: {
    minDurationSec: number;
    excludedFolders: string[];
  }): Promise<{ tracks: AndroidMediaItem[] }>;
  addListener?: (
    eventName: string,
    cb: (data: { covers?: Record<string, string> }) => void
  ) => Promise<PluginListenerHandle> | PluginListenerHandle;
}

export interface NativePlaybackStatePayload {
  isPlaying: boolean;
  currentIndex: number;
  trackId: string;
  currentTime: number;
  duration: number;
}

interface VoidNativeAudioBridge {
  setQueue(opts: {
    tracks: {
      id: string;
      title: string;
      artist: string;
      album: string;
      filePath: string;
      coverPath: string;
      duration: number;
    }[];
    currentIndex: number;
    shuffle: boolean;
    repeatMode: RepeatMode;
  }): Promise<void>;
  setModes(opts: {
    shuffle: boolean;
    repeatMode: RepeatMode;
    pauseOnDisconnect: boolean;
  }): Promise<void>;
  playIndex(opts: { index: number }): Promise<void>;
  togglePlayPause(): Promise<{ isPlaying: boolean }>;
  pause(): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
  seek(opts: { seconds: number }): Promise<void>;
  setVolumeBalance(opts: { volume: number; balance: number }): Promise<void>;
  setAudioSettings(opts: {
    eqEnabled: boolean;
    eqBands: number[];
    bassBoostEnabled: boolean;
    bassBoost: number;
    virtualizerEnabled: boolean;
    virtualizer: number;
    speed: number;
    preservePitch: boolean;
  }): Promise<void>;
  getState(): Promise<NativePlaybackStatePayload>;
  addListener?: (
    eventName: string,
    cb: (data: NativePlaybackStatePayload) => void
  ) => Promise<PluginListenerHandle> | PluginListenerHandle;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  convertFileSrc?: (filePath: string) => string;
  Plugins?: {
    VoidMediaScanner?: VoidMediaScannerBridge;
    VoidNativeAudio?: VoidNativeAudioBridge;
  };
}

function getCapacitor(): CapacitorGlobal | undefined {
  return (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
}

export function isNativeAndroid(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) {
    return !cap.getPlatform || cap.getPlatform() === 'android';
  }
  return !!cap.Plugins?.VoidMediaScanner;
}

export function isNativeAudioAvailable(): boolean {
  return isNativeAndroid() && !!getCapacitor()?.Plugins?.VoidNativeAudio;
}

export function convertNativeFileSrc(filePath: string): string {
  const cap = getCapacitor();
  if (cap?.convertFileSrc) {
    return cap.convertFileSrc(filePath);
  }
  return filePath;
}

export async function checkNativeAudioPermission(): Promise<boolean> {
  const scanner = getCapacitor()?.Plugins?.VoidMediaScanner;
  if (!scanner) return false;
  try {
    const res = await scanner.checkAudioPermission();
    return !!res?.granted;
  } catch {
    return false;
  }
}

export async function requestNativeAudioPermission(): Promise<boolean> {
  const scanner = getCapacitor()?.Plugins?.VoidMediaScanner;
  if (!scanner) return false;
  try {
    const res = await scanner.requestAudioPermission();
    return !!res?.granted;
  } catch {
    return false;
  }
}

export async function scanNativeAndroidMediaStore(
  minDurationSec: number,
  excludedFolders: string[]
): Promise<Track[]> {
  const scanner = getCapacitor()?.Plugins?.VoidMediaScanner;
  if (!scanner) return [];
  const res = await scanner.scanAudio({ minDurationSec, excludedFolders });
  const items = Array.isArray(res?.tracks) ? res.tracks : [];
  return items.map((item) => ({
    id: item.id,
    albumId: item.albumId,
    title: item.title,
    artist: item.artist,
    album: item.album,
    genre: item.genre || 'Music',
    folder: item.folder || 'Music',
    bpm: 0,
    duration: Math.max(1, item.duration || 0),
    coverPath: item.coverPath || '',
    coverUrl:
      item.coverPath && item.coverPath.length > 0
        ? convertNativeFileSrc(item.coverPath)
        : DEFAULT_COVER_DATA_URI,
    isLocal: true,
    isFavorite: false,
    playCount: 0,
    lastPlayedAt: 0,
    addedAt: item.addedAt || Date.now(),
    lyrics: item.lyrics,
    mimeType: item.mimeType,
    fileSize: item.fileSize,
    filePath: item.filePath,
    source: 'android',
  }));
}

export function subscribeCoverUpdates(
  onCovers: (albumIdToPath: Record<string, string>) => void
): () => void {
  const scanner = getCapacitor()?.Plugins?.VoidMediaScanner;
  if (!scanner?.addListener) return () => {};
  let handle: PluginListenerHandle | null = null;
  let removed = false;

  Promise.resolve(
    scanner.addListener('coversUpdated', (payload) => {
      if (payload?.covers && Object.keys(payload.covers).length > 0) {
        onCovers(payload.covers);
      }
    })
  )
    .then((h) => {
      if (removed) {
        void h?.remove?.();
      } else {
        handle = h;
      }
    })
    .catch(() => {});

  return () => {
    removed = true;
    void handle?.remove?.();
  };
}

export async function setNativeQueue(
  tracks: Track[],
  currentIndex: number,
  shuffle: boolean,
  repeatMode: RepeatMode
): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.setQueue({
      tracks: tracks.map((tr) => ({
        id: tr.id,
        title: tr.title,
        artist: tr.artist,
        album: tr.album,
        filePath: tr.filePath || '',
        coverPath: tr.coverPath || '',
        duration: tr.duration,
      })),
      currentIndex,
      shuffle,
      repeatMode,
    });
  } catch {
    // Ignore native bridge error
  }
}

export async function setNativeModes(
  shuffle: boolean,
  repeatMode: RepeatMode,
  pauseOnDisconnect: boolean
): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.setModes({ shuffle, repeatMode, pauseOnDisconnect });
  } catch {
    // Ignore
  }
}

export async function playNativeIndex(index: number): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.playIndex({ index });
  } catch {
    // Ignore
  }
}

export async function toggleNativePlayPause(): Promise<boolean> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return false;
  try {
    const res = await audio.togglePlayPause();
    return !!res?.isPlaying;
  } catch {
    return false;
  }
}

export async function pauseNative(): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.pause();
  } catch {
    // Ignore
  }
}

export async function nextNative(): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.next();
  } catch {
    // Ignore
  }
}

export async function prevNative(): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.previous();
  } catch {
    // Ignore
  }
}

export async function seekNative(seconds: number): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.seek({ seconds });
  } catch {
    // Ignore
  }
}

export async function setNativeVolumeBalance(volume: number, balance: number): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.setVolumeBalance({ volume, balance });
  } catch {
    // Ignore
  }
}

export async function setNativeAudioSettings(s: AudioSettingsState): Promise<void> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return;
  try {
    await audio.setAudioSettings({
      eqEnabled: s.eqEnabled,
      eqBands: s.eqBands,
      bassBoostEnabled: s.bassBoostEnabled,
      bassBoost: Math.round(s.bassBoost),
      virtualizerEnabled: s.virtualizerEnabled,
      virtualizer: s.virtualizer,
      speed: s.speed,
      preservePitch: s.preservePitch,
    });
  } catch {
    // Ignore
  }
}

export async function getNativeState(): Promise<NativePlaybackStatePayload | null> {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio) return null;
  try {
    return await audio.getState();
  } catch {
    return null;
  }
}

export function subscribeNativePlaybackState(
  onState: (state: NativePlaybackStatePayload) => void
): () => void {
  const audio = getCapacitor()?.Plugins?.VoidNativeAudio;
  if (!audio?.addListener) return () => {};
  let handle: PluginListenerHandle | null = null;
  let removed = false;

  Promise.resolve(
    audio.addListener('playbackState', (state) => {
      onState(state);
    })
  )
    .then((h) => {
      if (removed) {
        void h?.remove?.();
      } else {
        handle = h;
      }
    })
    .catch(() => {});

  return () => {
    removed = true;
    void handle?.remove?.();
  };
}
