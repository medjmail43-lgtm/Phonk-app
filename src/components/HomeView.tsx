import React, { memo, useMemo } from 'react';
import {
  Clock,
  Disc3,
  Flame,
  FolderSearch,
  Headphones,
  Heart,
  ListMusic,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Sparkles,
  Trophy,
  User,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import { DailyListeningStats, Playlist, Track } from '../types/void';
import { isNativeAndroid } from '../utils/androidScanner';
import { formatTime, getGreetingKey } from '../utils/formatters';
import { VoidLogo } from './VoidLogo';

interface HomeViewProps {
  tracks: Track[];
  playlists: Playlist[];
  dailyStats: DailyListeningStats;
  currentTrack: Track | null;
  isPlaying: boolean;
  isScanning: boolean;
  onPlayTrack: (track: Track) => void;
  onTogglePlay: () => void;
  onOpenFullPlayer: () => void;
  onAutoScan: () => void;
  onScanFolder: () => void;
  onImportFiles: () => void;
  onOpenPlaylist: (playlistId: string) => void;
  onOpenLibrarySubTab: (
    subTab: 'albums' | 'artists' | 'favorites' | 'recent' | 'most_played',
    filter?: string
  ) => void;
}

const TrackCard: React.FC<{
  track: Track;
  isCurrent: boolean;
  isPlaying: boolean;
  onClick: () => void;
}> = ({ track, isCurrent, isPlaying, onClick }) => {
  const { activeTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={onClick}
      className="void-press group shrink-0 w-36 sm:w-40 text-start rounded-2xl p-2.5"
      style={{
        backgroundColor: activeTheme.surface,
        border: `1px solid ${isCurrent ? activeTheme.accent : 'var(--void-border)'}`,
      }}
    >
      <div className="relative aspect-square w-full rounded-xl overflow-hidden mb-2.5">
        <img
          src={track.coverUrl}
          alt={track.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end justify-end p-2 opacity-90 group-hover:opacity-100 transition-opacity">
          <span
            className="w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md"
            style={{ backgroundColor: activeTheme.accent }}
          >
            {isCurrent && isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current translate-x-0.5" />
            )}
          </span>
        </div>
      </div>
      <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
        {track.title}
      </p>
      <p className="text-xs truncate mt-0.5" style={{ color: activeTheme.muted }}>
        {track.artist}
        <span className="mx-1" aria-hidden="true">·</span>
        <span className="font-mono">{formatTime(track.duration)}</span>
      </p>
    </button>
  );
};

export const HomeView: React.FC<HomeViewProps> = memo(({
  tracks,
  playlists,
  dailyStats,
  currentTrack,
  isPlaying,
  isScanning,
  onPlayTrack,
  onTogglePlay,
  onOpenFullPlayer,
  onAutoScan,
  onScanFolder,
  onImportFiles,
  onOpenPlaylist,
  onOpenLibrarySubTab,
}) => {
  const { t } = useI18n();
  const { activeTheme } = useTheme();

  const greeting = t.greetings[getGreetingKey()];
  const nativeAndroid = isNativeAndroid();

  const formatListeningDuration = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    if (hrs > 0) {
      return `${hrs}${t.home.hoursShort} ${remMins}${t.home.minutesShort}`;
    }
    if (mins > 0) {
      return `${mins} ${t.home.minutesShort}`;
    }
    return `${totalSecs} ${t.common.seconds}`;
  };

  const recentlyPlayed = useMemo(
    () =>
      [...tracks]
        .filter((tr) => tr.lastPlayedAt > 0)
        .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)
        .slice(0, 8),
    [tracks]
  );

  const recentlyAdded = useMemo(
    () => [...tracks].sort((a, b) => b.addedAt - a.addedAt).slice(0, 8),
    [tracks]
  );

  const topTenMostPlayed = useMemo(
    () =>
      [...tracks]
        .filter((tr) => tr.playCount > 0)
        .sort((a, b) => b.playCount - a.playCount)
        .slice(0, 10),
    [tracks]
  );

  const favorites = useMemo(
    () => tracks.filter((tr) => tr.isFavorite).slice(0, 8),
    [tracks]
  );

  const currentTrackId = currentTrack?.id;
  const recommended = useMemo(() => {
    const preferredGenres = new Set([...favorites, ...topTenMostPlayed].map((tr) => tr.genre));
    return tracks
      .filter((tr) => preferredGenres.has(tr.genre) && tr.id !== currentTrackId)
      .slice(0, 6);
  }, [tracks, favorites, topTenMostPlayed, currentTrackId]);

  const albums = useMemo(
    () =>
      Array.from(
        tracks.reduce((map, tr) => {
          if (!map.has(tr.album)) {
            map.set(tr.album, { name: tr.album, artist: tr.artist, cover: tr.coverUrl, count: 0 });
          }
          map.get(tr.album)!.count++;
          return map;
        }, new Map<string, { name: string; artist: string; cover: string; count: number }>())
      )
        .map(([, v]) => v)
        .slice(0, 16),
    [tracks]
  );

  const artists = useMemo(
    () =>
      Array.from(
        tracks.reduce((map, tr) => {
          if (!map.has(tr.artist)) {
            map.set(tr.artist, { name: tr.artist, cover: tr.coverUrl, count: 0 });
          }
          map.get(tr.artist)!.count++;
          return map;
        }, new Map<string, { name: string; cover: string; count: number }>())
      )
        .map(([, v]) => v)
        .slice(0, 16),
    [tracks]
  );

  return (
    <div className="void-page-enter flex flex-col gap-6 pb-6">
      {/* Clean Personalized Greeting (No manual scan button clutter) */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight"
            style={{ color: activeTheme.text, textWrap: 'balance' }}
          >
            {greeting}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: activeTheme.muted }}>
            {t.home.subtitle}
          </p>
        </div>
      </div>

      {/* Daily Listening Stats Tiles (Time Today, Songs Heard Today, Total Time) */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div
          className="rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-medium truncate" style={{ color: activeTheme.muted }}>
              {t.home.listeningToday}
            </span>
            <Clock className="w-4 h-4 shrink-0" style={{ color: activeTheme.accent }} />
          </div>
          <p
            className="font-display font-mono text-lg sm:text-2xl font-bold truncate"
            style={{ color: activeTheme.text }}
          >
            {formatListeningDuration(dailyStats.listenedSecondsToday)}
          </p>
        </div>

        <div
          className="rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-medium truncate" style={{ color: activeTheme.muted }}>
              {t.home.songsHeardToday}
            </span>
            <Headphones className="w-4 h-4 shrink-0" style={{ color: activeTheme.accent2 }} />
          </div>
          <div className="flex items-baseline gap-1.5 min-w-0">
            <p
              className="font-display font-mono text-lg sm:text-2xl font-bold"
              style={{ color: activeTheme.text }}
            >
              {dailyStats.playsToday}
            </p>
            <span className="text-[11px] font-mono truncate" style={{ color: activeTheme.muted }}>
              ({dailyStats.playedTrackIdsToday.length} {t.home.uniqueSongs})
            </span>
          </div>
        </div>

        <div
          className="rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between gap-2"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
          }}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] sm:text-xs font-medium truncate" style={{ color: activeTheme.muted }}>
              {t.home.totalListening}
            </span>
            <Flame className="w-4 h-4 shrink-0" style={{ color: activeTheme.accent }} />
          </div>
          <p
            className="font-display font-mono text-lg sm:text-2xl font-bold truncate"
            style={{ color: activeTheme.text }}
          >
            {formatListeningDuration(dailyStats.totalListenedSeconds)}
          </p>
        </div>
      </section>

      {/* Empty Library State vs Featured Player Card */}
      {tracks.length === 0 || !currentTrack ? (
        <section
          className="rounded-3xl p-8 sm:p-10 text-center flex flex-col items-center gap-4"
          style={{
            backgroundColor: activeTheme.surface,
            border: '1px solid var(--void-border)',
            backgroundImage: `radial-gradient(circle at 50% 0%, ${hexToRgba(activeTheme.accent, 0.16)}, transparent 60%)`,
          }}
        >
          <VoidLogo size={60} accent={activeTheme.accent} accent2={activeTheme.accent2} />
          <h2 className="font-display text-xl font-bold" style={{ color: activeTheme.text }}>
            {isScanning ? t.library.scanning : t.library.emptyTitle}
          </h2>
          <p className="text-sm max-w-md" style={{ color: activeTheme.muted }}>
            {t.library.emptyDesc}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
            <button
              type="button"
              onClick={onAutoScan}
              disabled={isScanning}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: activeTheme.accent }}
            >
              <RefreshCw className={`w-4 h-4 ${isScanning ? 'animate-spin' : ''}`} />
              <span>{t.library.rescan}</span>
            </button>
            {!nativeAndroid && (
              <>
                <button
                  type="button"
                  onClick={onScanFolder}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
                  style={{
                    backgroundColor: activeTheme.surface2,
                    color: activeTheme.text,
                    border: '1px solid var(--void-border)',
                  }}
                >
                  <FolderSearch className="w-4 h-4" />
                  <span>{t.home.scanDevice}</span>
                </button>
                <button
                  type="button"
                  onClick={onImportFiles}
                  className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
                  style={{
                    backgroundColor: activeTheme.surface2,
                    color: activeTheme.text,
                    border: '1px solid var(--void-border)',
                  }}
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.home.importFiles}</span>
                </button>
              </>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Large Featured Music Player Card */}
          <section
            className="relative rounded-3xl overflow-hidden p-5 sm:p-6"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
              backgroundImage: `radial-gradient(circle at 85% 20%, ${hexToRgba(activeTheme.accent, 0.2)}, transparent 55%)`,
            }}
          >
            <div className="flex flex-col sm:flex-row items-center gap-5">
              <button
                type="button"
                onClick={onOpenFullPlayer}
                className="relative w-32 h-32 sm:w-36 sm:h-36 rounded-2xl overflow-hidden shrink-0 group"
                style={{ border: '1px solid var(--void-border)' }}
              >
                <img
                  src={currentTrack.coverUrl}
                  alt={currentTrack.title}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  className={`w-full h-full object-cover transition-transform duration-500 ${
                    isPlaying ? 'scale-105' : 'group-hover:scale-105'
                  }`}
                />
              </button>

              <div className="flex-1 min-w-0 text-center sm:text-start">
                <p className="text-xs font-medium" style={{ color: activeTheme.accent }}>
                  {t.home.featuredNow}
                </p>
                <h2
                  className="font-display text-xl sm:text-2xl font-bold truncate mt-1"
                  style={{ color: activeTheme.text }}
                >
                  {currentTrack.title}
                </h2>
                <p className="text-sm truncate mt-1" style={{ color: activeTheme.muted }}>
                  {currentTrack.artist}
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{currentTrack.album}</span>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span>{currentTrack.folder}</span>
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center sm:justify-start gap-3">
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-transform active:scale-95"
                    style={{ backgroundColor: activeTheme.accent }}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-4 h-4 fill-current" />
                        <span>{t.common.pause}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>{t.common.play}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onOpenFullPlayer}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors"
                    style={{
                      backgroundColor: activeTheme.surface2,
                      color: activeTheme.text,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <Disc3 className="w-4 h-4" />
                    <span>{t.player.nowPlaying}</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Top 10 Most Played Chart */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="w-4 h-4" style={{ color: activeTheme.accent }} />
                <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
                  {t.home.topTenTitle}
                </h2>
              </div>
              {topTenMostPlayed.length > 0 && (
                <button
                  type="button"
                  onClick={() => onOpenLibrarySubTab('most_played')}
                  className="text-xs font-medium min-h-[36px] px-2"
                  style={{ color: activeTheme.accent }}
                >
                  {t.library.tabs.most_played}
                </button>
              )}
            </div>

            {topTenMostPlayed.length === 0 ? (
              <div
                className="rounded-2xl p-4 text-xs"
                style={{
                  backgroundColor: activeTheme.surface,
                  border: '1px solid var(--void-border)',
                  color: activeTheme.muted,
                }}
              >
                {t.home.topTenEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {topTenMostPlayed.map((tr, idx) => {
                  const isActive = tr.id === currentTrack.id;
                  const rankStr = String(idx + 1).padStart(2, '0');
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => onPlayTrack(tr)}
                      className="void-press flex items-center gap-3 rounded-2xl p-2.5 text-start"
                      style={{
                        backgroundColor: isActive
                          ? hexToRgba(activeTheme.accent, 0.14)
                          : activeTheme.surface,
                        border: `1px solid ${isActive ? activeTheme.accent : 'var(--void-border)'}`,
                      }}
                    >
                      <span
                        className="w-7 text-center font-mono text-sm font-bold shrink-0"
                        style={{
                          color: idx < 3 ? activeTheme.accent2 : activeTheme.muted,
                        }}
                      >
                        {rankStr}
                      </span>
                      <img
                        src={tr.coverUrl}
                        alt={tr.title}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-sm font-semibold truncate"
                          style={{ color: isActive ? activeTheme.accent : activeTheme.text }}
                        >
                          {tr.title}
                        </p>
                        <p className="text-xs truncate mt-0.5" style={{ color: activeTheme.muted }}>
                          {tr.artist}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span className="font-mono">{tr.playCount} {t.home.playsCount}</span>
                        </p>
                      </div>
                      <span className="text-xs font-mono shrink-0" style={{ color: activeTheme.muted }}>
                        {formatTime(tr.duration)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Recently Played */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
                {t.home.recentlyPlayed}
              </h2>
              <button
                type="button"
                onClick={() => onOpenLibrarySubTab('recent')}
                className="text-xs font-medium min-h-[36px] px-2"
                style={{ color: activeTheme.accent }}
              >
                {t.library.tabs.songs}
              </button>
            </div>
            {recentlyPlayed.length === 0 ? (
              <p className="text-sm" style={{ color: activeTheme.muted }}>
                {t.home.noHistory}
              </p>
            ) : (
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar void-h-scroll pb-1">
                {recentlyPlayed.map((tr) => (
                  <TrackCard
                    key={tr.id}
                    track={tr}
                    isCurrent={tr.id === currentTrack.id}
                    isPlaying={isPlaying}
                    onClick={() => onPlayTrack(tr)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Recently Added */}
          <section className="flex flex-col gap-3">
            <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
              {t.home.recentlyAdded}
            </h2>
            <div className="flex gap-3.5 overflow-x-auto no-scrollbar void-h-scroll pb-1">
              {recentlyAdded.map((tr) => (
                <TrackCard
                  key={tr.id}
                  track={tr}
                  isCurrent={tr.id === currentTrack.id}
                  isPlaying={isPlaying}
                  onClick={() => onPlayTrack(tr)}
                />
              ))}
            </div>
          </section>

          {/* Favorites */}
          {favorites.length > 0 && (
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 fill-current" style={{ color: activeTheme.accent2 }} />
                  <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
                    {t.home.favorites}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLibrarySubTab('favorites')}
                  className="text-xs font-medium min-h-[36px] px-2"
                  style={{ color: activeTheme.accent }}
                >
                  {t.library.tabs.favorites}
                </button>
              </div>
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar void-h-scroll pb-1">
                {favorites.map((tr) => (
                  <TrackCard
                    key={tr.id}
                    track={tr}
                    isCurrent={tr.id === currentTrack.id}
                    isPlaying={isPlaying}
                    onClick={() => onPlayTrack(tr)}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Albums & Artists */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="flex flex-col gap-3">
              <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
                {t.home.albums}
              </h2>
              <div className="flex gap-3 overflow-x-auto no-scrollbar void-h-scroll pb-1">
                {albums.map((alb) => (
                  <button
                    key={alb.name}
                    type="button"
                    onClick={() => onOpenLibrarySubTab('albums', alb.name)}
                    className="shrink-0 w-36 text-start rounded-2xl p-2.5 transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: activeTheme.surface,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <img
                      src={alb.cover}
                      alt={alb.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-square rounded-xl object-cover mb-2"
                    />
                    <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                      {alb.name}
                    </p>
                    <p className="text-xs truncate mt-0.5" style={{ color: activeTheme.muted }}>
                      {alb.count} {t.home.songsCount}
                    </p>
                  </button>
                ))}
              </div>
            </section>

            <section className="flex flex-col gap-3">
              <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
                {t.home.artists}
              </h2>
              <div className="flex gap-3 overflow-x-auto no-scrollbar void-h-scroll pb-1">
                {artists.map((art) => (
                  <button
                    key={art.name}
                    type="button"
                    onClick={() => onOpenLibrarySubTab('artists', art.name)}
                    className="shrink-0 w-32 text-center rounded-2xl p-3 transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: activeTheme.surface,
                      border: '1px solid var(--void-border)',
                    }}
                  >
                    <div className="w-20 h-20 mx-auto rounded-full overflow-hidden mb-2.5 flex items-center justify-center">
                      <img
                        src={art.cover}
                        alt={art.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-xs font-semibold truncate" style={{ color: activeTheme.text }}>
                      {art.name}
                    </p>
                    <p className="text-[11px] truncate mt-0.5" style={{ color: activeTheme.muted }}>
                      <User className="w-3 h-3 inline me-1" />
                      {art.count}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Playlists & Recommended */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="flex flex-col gap-3">
              <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
                {t.home.playlists}
              </h2>
              {playlists.length === 0 ? (
                <p className="text-xs" style={{ color: activeTheme.muted }}>
                  {t.playlists.emptyPlaylists}
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {playlists.slice(0, 4).map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => onOpenPlaylist(pl.id)}
                      className="flex items-center justify-between gap-3 rounded-2xl p-3.5 text-start transition-colors"
                      style={{
                        backgroundColor: activeTheme.surface,
                        border: '1px solid var(--void-border)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: hexToRgba(activeTheme.accent, 0.16) }}
                        >
                          <ListMusic className="w-5 h-5" style={{ color: activeTheme.accent }} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                            {pl.name}
                          </p>
                          <p className="text-xs font-mono" style={{ color: activeTheme.muted }}>
                            {pl.trackIds.length} {t.home.songsCount}
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {recommended.length > 0 && (
              <section className="flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4" style={{ color: activeTheme.accent }} />
                  <h2 className="font-display text-lg font-semibold" style={{ color: activeTheme.text }}>
                    {t.home.recommended}
                  </h2>
                </div>
                <div className="flex flex-col gap-2">
                  {recommended.slice(0, 4).map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => onPlayTrack(tr)}
                      className="flex items-center justify-between gap-3 rounded-2xl p-2.5 text-start transition-colors"
                      style={{
                        backgroundColor: activeTheme.surface,
                        border: '1px solid var(--void-border)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={tr.coverUrl}
                          alt={tr.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          decoding="async"
                          className="w-11 h-11 rounded-xl object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate" style={{ color: activeTheme.text }}>
                            {tr.title}
                          </p>
                          <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                            {tr.artist} · {tr.album}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono shrink-0" style={{ color: activeTheme.muted }}>
                        {formatTime(tr.duration)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
});
