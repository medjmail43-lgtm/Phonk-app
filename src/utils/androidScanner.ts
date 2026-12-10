import { DEFAULT_COVER_DATA_URI } from '../data/presetsAndTracks';
import { Track } from '../types/void';

interface AndroidMediaItem {
  id: string;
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

interface VoidMediaScannerBridge {
  checkAudioPermission(): Promise<{ granted: boolean }>;
  requestAudioPermission(): Promise<{ granted: boolean }>;
  scanAudio(opts: {
    minDurationSec: number;
    excludedFolders: string[];
  }): Promise<{ tracks: AndroidMediaItem[] }>;
}

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  convertFileSrc?: (filePath: string) => string;
  Plugins?: {
    VoidMediaScanner?: VoidMediaScannerBridge;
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
    title: item.title,
    artist: item.artist,
    album: item.album,
    genre: item.genre || 'Music',
    folder: item.folder || 'Music',
    bpm: 0,
    duration: Math.max(1, item.duration || 0),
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
