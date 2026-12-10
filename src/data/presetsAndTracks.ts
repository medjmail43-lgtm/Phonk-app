import { AppSettings, AudioSettingsState, EqualizerPreset } from '../types/void';

export const EQ_BAND_FREQS = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
export const EQ_BAND_LABELS = ['31', '62', '125', '250', '500', '1K', '2K', '4K', '8K', '16K'];

// Crisp inline SVG fallback cover when an audio file has no embedded artwork
export const DEFAULT_COVER_DATA_URI =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" fill="none">
      <rect width="400" height="400" fill="#111114"/>
      <circle cx="200" cy="200" r="130" fill="#18181D" stroke="#A855F7" stroke-opacity="0.4" stroke-width="3"/>
      <circle cx="200" cy="200" r="88" stroke="#27272A" stroke-width="2"/>
      <circle cx="200" cy="200" r="46" fill="#09090B" stroke="#A855F7" stroke-width="3"/>
      <circle cx="200" cy="200" r="10" fill="#FFFFFF"/>
    </svg>`
  );

export const BUILT_IN_EQ_PRESETS: EqualizerPreset[] = [
  {
    id: 'phonk',
    name: 'Phonk',
    isCustom: false,
    bands: [6, 5, 3, 0, -1, 1, 3, 4, 2, 1],
    bassBoost: 8,
    virtualizer: 0.45,
    reverb: 0.18,
    saturation: 0.52,
  },
  {
    id: 'brazilian_phonk',
    name: 'Brazilian Phonk',
    isCustom: false,
    bands: [8, 7, 4, 1, -2, 2, 4, 5, 3, 2],
    bassBoost: 11,
    virtualizer: 0.55,
    reverb: 0.14,
    saturation: 0.68,
  },
  {
    id: 'drift_phonk',
    name: 'Drift Phonk',
    isCustom: false,
    bands: [5, 4, 2, 0, 0, 2, 4, 5, 4, 2],
    bassBoost: 7,
    virtualizer: 0.5,
    reverb: 0.22,
    saturation: 0.48,
  },
  {
    id: 'deep_bass',
    name: 'Deep Bass',
    isCustom: false,
    bands: [9, 7, 4, 1, -1, 0, 0, 1, 1, 0],
    bassBoost: 12,
    virtualizer: 0.3,
    reverb: 0.12,
    saturation: 0.38,
  },
  {
    id: 'extra_bass',
    name: 'Extra Bass',
    isCustom: false,
    bands: [10, 8, 5, 2, 0, 0, 1, 2, 2, 1],
    bassBoost: 14,
    virtualizer: 0.35,
    reverb: 0.14,
    saturation: 0.45,
  },
  {
    id: 'hip_hop',
    name: 'Hip-Hop',
    isCustom: false,
    bands: [5, 4, 2, 1, -1, 0, 1, 2, 2, 1],
    bassBoost: 6,
    virtualizer: 0.4,
    reverb: 0.14,
    saturation: 0.25,
  },
  {
    id: 'trap',
    name: 'Trap',
    isCustom: false,
    bands: [7, 6, 3, 0, -1, 1, 2, 4, 4, 3],
    bassBoost: 9,
    virtualizer: 0.5,
    reverb: 0.16,
    saturation: 0.35,
  },
  {
    id: 'electronic',
    name: 'Electronic',
    isCustom: false,
    bands: [4, 3, 1, 0, -1, 1, 2, 3, 4, 4],
    bassBoost: 5,
    virtualizer: 0.65,
    reverb: 0.2,
    saturation: 0.2,
  },
  {
    id: 'rock',
    name: 'Rock',
    isCustom: false,
    bands: [4, 3, 1, -1, -2, 0, 2, 4, 4, 3],
    bassBoost: 3,
    virtualizer: 0.35,
    reverb: 0.15,
    saturation: 0.3,
  },
  {
    id: 'pop',
    name: 'Pop',
    isCustom: false,
    bands: [2, 2, 1, 0, 1, 2, 2, 2, 2, 1],
    bassBoost: 2,
    virtualizer: 0.4,
    reverb: 0.12,
    saturation: 0.15,
  },
  {
    id: 'classical',
    name: 'Classical',
    isCustom: false,
    bands: [0, 0, 0, 1, 1, 0, 1, 2, 3, 3],
    bassBoost: 0,
    virtualizer: 0.6,
    reverb: 0.28,
    saturation: 0.05,
  },
  {
    id: 'jazz',
    name: 'Jazz',
    isCustom: false,
    bands: [2, 1, 0, 1, 2, 2, 1, 2, 3, 2],
    bassBoost: 2,
    virtualizer: 0.45,
    reverb: 0.22,
    saturation: 0.12,
  },
  {
    id: 'vocal',
    name: 'Vocal',
    isCustom: false,
    bands: [-3, -2, -1, 1, 3, 4, 4, 3, 1, 0],
    bassBoost: 0,
    virtualizer: 0.25,
    reverb: 0.14,
    saturation: 0.1,
  },
  {
    id: 'balanced',
    name: 'Balanced',
    isCustom: false,
    bands: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    bassBoost: 0,
    virtualizer: 0.2,
    reverb: 0.1,
    saturation: 0.15,
  },
];

export const DEFAULT_AUDIO_SETTINGS: AudioSettingsState = {
  eqEnabled: true,
  eqBands: [...BUILT_IN_EQ_PRESETS[0].bands],
  activePresetId: 'phonk',
  bassBoostEnabled: true,
  bassBoost: BUILT_IN_EQ_PRESETS[0].bassBoost,
  virtualizerEnabled: true,
  virtualizer: BUILT_IN_EQ_PRESETS[0].virtualizer,
  reverbMix: BUILT_IN_EQ_PRESETS[0].reverb,
  saturation: BUILT_IN_EQ_PRESETS[0].saturation,
  speed: 1.0,
  preservePitch: false,
  balance: 0,
  crossfadeSeconds: 1.5,
  normalizeVolume: true,
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  playerLayout: 'classic',
  visualizer: {
    style: 'bars',
    sensitivity: 1.2,
    speed: 1.0,
    bgOpacity: 0.65,
  },
  autoScanOnStart: true,
  minTrackDurationSec: 10,
  excludedFolders: ['Notifications', 'Ringtones', 'Alarms'],
  resumePlayback: true,
  pauseOnDisconnect: true,
  gaplessPlayback: true,
  librarySortBy: 'addedAt',
  librarySortAsc: false,
};
