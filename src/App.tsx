import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  Home,
  Library,
  ListMusic,
  Pause,
  Play,
  Search,
  Settings,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import { VoidAudioEngine } from './audio/VoidAudioEngine';
import { EqualizerModal } from './components/EqualizerModal';
import { FullPlayerModal } from './components/FullPlayerModal';
import { HomeView } from './components/HomeView';
import { LibraryView } from './components/LibraryView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PlaylistsView } from './components/PlaylistsView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { VoidLogo } from './components/VoidLogo';
import { useI18n } from './i18n/I18nContext';
import { useTheme } from './theme/ThemeContext';
import { hexToRgba } from './theme/themes';
import {
  AppSettings,
  AudioSettingsState,
  DailyListeningStats,
  EqualizerPreset,
  LibrarySortBy,
  LibrarySubTab,
  NavTab,
  PlayerLayoutId,
  Playlist,
  RepeatMode,
  Track,
} from './types/void';
import {
  checkNativeAudioPermission,
  convertNativeFileSrc,
  getNativeState,
  isNativeAndroid,
  isNativeAudioAvailable,
  nextNative,
  pauseNative,
  playNativeIndex,
  prevNative,
  requestNativeAudioPermission,
  scanNativeAndroidMediaStore,
  seekNative,
  setNativeAudioSettings,
  setNativeModes,
  setNativeQueue,
  setNativeVolumeBalance,
  subscribeCoverUpdates,
  subscribeNativePlaybackState,
  toggleNativePlayPause,
} from './utils/androidScanner';
import {
  collectFilesFromDirectoryHandle,
  deleteLocalTrack,
  exportFullBackupJson,
  getTodayDateKey,
  importFullBackupJson,
  importLocalAudioFiles,
  loadAppSettings,
  loadAudioSettings,
  loadCachedNativeTracks,
  loadCustomPresets,
  loadDailyStats,
  loadDeletedPlaylists,
  loadFavorites,
  loadLastTrackId,
  loadLinkedDirectoryHandle,
  loadLocalTracks,
  loadPlaylists,
  loadPlayStats,
  loadSearchHistory,
  loadTrackMetaOverrides,
  saveAppSettings,
  saveAudioSettings,
  saveCachedNativeTracks,
  saveCustomPresets,
  saveDailyStats,
  saveDeletedPlaylists,
  saveFavorites,
  saveLastTrackId,
  saveLinkedDirectoryHandle,
  savePlaylists,
  savePlayStats,
  saveSearchHistory,
  saveTrackMetaOverrides,
  updateLocalTrackRecord,
} from './utils/voidDb';

async function probeAudioDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 180;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(180);
    };
    audio.src = url;
  });
}

export default function App() {
  const { t } = useI18n();
  const { activeTheme, config: themeConfig } = useTheme();

  const engineRef = useRef<VoidAudioEngine | null>(null);
  const filePickerRef = useRef<HTMLInputElement | null>(null);
  const folderPickerRef = useRef<HTMLInputElement | null>(null);
  const lastRecordedNativeTrackRef = useRef<string | null>(null);
  const lastSyncedQueueSigRef = useRef<string>('');
  const dailyStatsRef = useRef<DailyListeningStats>(loadDailyStats());

  // Navigation & Modals
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [librarySubTab, setLibrarySubTab] = useState<LibrarySubTab>('songs');
  const [libraryGroupFilter, setLibraryGroupFilter] = useState<string | null>(null);
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [fullPlayerOpen, setFullPlayerOpen] = useState(false);
  const [equalizerOpen, setEqualizerOpen] = useState(false);

  // Instant Cached Device Tracks (0ms startup, zero demo songs)
  const [nativeTracks, setNativeTracks] = useState<Track[]>(() => loadCachedNativeTracks());
  const [indexedDbTracks, setIndexedDbTracks] = useState<Track[]>([]);

  // Persistent User Data
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [playlists, setPlaylists] = useState<Playlist[]>(() => loadPlaylists());
  const [deletedPlaylists, setDeletedPlaylists] = useState<Playlist[]>(() => loadDeletedPlaylists());
  const [audioSettings, setAudioSettings] = useState<AudioSettingsState>(() => loadAudioSettings());
  const [customPresets, setCustomPresets] = useState<EqualizerPreset[]>(() => loadCustomPresets());
  const [appSettings, setAppSettings] = useState<AppSettings>(() => loadAppSettings());
  const [searchHistory, setSearchHistory] = useState<string[]>(() => loadSearchHistory());
  const [metaOverrides, setMetaOverrides] = useState(() => loadTrackMetaOverrides());
  const [playStats, setPlayStats] = useState(() => loadPlayStats());
  const [dailyStats, setDailyStats] = useState<DailyListeningStats>(() => dailyStatsRef.current);

  // Playback State
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(() =>
    appSettings.resumePlayback ? loadLastTrackId() : null
  );
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.88);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');

  // Scanning & Sleep Timer
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatusText, setScanStatusText] = useState<string | null>(null);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [sleepEndOfTrack, setSleepEndOfTrack] = useState(false);

  // Keep dailyStatsRef synced
  useEffect(() => {
    dailyStatsRef.current = dailyStats;
  }, [dailyStats]);

  // Real-time listening duration tracker (tracks 1s accurately in ref, commits UI/storage every 5s)
  useEffect(() => {
    if (!isPlaying) {
      saveDailyStats(dailyStatsRef.current);
      return;
    }
    let ticks = 0;
    const timerId = window.setInterval(() => {
      ticks++;
      const today = getTodayDateKey();
      const prev = dailyStatsRef.current;
      const isSameDay = prev.dateKey === today;
      const updated: DailyListeningStats = {
        dateKey: today,
        listenedSecondsToday: (isSameDay ? prev.listenedSecondsToday : 0) + 1,
        playsToday: isSameDay ? prev.playsToday : 0,
        totalListenedSeconds: prev.totalListenedSeconds + 1,
        playedTrackIdsToday: isSameDay ? prev.playedTrackIdsToday : [],
      };
      dailyStatsRef.current = updated;
      if (ticks % 5 === 0) {
        saveDailyStats(updated);
        setDailyStats(updated);
      }
    }, 1000);
    return () => {
      window.clearInterval(timerId);
      saveDailyStats(dailyStatsRef.current);
      setDailyStats(dailyStatsRef.current);
    };
  }, [isPlaying]);

  // Keep Screen Awake via Web Wake Lock API when enabled & playing
  useEffect(() => {
    if (!appSettings.keepScreenAwake || !isPlaying) return;
    const navWake = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!navWake.wakeLock) return;

    let sentinel: { release: () => Promise<void> } | null = null;
    let cancelled = false;

    const acquire = async () => {
      try {
        const lock = await navWake.wakeLock!.request('screen');
        if (cancelled) {
          void lock.release();
        } else {
          sentinel = lock;
        }
      } catch {
        // Ignore if battery saver / browser blocks wake lock
      }
    };

    void acquire();

    const handleVis = () => {
      if (document.visibilityState === 'visible' && !cancelled) {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', handleVis);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVis);
      if (sentinel) {
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
    };
  }, [appSettings.keepScreenAwake, isPlaying]);

  // Merge Real Tracks with Favorites, Play Stats, and Metadata Overrides
  const tracks = useMemo<Track[]>(() => {
    const favSet = new Set(favorites);
    const mergedMap = new Map<string, Track>();
    for (const tr of [...nativeTracks, ...indexedDbTracks]) {
      if (!mergedMap.has(tr.id)) {
        mergedMap.set(tr.id, tr);
      }
    }
    return Array.from(mergedMap.values()).map((tr) => {
      const ov = metaOverrides[tr.id];
      const st = playStats[tr.id];
      return {
        ...tr,
        title: ov?.title ?? tr.title,
        artist: ov?.artist ?? tr.artist,
        album: ov?.album ?? tr.album,
        genre: ov?.genre ?? tr.genre,
        lyrics: ov?.lyrics ?? tr.lyrics,
        coverUrl: ov?.coverUrl ?? tr.coverUrl,
        isFavorite: favSet.has(tr.id),
        playCount: st?.playCount ?? tr.playCount,
        lastPlayedAt: st?.lastPlayedAt ?? tr.lastPlayedAt,
      };
    });
  }, [nativeTracks, indexedDbTracks, favorites, metaOverrides, playStats]);

  const currentTrack = useMemo<Track | null>(() => {
    if (tracks.length === 0) return null;
    if (currentTrackId) {
      const found = tracks.find((tr) => tr.id === currentTrackId);
      if (found) return found;
    }
    return tracks[0];
  }, [tracks, currentTrackId]);

  const queueTracks = useMemo(() => {
    const map = new Map(tracks.map((tr) => [tr.id, tr]));
    const activeIds = queueIds.length > 0 ? queueIds : tracks.map((tr) => tr.id);
    return activeIds.map((id) => map.get(id)).filter((x): x is Track => !!x);
  }, [tracks, queueIds]);

  const useNativeService = useMemo(
    () =>
      isNativeAudioAvailable() &&
      (!currentTrack || (currentTrack.source === 'android' && !!currentTrack.filePath)),
    [currentTrack]
  );

  // Progressive background album cover updates from native Android MediaMetadataRetriever executor
  useEffect(() => {
    if (!isNativeAndroid()) return;
    return subscribeCoverUpdates((albumMap) => {
      setNativeTracks((prev) => {
        let changed = false;
        const next = prev.map((tr) => {
          const albId = tr.albumId;
          if (albId && albumMap[albId] && tr.coverPath !== albumMap[albId]) {
            changed = true;
            return {
              ...tr,
              coverPath: albumMap[albId],
              coverUrl: convertNativeFileSrc(albumMap[albId]),
            };
          }
          return tr;
        });
        if (changed) {
          saveCachedNativeTracks(next);
          lastSyncedQueueSigRef.current = '';
          return next;
        }
        return prev;
      });
    });
  }, []);

  // Automatic Device Scan Function (Only runs on first launch if cache is empty, or manually via Rescan)
  const runAutomaticDeviceScan = useCallback(
    async (requestPermissionIfNeeded: boolean) => {
      setIsScanning(true);
      setScanStatusText(null);

      try {
        const cachedLocal = await loadLocalTracks();
        setIndexedDbTracks(cachedLocal);

        if (isNativeAndroid()) {
          let granted = await checkNativeAudioPermission();
          if (!granted && requestPermissionIfNeeded) {
            granted = await requestNativeAudioPermission();
          }
          if (granted) {
            const androidSongs = await scanNativeAndroidMediaStore(
              appSettings.minTrackDurationSec,
              appSettings.excludedFolders
            );
            setNativeTracks(androidSongs);
            saveCachedNativeTracks(androidSongs);
            lastSyncedQueueSigRef.current = '';
            setScanStatusText(`${androidSongs.length + cachedLocal.length} ${t.library.foundTracks}`);
            window.setTimeout(() => setScanStatusText(null), 3000);
          }
          return;
        }

        const dirHandle = await loadLinkedDirectoryHandle();
        if (dirHandle) {
          const permApi = dirHandle as FileSystemDirectoryHandle & {
            queryPermission?: (opts: { mode: string }) => Promise<string>;
          };
          const perm = permApi.queryPermission
            ? await permApi.queryPermission({ mode: 'read' })
            : 'prompt';
          if (perm === 'granted') {
            const collected = await collectFilesFromDirectoryHandle(
              dirHandle,
              appSettings.excludedFolders
            );
            if (collected.length > 0) {
              const res = await importLocalAudioFiles(
                collected.map((c) => c.file),
                appSettings.minTrackDurationSec,
                appSettings.excludedFolders,
                probeAudioDuration,
                dirHandle.name
              );
              if (res.imported.length > 0) {
                const refreshed = await loadLocalTracks();
                setIndexedDbTracks(refreshed);
              }
            }
          }
        }
      } finally {
        setIsScanning(false);
      }
    },
    [appSettings.minTrackDurationSec, appSettings.excludedFolders, t.library.foundTracks]
  );

  // Instant Startup: load cached tracks immediately; ONLY scan automatically if cache is empty
  useEffect(() => {
    void loadLocalTracks().then(setIndexedDbTracks);
    if (isNativeAndroid()) {
      const cached = loadCachedNativeTracks();
      if (cached.length === 0 && appSettings.autoScanOnStart) {
        void runAutomaticDeviceScan(true);
      }
      void getNativeState().then((st) => {
        if (st && st.trackId) {
          setCurrentTrackId(st.trackId);
          setIsPlaying(st.isPlaying);
          setCurrentTime(st.currentTime);
          if (st.duration > 0) setDuration(st.duration);
        }
      });
    } else if (appSettings.autoScanOnStart) {
      void runAutomaticDeviceScan(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Initialize Web Audio Engine (fallback when not on Android or for Web/IndexedDB tracks)
  useEffect(() => {
    const engine = new VoidAudioEngine();
    engine.applySettings(audioSettings);
    engine.setVolume(volume);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync AudioSettings & Volume to both Web Engine & Native Background Service
  useEffect(() => {
    engineRef.current?.applySettings(audioSettings);
    if (isNativeAudioAvailable()) {
      void setNativeAudioSettings(audioSettings);
      void setNativeVolumeBalance(volume, audioSettings.balance);
    }
    saveAudioSettings(audioSettings);
  }, [audioSettings, volume]);

  useEffect(() => {
    engineRef.current?.setVolume(volume);
    if (isNativeAudioAvailable()) {
      void setNativeVolumeBalance(volume, audioSettings.balance);
    }
  }, [volume, audioSettings.balance]);

  useEffect(() => {
    if (isNativeAudioAvailable()) {
      void setNativeModes(isShuffle, repeatMode, appSettings.pauseOnDisconnect);
    }
  }, [isShuffle, repeatMode, appSettings.pauseOnDisconnect]);

  useEffect(() => {
    saveAppSettings(appSettings);
  }, [appSettings]);

  useEffect(() => {
    if (currentTrack?.id) {
      saveLastTrackId(currentTrack.id);
    }
  }, [currentTrack]);

  const recordPlay = useCallback((trackId: string) => {
    setPlayStats((prev) => {
      const cur = prev[trackId] ?? { playCount: 0, lastPlayedAt: 0 };
      const next = {
        ...prev,
        [trackId]: { playCount: cur.playCount + 1, lastPlayedAt: Date.now() },
      };
      savePlayStats(next);
      return next;
    });

    const today = getTodayDateKey();
    setDailyStats((prev) => {
      const sameDay = prev.dateKey === today;
      const existingIds = sameDay ? prev.playedTrackIdsToday : [];
      const nextIds = existingIds.includes(trackId) ? existingIds : [...existingIds, trackId];
      const next: DailyListeningStats = {
        dateKey: today,
        listenedSecondsToday: sameDay ? prev.listenedSecondsToday : 0,
        playsToday: (sameDay ? prev.playsToday : 0) + 1,
        totalListenedSeconds: prev.totalListenedSeconds,
        playedTrackIdsToday: nextIds,
      };
      saveDailyStats(next);
      return next;
    });
  }, []);

  // Subscribe to Native Background ForegroundService playback events
  useEffect(() => {
    if (!isNativeAudioAvailable()) return;

    const unsubscribe = subscribeNativePlaybackState((st) => {
      setIsPlaying(st.isPlaying);
      setCurrentTime(st.currentTime);
      if (st.duration > 0) setDuration(st.duration);
      if (st.trackId) {
        setCurrentTrackId((prev) => (prev !== st.trackId ? st.trackId : prev));
        if (st.isPlaying && lastRecordedNativeTrackRef.current !== st.trackId) {
          lastRecordedNativeTrackRef.current = st.trackId;
          recordPlay(st.trackId);
        }
      }
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void getNativeState().then((st) => {
          if (st && st.trackId) {
            setCurrentTrackId(st.trackId);
            setIsPlaying(st.isPlaying);
            setCurrentTime(st.currentTime);
            if (st.duration > 0) setDuration(st.duration);
          }
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [recordPlay]);

  // Sleep Timer Countdown
  useEffect(() => {
    if (sleepSecondsLeft === null) return;
    const id = window.setInterval(() => {
      setSleepSecondsLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          engineRef.current?.pause();
          if (isNativeAudioAvailable()) void pauseNative();
          setIsPlaying(false);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sleepSecondsLeft]);

  // Headphone Disconnect Handling (Web fallback; native handled by BroadcastReceiver in VoidPlaybackService)
  useEffect(() => {
    if (isNativeAudioAvailable() || !appSettings.pauseOnDisconnect || !navigator.mediaDevices) return;
    const handleDeviceChange = () => {
      if (isPlaying) {
        engineRef.current?.pause();
        setIsPlaying(false);
      }
    };
    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
  }, [appSettings.pauseOnDisconnect, isPlaying]);

  const playTrack = useCallback(
    async (track: Track) => {
      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);

      if (isNativeAudioAvailable() && track.source === 'android' && track.filePath) {
        engineRef.current?.pause();
        const activeList = (queueTracks.length > 0 ? queueTracks : tracks).filter(
          (tr) => tr.source === 'android' && !!tr.filePath
        );
        const listToSend = activeList.length > 0 ? activeList : [track];
        let idx = listToSend.findIndex((tr) => tr.id === track.id);
        if (idx < 0) {
          listToSend.unshift(track);
          idx = 0;
        }

        lastRecordedNativeTrackRef.current = track.id;
        setIsPlaying(true);

        const queueSig = `${listToSend.length}:${listToSend[0]?.id ?? ''}:${listToSend[listToSend.length - 1]?.id ?? ''}:${listToSend.filter((x) => !!x.coverPath).length}`;
        if (lastSyncedQueueSigRef.current !== queueSig) {
          lastSyncedQueueSigRef.current = queueSig;
          await setNativeQueue(listToSend, idx, isShuffle, repeatMode);
          await setNativeAudioSettings(audioSettings);
          await setNativeVolumeBalance(volume, audioSettings.balance);
        }

        await playNativeIndex(idx);
        recordPlay(track.id);
        return;
      }

      if (isNativeAudioAvailable()) {
        await pauseNative();
      }
      const ok = await engineRef.current?.loadAndPlay(track, 0);
      setIsPlaying(!!ok);
      if (ok) {
        recordPlay(track.id);
      }
    },
    [queueTracks, tracks, isShuffle, repeatMode, audioSettings, volume, recordPlay]
  );

  const handleNext = useCallback(() => {
    if (useNativeService && currentTrack?.source === 'android') {
      void nextNative();
      return;
    }

    const activeList = queueTracks.length > 0 ? queueTracks : tracks;
    if (activeList.length === 0 || !currentTrack) return;

    if (isShuffle && activeList.length > 1) {
      const candidates = activeList.filter((tr) => tr.id !== currentTrack.id);
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      void playTrack(next);
      return;
    }

    const idx = activeList.findIndex((tr) => tr.id === currentTrack.id);
    const nextIdx = (idx + 1) % activeList.length;
    void playTrack(activeList[nextIdx]);
  }, [useNativeService, queueTracks, tracks, isShuffle, currentTrack, playTrack]);

  const handlePrev = useCallback(() => {
    if (useNativeService && currentTrack?.source === 'android') {
      void prevNative();
      return;
    }

    const activeList = queueTracks.length > 0 ? queueTracks : tracks;
    if (activeList.length === 0 || !currentTrack) return;
    if (currentTime > 4) {
      engineRef.current?.seek(0);
      setCurrentTime(0);
      return;
    }
    const idx = activeList.findIndex((tr) => tr.id === currentTrack.id);
    const prevIdx = (idx - 1 + activeList.length) % activeList.length;
    void playTrack(activeList[prevIdx]);
  }, [useNativeService, queueTracks, tracks, currentTime, currentTrack, playTrack]);

  // Web Audio Engine Callbacks
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCallbacks(
      (cur, dur) => {
        setCurrentTime(cur);
        if (dur > 0) setDuration(dur);
      },
      () => {
        if (sleepEndOfTrack) {
          setSleepEndOfTrack(false);
          setIsPlaying(false);
          return;
        }
        if (repeatMode === 'one' && currentTrack) {
          void playTrack(currentTrack);
        } else if (repeatMode === 'all' || queueTracks.length > 1) {
          handleNext();
        } else {
          setIsPlaying(false);
        }
      },
      () => {
        if (queueTracks.length > 1) {
          handleNext();
        } else {
          setIsPlaying(false);
        }
      }
    );
  }, [repeatMode, sleepEndOfTrack, currentTrack, queueTracks.length, playTrack, handleNext]);

  const handleTogglePlay = useCallback(async () => {
    if (!currentTrack) return;

    if (isNativeAudioAvailable() && currentTrack.source === 'android' && currentTrack.filePath) {
      const st = await getNativeState();
      if (!st || !st.trackId || st.currentIndex < 0) {
        await playTrack(currentTrack);
        return;
      }
      const playing = await toggleNativePlayPause();
      setIsPlaying(playing);
      return;
    }

    if (!engineRef.current) return;
    const playing = await engineRef.current.togglePlayPause(currentTrack);
    setIsPlaying(playing);
  }, [currentTrack, playTrack]);

  // Web MediaSession API fallback when not using Android native service
  useEffect(() => {
    if (isNativeAudioAvailable() || !('mediaSession' in navigator) || !currentTrack) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album,
        artwork: [
          { src: currentTrack.coverUrl, sizes: '512x512', type: 'image/png' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        ],
      });
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => void handleTogglePlay());
      navigator.mediaSession.setActionHandler('pause', () => void handleTogglePlay());
      navigator.mediaSession.setActionHandler('previoustrack', () => handlePrev());
      navigator.mediaSession.setActionHandler('nexttrack', () => handleNext());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          engineRef.current?.seek(details.seekTime);
          setCurrentTime(details.seekTime);
        }
      });
    } catch {
      // Ignore MediaSession errors
    }
  }, [currentTrack, isPlaying, handleTogglePlay, handlePrev, handleNext]);

  const handleScanFiles = async (files: FileList | File[], folderHint?: string) => {
    setIsScanning(true);
    setScanStatusText(null);
    try {
      const result = await importLocalAudioFiles(
        files,
        appSettings.minTrackDurationSec,
        appSettings.excludedFolders,
        probeAudioDuration,
        folderHint
      );
      if (result.imported.length > 0) {
        setIndexedDbTracks((prev) => [...result.imported, ...prev]);
        if (!currentTrack) {
          void playTrack(result.imported[0]);
        }
      }
      setScanStatusText(`+${result.imported.length} ${t.library.foundTracks}`);
      window.setTimeout(() => setScanStatusText(null), 4000);
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanFolderTrigger = async () => {
    if (isNativeAndroid()) {
      await runAutomaticDeviceScan(true);
      return;
    }

    const winWithPicker = window as unknown as {
      showDirectoryPicker?: () => Promise<FileSystemDirectoryHandle>;
    };
    if (typeof winWithPicker.showDirectoryPicker === 'function') {
      try {
        const dirHandle = await winWithPicker.showDirectoryPicker();
        await saveLinkedDirectoryHandle(dirHandle);
        setIsScanning(true);
        const collected = await collectFilesFromDirectoryHandle(
          dirHandle,
          appSettings.excludedFolders
        );
        await handleScanFiles(
          collected.map((c) => c.file),
          dirHandle.name
        );
        return;
      } catch {
        // Fallback to directory picker input
      } finally {
        setIsScanning(false);
      }
    }

    folderPickerRef.current?.click();
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      return next;
    });
  };

  const handleDeleteLocalTrack = async (id: string) => {
    await deleteLocalTrack(id);
    setIndexedDbTracks((prev) => prev.filter((tr) => tr.id !== id));
    setNativeTracks((prev) => {
      const next = prev.filter((tr) => tr.id !== id);
      saveCachedNativeTracks(next);
      lastSyncedQueueSigRef.current = '';
      return next;
    });
    if (currentTrackId === id) {
      setCurrentTrackId(null);
      engineRef.current?.pause();
      if (isNativeAudioAvailable()) void pauseNative();
      setIsPlaying(false);
    }
  };

  const handleUpdateTrackMeta = async (
    id: string,
    patch: { title: string; artist: string; album: string; genre: string; coverUrl?: string }
  ) => {
    if (id.startsWith('local-')) {
      await updateLocalTrackRecord(id, {
        title: patch.title,
        artist: patch.artist,
        album: patch.album,
        genre: patch.genre,
        customCoverDataUrl: patch.coverUrl,
      });
    }
    setMetaOverrides((prev) => {
      const next = { ...prev, [id]: { ...(prev[id] || {}), ...patch } };
      saveTrackMetaOverrides(next);
      return next;
    });
  };

  const handleSaveLyrics = async (trackId: string, lyrics: string) => {
    if (trackId.startsWith('local-')) {
      await updateLocalTrackRecord(trackId, { lyrics });
    }
    setMetaOverrides((prev) => {
      const next = { ...prev, [trackId]: { ...(prev[trackId] || {}), lyrics } };
      saveTrackMetaOverrides(next);
      return next;
    });
  };

  // Playlist CRUD
  const handleCreatePlaylist = (name: string) => {
    const newPl: Playlist = {
      id: `pl-${Date.now()}`,
      name,
      trackIds: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const next = [newPl, ...playlists];
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleRenamePlaylist = (id: string, name: string) => {
    const next = playlists.map((p) =>
      p.id === id ? { ...p, name, updatedAt: Date.now() } : p
    );
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleDeletePlaylist = (id: string) => {
    const target = playlists.find((p) => p.id === id);
    const next = playlists.filter((p) => p.id !== id);
    setPlaylists(next);
    savePlaylists(next);
    if (target) {
      const nextDel = [{ ...target, deletedAt: Date.now() }, ...deletedPlaylists];
      setDeletedPlaylists(nextDel);
      saveDeletedPlaylists(nextDel);
    }
  };

  const handleRestorePlaylist = (id: string) => {
    const target = deletedPlaylists.find((p) => p.id === id);
    const nextDel = deletedPlaylists.filter((p) => p.id !== id);
    setDeletedPlaylists(nextDel);
    saveDeletedPlaylists(nextDel);
    if (target) {
      const { deletedAt: _d, ...restored } = target;
      const next = [restored, ...playlists];
      setPlaylists(next);
      savePlaylists(next);
    }
  };

  const handleAddToPlaylist = (playlistId: string, trackIds: string[]) => {
    const next = playlists.map((p) => {
      if (p.id !== playlistId) return p;
      const merged = Array.from(new Set([...p.trackIds, ...trackIds]));
      return { ...p, trackIds: merged, updatedAt: Date.now() };
    });
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleRemoveFromPlaylist = (playlistId: string, trackId: string) => {
    const next = playlists.map((p) =>
      p.id === playlistId
        ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
        : p
    );
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleReorderPlaylist = (playlistId: string, idx: number, dir: 'up' | 'down') => {
    const next = playlists.map((p) => {
      if (p.id !== playlistId) return p;
      const arr = [...p.trackIds];
      const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= arr.length) return p;
      [arr[idx], arr[targetIdx]] = [arr[targetIdx], arr[idx]];
      return { ...p, trackIds: arr, updatedAt: Date.now() };
    });
    setPlaylists(next);
    savePlaylists(next);
  };

  const handleExportBackup = useCallback(() => {
    const json = exportFullBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `void-music-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleImportBackup = useCallback((jsonText: string) => {
    if (importFullBackupJson(jsonText)) {
      setPlaylists(loadPlaylists());
      setFavorites(loadFavorites());
      setAudioSettings(loadAudioSettings());
      setCustomPresets(loadCustomPresets());
      setAppSettings(loadAppSettings());
    }
  }, []);

  const handleResetStats = useCallback(() => {
    const emptyDaily: DailyListeningStats = {
      dateKey: getTodayDateKey(),
      listenedSecondsToday: 0,
      playsToday: 0,
      totalListenedSeconds: 0,
      playedTrackIdsToday: [],
    };
    dailyStatsRef.current = emptyDaily;
    setDailyStats(emptyDaily);
    saveDailyStats(emptyDaily);
    setPlayStats({});
    savePlayStats({});
  }, []);

  const handleOpenEqualizer = useCallback(() => setEqualizerOpen(true), []);
  const handleUpdateAppSettings = useCallback((patch: Partial<AppSettings>) => {
    setAppSettings((prev) => ({ ...prev, ...patch }));
  }, []);
  const handlePlayTrackAction = useCallback((tr: Track) => {
    void playTrack(tr);
  }, [playTrack]);
  const handleTogglePlayAction = useCallback(() => {
    void handleTogglePlay();
  }, [handleTogglePlay]);
  const handleRescanAction = useCallback(() => {
    void runAutomaticDeviceScan(true);
  }, [runAutomaticDeviceScan]);
  const handleScanFolderAction = useCallback(() => {
    void handleScanFolderTrigger();
  }, [handleScanFolderTrigger]);
  const handleImportFilesAction = useCallback(() => {
    filePickerRef.current?.click();
  }, []);

  const getFrequencyData = useCallback(
    (out: Uint8Array<ArrayBuffer>) => engineRef.current?.getFrequencyData(out) ?? false,
    []
  );
  const getTimeDomainData = useCallback(
    (out: Uint8Array<ArrayBuffer>) => engineRef.current?.getTimeDomainData(out) ?? false,
    []
  );

  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: t.nav.home, icon: Home },
    { id: 'library', label: t.nav.library, icon: Library },
    { id: 'playlists', label: t.nav.playlists, icon: ListMusic },
    { id: 'search', label: t.nav.search, icon: Search },
    { id: 'settings', label: t.nav.settings, icon: Settings },
  ];

  const gradientStyle = themeConfig.useGradientBg
    ? {
        backgroundImage: `radial-gradient(circle at 12% 0%, ${hexToRgba(activeTheme.accent, 0.14)}, transparent 42%), radial-gradient(circle at 90% 100%, ${hexToRgba(activeTheme.accent2, 0.1)}, transparent 42%)`,
      }
    : undefined;

  const miniProgressRatio = useMemo(() => {
    const safeDur = Math.max(1, duration || currentTrack?.duration || 1);
    return Math.min(1, Math.max(0, currentTime / safeDur));
  }, [currentTime, duration, currentTrack?.duration]);

  return (
    <div
      className={`h-[100dvh] w-full max-w-[100vw] flex flex-col overflow-hidden ${
        appSettings.smoothAnimations ? '' : 'void-no-motion'
      }`}
      style={{
        backgroundColor: activeTheme.bg,
        color: activeTheme.text,
        ...gradientStyle,
      }}
    >
      <OfflineIndicator />

      {/* Hidden File & Folder Scanners */}
      <input
        ref={filePickerRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleScanFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />
      <input
        ref={folderPickerRef}
        type="file"
        multiple
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleScanFiles(e.target.files);
            e.target.value = '';
          }
        }}
        className="hidden"
      />

      {/* Clean Top Bar (Phonk Void Logo + Navigation + Quick EQ, zero manual scan clutter) */}
      <header
        className="shrink-0 z-30 h-14 border-b"
        style={{
          backgroundColor: hexToRgba(activeTheme.bg, 0.96),
          borderColor: 'var(--void-border)',
        }}
      >
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('home');
            }}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-wider whitespace-nowrap shrink-0"
            style={{ color: activeTheme.text }}
          >
            <VoidLogo
              size={30}
              accent={activeTheme.accent}
              accent2={activeTheme.accent2}
            />
            <span>VOID MUSIC</span>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className="min-h-[44px] whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    color: active ? activeTheme.text : activeTheme.muted,
                    textDecoration: active ? 'underline' : 'none',
                    textUnderlineOffset: '8px',
                    textDecorationColor: activeTheme.accent,
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setEqualizerOpen(true)}
              aria-label={t.player.equalizer}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl"
              style={{
                backgroundColor: activeTheme.surface,
                color: activeTheme.accent,
                border: '1px solid var(--void-border)',
              }}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content (Strictly Vertical Scroll inside Locked App Viewport) */}
      <main className="void-v-scroll flex-1 w-full max-w-7xl mx-auto overflow-y-auto overflow-x-hidden px-4 sm:px-6 pt-5 pb-36 lg:pb-24">
        {activeTab === 'home' && (
          <HomeView
            tracks={tracks}
            playlists={playlists}
            dailyStats={dailyStats}
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            isScanning={isScanning}
            onPlayTrack={handlePlayTrackAction}
            onTogglePlay={handleTogglePlayAction}
            onOpenFullPlayer={() => {
              if (currentTrack) setFullPlayerOpen(true);
            }}
            onAutoScan={handleRescanAction}
            onScanFolder={handleScanFolderAction}
            onImportFiles={handleImportFilesAction}
            onOpenPlaylist={(plId) => {
              setActivePlaylistId(plId);
              setActiveTab('playlists');
            }}
            onOpenLibrarySubTab={(sub, filter) => {
              setLibrarySubTab(sub);
              setLibraryGroupFilter(filter ?? null);
              setActiveTab('library');
            }}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            tracks={tracks}
            playlists={playlists}
            currentTrackId={currentTrack?.id ?? null}
            isPlaying={isPlaying}
            isScanning={isScanning}
            scanStatusText={scanStatusText}
            subTab={librarySubTab}
            activeGroupFilter={libraryGroupFilter}
            sortBy={appSettings.librarySortBy}
            sortAsc={appSettings.librarySortAsc}
            compact={appSettings.compactTrackList}
            onChangeSubTab={(tab, filter) => {
              setLibrarySubTab(tab);
              setLibraryGroupFilter(filter ?? null);
            }}
            onChangeSort={(sortBy: LibrarySortBy) =>
              setAppSettings((prev) => ({
                ...prev,
                librarySortBy: sortBy,
                librarySortAsc: prev.librarySortBy === sortBy ? !prev.librarySortAsc : true,
              }))
            }
            onPlayTrack={handlePlayTrackAction}
            onToggleFavorite={handleToggleFavorite}
            onAddToQueue={(ids) => {
              lastSyncedQueueSigRef.current = '';
              setQueueIds((prev) => [...prev, ...ids]);
            }}
            onAddToPlaylist={handleAddToPlaylist}
            onDeleteLocalTrack={(id) => void handleDeleteLocalTrack(id)}
            onUpdateTrackMeta={(id, patch) => void handleUpdateTrackMeta(id, patch)}
            onScanFolder={handleScanFolderAction}
            onImportFiles={handleImportFilesAction}
            onRescan={handleRescanAction}
          />
        )}

        {activeTab === 'playlists' && (
          <PlaylistsView
            tracks={tracks}
            playlists={playlists}
            deletedPlaylists={deletedPlaylists}
            activePlaylistId={activePlaylistId}
            onSelectPlaylist={setActivePlaylistId}
            onCreatePlaylist={handleCreatePlaylist}
            onRenamePlaylist={handleRenamePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onRestorePlaylist={handleRestorePlaylist}
            onRemoveTrackFromPlaylist={handleRemoveFromPlaylist}
            onReorderPlaylistTrack={handleReorderPlaylist}
            onPlayPlaylist={(list) => {
              if (list.length === 0) return;
              lastSyncedQueueSigRef.current = '';
              setQueueIds(list.map((tr) => tr.id));
              void playTrack(list[0]);
            }}
            onPlayTrack={handlePlayTrackAction}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            tracks={tracks}
            playlists={playlists}
            searchHistory={searchHistory}
            onSaveSearchTerm={(term) => {
              const next = [term, ...searchHistory.filter((h) => h !== term)].slice(0, 10);
              setSearchHistory(next);
              saveSearchHistory(next);
            }}
            onClearSearchHistory={() => {
              setSearchHistory([]);
              saveSearchHistory([]);
            }}
            onPlayTrack={handlePlayTrackAction}
            onOpenPlaylist={(plId) => {
              setActivePlaylistId(plId);
              setActiveTab('playlists');
            }}
            onOpenLibraryGroup={(tab, group) => {
              setLibrarySubTab(tab);
              setLibraryGroupFilter(group);
              setActiveTab('library');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            tracks={tracks}
            appSettings={appSettings}
            audioSettings={audioSettings}
            onUpdateAppSettings={handleUpdateAppSettings}
            onOpenEqualizer={handleOpenEqualizer}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetStats={handleResetStats}
          />
        )}
      </main>

      {/* Persistent Mini-Player (Locked above bottom nav) */}
      {currentTrack && (
        <div
          className="fixed bottom-14 lg:bottom-0 left-0 right-0 z-30 border-t"
          style={{
            backgroundColor: hexToRgba(activeTheme.surface, 0.97),
            borderColor: 'var(--void-border)',
          }}
        >
          {appSettings.showMiniPlayerProgress && (
            <div dir="ltr" className="w-full h-[2.5px] bg-white/10 overflow-hidden">
              <div
                className="w-full h-full transition-transform duration-300 ease-linear"
                style={{
                  backgroundColor: activeTheme.accent,
                  transform: `scaleX(${miniProgressRatio})`,
                  transformOrigin: 'left center',
                }}
              />
            </div>
          )}
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setFullPlayerOpen(true)}
              className="flex-1 flex items-center gap-3 min-w-0 text-start"
            >
              <img
                src={currentTrack.coverUrl}
                alt={currentTrack.title}
                referrerPolicy="no-referrer"
                decoding="async"
                className={`w-11 h-11 rounded-xl object-cover shrink-0 ${
                  isPlaying && appSettings.playerLayout === 'vinyl'
                    ? 'rounded-full animate-vinyl-spin'
                    : ''
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                  {currentTrack.title}
                </p>
                <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                  {currentTrack.artist}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
              <button
                type="button"
                onClick={() => setEqualizerOpen(true)}
                aria-label={t.player.equalizer}
                className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl"
                style={{ color: activeTheme.muted }}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setFullPlayerOpen(true)}
                aria-label={t.player.nowPlaying}
                className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl"
                style={{ color: activeTheme.muted }}
              >
                <Disc3 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => void handleTogglePlay()}
                aria-label={isPlaying ? t.common.pause : t.common.play}
                className="void-press min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-white"
                style={{ backgroundColor: activeTheme.accent }}
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current translate-x-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next"
                className="void-press min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl"
                style={{ color: activeTheme.text }}
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5-Tab Bottom Navigation Bar on Mobile */}
      <nav
        aria-label="Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t"
        style={{
          backgroundColor: hexToRgba(activeTheme.bg, 0.98),
          borderColor: 'var(--void-border)',
        }}
      >
        <div className="grid grid-cols-5 h-full">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="void-press flex flex-col items-center justify-center min-h-[44px]"
                style={{ color: active ? activeTheme.accent : activeTheme.muted }}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-0.5 truncate max-w-full px-1">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full-Screen 5-Layout Player Modal */}
      {currentTrack && (
        <FullPlayerModal
          open={fullPlayerOpen}
          track={currentTrack}
          queueTracks={queueTracks}
          isPlaying={isPlaying}
          currentTime={currentTime}
          duration={duration}
          volume={volume}
          isShuffle={isShuffle}
          repeatMode={repeatMode}
          layout={appSettings.playerLayout}
          visualizerConfig={appSettings.visualizer}
          audioSettings={audioSettings}
          sleepSecondsLeft={sleepSecondsLeft}
          sleepEndOfTrack={sleepEndOfTrack}
          getFrequencyData={getFrequencyData}
          getTimeDomainData={getTimeDomainData}
          onClose={() => setFullPlayerOpen(false)}
          onChangeLayout={(layout: PlayerLayoutId) =>
            setAppSettings((prev) => ({ ...prev, playerLayout: layout }))
          }
          onTogglePlay={() => void handleTogglePlay()}
          onPrev={handlePrev}
          onNext={handleNext}
          onSeek={(sec) => {
            if (isNativeAudioAvailable() && currentTrack.source === 'android') {
              void seekNative(sec);
            } else {
              engineRef.current?.seek(sec);
            }
            setCurrentTime(sec);
          }}
          onVolumeChange={setVolume}
          onToggleShuffle={() => setIsShuffle((s) => !s)}
          onCycleRepeat={() =>
            setRepeatMode((prev) => (prev === 'all' ? 'one' : prev === 'one' ? 'off' : 'all'))
          }
          onToggleFavorite={handleToggleFavorite}
          onOpenEqualizer={() => setEqualizerOpen(true)}
          onSaveLyrics={(id, lyr) => void handleSaveLyrics(id, lyr)}
          onPlayQueueIndex={(idx) => {
            const target = queueTracks[idx];
            if (target) void playTrack(target);
          }}
          onRemoveFromQueue={(idx) => {
            lastSyncedQueueSigRef.current = '';
            setQueueIds((prev) => prev.filter((_, i) => i !== idx));
          }}
          onClearQueue={() => {
            lastSyncedQueueSigRef.current = '';
            setQueueIds([]);
          }}
          onSetSleepTimer={(mins, eot) => {
            setSleepEndOfTrack(!!eot);
            setSleepSecondsLeft(mins !== null ? mins * 60 : null);
          }}
          onSpeedChange={(spd) =>
            setAudioSettings((prev) => ({ ...prev, speed: spd }))
          }
        />
      )}

      {/* Professional 10-Band Equalizer & DSP Studio Modal */}
      <EqualizerModal
        open={equalizerOpen}
        audioSettings={audioSettings}
        customPresets={customPresets}
        onClose={() => setEqualizerOpen(false)}
        onUpdateAudio={(patch) =>
          setAudioSettings((prev) => ({ ...prev, ...patch }))
        }
        onSelectPreset={(preset) =>
          setAudioSettings((prev) => ({
            ...prev,
            activePresetId: preset.id,
            eqBands: [...preset.bands],
            bassBoost: preset.bassBoost,
            virtualizer: preset.virtualizer,
            reverbMix: preset.reverb,
            saturation: preset.saturation,
          }))
        }
        onSaveCustomPreset={(name) => {
          const newPreset: EqualizerPreset = {
            id: `custom-${Date.now()}`,
            name,
            isCustom: true,
            bands: [...audioSettings.eqBands],
            bassBoost: audioSettings.bassBoost,
            virtualizer: audioSettings.virtualizer,
            reverb: audioSettings.reverbMix,
            saturation: audioSettings.saturation,
          };
          const next = [...customPresets, newPreset];
          setCustomPresets(next);
          saveCustomPresets(next);
          setAudioSettings((prev) => ({ ...prev, activePresetId: newPreset.id }));
        }}
        onDeleteCustomPreset={(id) => {
          const next = customPresets.filter((p) => p.id !== id);
          setCustomPresets(next);
          saveCustomPresets(next);
        }}
      />
    </div>
  );
}
