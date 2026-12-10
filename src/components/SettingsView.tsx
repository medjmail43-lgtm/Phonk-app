import React, { memo, useRef, useState } from 'react';
import {
  Activity,
  Disc3,
  Download,
  FolderMinus,
  Globe,
  HardDrive,
  Info,
  Palette,
  PlayCircle,
  Plus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { BUILT_IN_EQ_PRESETS } from '../data/presetsAndTracks';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { useTheme } from '../theme/ThemeContext';
import { hexToRgba } from '../theme/themes';
import {
  AppSettings,
  AudioSettingsState,
  PlayerLayoutId,
  Track,
  VisualizerStyleId,
} from '../types/void';
import { VoidLogo } from './VoidLogo';

interface SettingsViewProps {
  tracks: Track[];
  appSettings: AppSettings;
  audioSettings: AudioSettingsState;
  onUpdateAppSettings: (patch: Partial<AppSettings>) => void;
  onOpenEqualizer: () => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onResetStats: () => void;
}

const VoidSwitch: React.FC<{
  checked: boolean;
  onToggle: () => void;
  label: string;
  accent: string;
  surface: string;
  textColor: string;
}> = ({ checked, onToggle, label, accent, surface, textColor }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className="void-press min-h-[48px] w-full rounded-2xl px-4 py-2.5 flex items-center justify-between gap-3 text-start text-xs sm:text-sm font-medium"
    style={{
      backgroundColor: surface,
      color: textColor,
      border: '1px solid var(--void-border)',
    }}
  >
    <span className="leading-snug">{label}</span>
    <span
      dir="ltr"
      aria-hidden="true"
      className="w-11 h-6 rounded-full p-0.5 shrink-0 flex items-center transition-colors duration-200"
      style={{
        backgroundColor: checked ? accent : 'rgba(128,128,140,0.32)',
      }}
    >
      <span
        className="w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200"
        style={{
          transform: checked ? 'translate3d(20px, 0, 0)' : 'translate3d(0, 0, 0)',
        }}
      />
    </span>
  </button>
);

export const SettingsView: React.FC<SettingsViewProps> = memo(
  ({
    tracks,
    appSettings,
    audioSettings,
    onUpdateAppSettings,
    onOpenEqualizer,
    onExportBackup,
    onImportBackup,
    onResetStats,
  }) => {
    const { t, language, setLanguage } = useI18n();
    const {
      config: themeConfig,
      activeTheme,
      allThemes,
      selectTheme,
      setCustomAccent,
      setCustomBg,
      toggleAmoled,
      toggleGradientBg,
      toggleDynamicArtworkBg,
      setVisualizerColorMode,
      setCustomVisualizerColor,
      saveCustomTheme,
      deleteCustomTheme,
      restoreDefaults,
    } = useTheme();

    const [activeCategory, setActiveCategory] = useState<
      'appearance' | 'audio' | 'library' | 'language' | 'about'
    >('appearance');
    const [customThemeName, setCustomThemeName] = useState('');
    const [excludedInput, setExcludedInput] = useState('');
    const [statsToast, setStatsToast] = useState(false);
    const backupRef = useRef<HTMLInputElement | null>(null);

    const categories = [
      { id: 'appearance', label: t.settings.categories.appearance, icon: Palette },
      { id: 'audio', label: t.settings.categories.audio, icon: SlidersHorizontal },
      { id: 'library', label: t.settings.categories.library, icon: HardDrive },
      { id: 'language', label: t.settings.categories.language, icon: Globe },
      { id: 'about', label: t.settings.categories.about, icon: Info },
    ] as const;

    const visualizerStyles: VisualizerStyleId[] = [
      'bars',
      'circular',
      'waveform',
      'particles',
      'minimal_eq',
      'spectrum',
    ];

    const playerLayouts: { id: PlayerLayoutId; label: string }[] = [
      { id: 'classic', label: t.player.layouts.classic },
      { id: 'vinyl', label: t.player.layouts.vinyl },
      { id: 'fullart', label: t.player.layouts.fullart },
      { id: 'minimal', label: t.player.layouts.minimal },
      { id: 'neon', label: t.player.layouts.neon },
    ];

    const localFilesCount = tracks.filter((tr) => tr.isLocal).length;
    const totalPlaysCount = tracks.reduce((sum, tr) => sum + tr.playCount, 0);
    const activePresetName =
      BUILT_IN_EQ_PRESETS.find((p) => p.id === audioSettings.activePresetId)?.name ??
      t.eq.customBadge;

    const handleSaveTheme = (e: React.FormEvent) => {
      e.preventDefault();
      if (!customThemeName.trim()) return;
      saveCustomTheme(customThemeName.trim());
      setCustomThemeName('');
    };

    const handleAddExcluded = (e: React.FormEvent) => {
      e.preventDefault();
      const clean = excludedInput.trim();
      if (!clean) return;
      if (!appSettings.excludedFolders.includes(clean)) {
        onUpdateAppSettings({ excludedFolders: [...appSettings.excludedFolders, clean] });
      }
      setExcludedInput('');
    };

    const handleBackupImport = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onImportBackup(reader.result);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    };

    const handleResetStatsClick = () => {
      onResetStats();
      setStatsToast(true);
      window.setTimeout(() => setStatsToast(false), 2400);
    };

    return (
      <div className="void-page-enter flex flex-col gap-5 pb-8">
        <div className="flex items-center justify-between gap-3">
          <h1 className="font-display text-2xl font-bold" style={{ color: activeTheme.text }}>
            {t.settings.title}
          </h1>
          <span
            className="text-[11px] font-mono px-2.5 py-1 rounded-lg"
            style={{
              backgroundColor: activeTheme.surface,
              color: activeTheme.muted,
              border: '1px solid var(--void-border)',
            }}
          >
            {activeTheme.name}
          </span>
        </div>

        {/* Clean Icon + Label Category Switcher */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar void-h-scroll pb-1">
          {categories.map((cat) => {
            const active = activeCategory === cat.id;
            const Icon = cat.icon;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className="void-press min-h-[42px] px-3.5 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-2"
                style={{
                  backgroundColor: active ? activeTheme.accent : activeTheme.surface,
                  color: active ? '#FFFFFF' : activeTheme.muted,
                  border: `1px solid ${active ? activeTheme.accent : 'var(--void-border)'}`,
                  boxShadow: active ? `0 4px 16px ${hexToRgba(activeTheme.accent, 0.28)}` : 'none',
                }}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* 1. APPEARANCE, THEMES & INTERFACE */}
        {activeCategory === 'appearance' && (
          <div key="cat-appearance" className="void-page-enter flex flex-col gap-5">
            {/* Themes Engine */}
            <section
              className="rounded-3xl p-5 flex flex-col gap-4"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4" style={{ color: activeTheme.accent }} />
                  <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                    {t.settings.themes}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={restoreDefaults}
                  className="void-press inline-flex items-center gap-1.5 text-xs font-medium min-h-[36px] px-3 rounded-xl"
                  style={{ backgroundColor: activeTheme.surface2, color: activeTheme.muted }}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.settings.restoreDefaults}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {allThemes.map((th) => {
                  const isSelected = themeConfig.activeThemeId === th.id;
                  return (
                    <div
                      key={th.id}
                      className="void-press relative rounded-2xl p-3 flex flex-col gap-2"
                      style={{
                        backgroundColor: th.surface,
                        border: `2px solid ${isSelected ? th.accent : 'var(--void-border)'}`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => selectTheme(th.id)}
                        className="text-start flex flex-col gap-2 w-full"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-4 h-4 rounded-full border border-white/20"
                            style={{ backgroundColor: th.bg }}
                          />
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: th.accent }}
                          />
                          <span
                            className="w-4 h-4 rounded-full"
                            style={{ backgroundColor: th.accent2 }}
                          />
                        </div>
                        <span
                          className="text-xs font-semibold truncate"
                          style={{ color: th.text }}
                        >
                          {th.name}
                        </span>
                      </button>

                      {th.isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomTheme(th.id)}
                          className="absolute top-2 end-2 text-rose-400 p-1"
                          aria-label="Delete custom theme"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Custom Accent & Background Pickers */}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t"
                style={{ borderColor: 'var(--void-border)' }}
              >
                <label
                  className="flex items-center justify-between rounded-2xl p-3 cursor-pointer"
                  style={{ backgroundColor: activeTheme.surface2 }}
                >
                  <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                    {t.settings.customAccent}
                  </span>
                  <input
                    type="color"
                    value={activeTheme.accent}
                    onChange={(e) => setCustomAccent(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                </label>

                <label
                  className="flex items-center justify-between rounded-2xl p-3 cursor-pointer"
                  style={{ backgroundColor: activeTheme.surface2 }}
                >
                  <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                    {t.settings.customBg}
                  </span>
                  <input
                    type="color"
                    value={activeTheme.bg}
                    onChange={(e) => setCustomBg(e.target.value)}
                    className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                  />
                </label>
              </div>

              {/* Save Custom Theme */}
              <form onSubmit={handleSaveTheme} className="flex items-center gap-2">
                <input
                  type="text"
                  value={customThemeName}
                  onChange={(e) => setCustomThemeName(e.target.value)}
                  placeholder={t.settings.themeNamePlaceholder}
                  className="flex-1 min-h-[42px] rounded-xl px-3.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: activeTheme.surface2,
                    color: activeTheme.text,
                    border: '1px solid var(--void-border)',
                  }}
                />
                <button
                  type="submit"
                  className="void-press min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white shrink-0"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.settings.saveCustomTheme}</span>
                </button>
              </form>
            </section>

            {/* Interface & Motion Toggles */}
            <section
              className="rounded-3xl p-5 flex flex-col gap-3"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4" style={{ color: activeTheme.accent }} />
                <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                  {t.settings.categories.appearance}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <VoidSwitch
                  label={t.settings.smoothAnimations}
                  checked={appSettings.smoothAnimations}
                  onToggle={() =>
                    onUpdateAppSettings({ smoothAnimations: !appSettings.smoothAnimations })
                  }
                  accent={activeTheme.accent}
                  surface={activeTheme.surface2}
                  textColor={activeTheme.text}
                />
                <VoidSwitch
                  label={t.settings.showMiniPlayerProgress}
                  checked={appSettings.showMiniPlayerProgress}
                  onToggle={() =>
                    onUpdateAppSettings({
                      showMiniPlayerProgress: !appSettings.showMiniPlayerProgress,
                    })
                  }
                  accent={activeTheme.accent}
                  surface={activeTheme.surface2}
                  textColor={activeTheme.text}
                />
                <VoidSwitch
                  label={t.settings.compactTrackList}
                  checked={appSettings.compactTrackList}
                  onToggle={() =>
                    onUpdateAppSettings({ compactTrackList: !appSettings.compactTrackList })
                  }
                  accent={activeTheme.accent}
                  surface={activeTheme.surface2}
                  textColor={activeTheme.text}
                />
                <VoidSwitch
                  label={t.settings.amoledMode}
                  checked={themeConfig.amoledMode}
                  onToggle={toggleAmoled}
                  accent={activeTheme.accent}
                  surface={activeTheme.surface2}
                  textColor={activeTheme.text}
                />
                <VoidSwitch
                  label={t.settings.gradientBg}
                  checked={themeConfig.useGradientBg}
                  onToggle={toggleGradientBg}
                  accent={activeTheme.accent}
                  surface={activeTheme.surface2}
                  textColor={activeTheme.text}
                />
                <VoidSwitch
                  label={t.settings.dynamicArtwork}
                  checked={themeConfig.dynamicArtworkBg}
                  onToggle={toggleDynamicArtworkBg}
                  accent={activeTheme.accent}
                  surface={activeTheme.surface2}
                  textColor={activeTheme.text}
                />
              </div>
            </section>

            {/* Player Layout & Visualizer Studio */}
            <section
              className="rounded-3xl p-5 flex flex-col gap-4"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <div>
                <h2 className="text-sm font-semibold mb-2.5" style={{ color: activeTheme.text }}>
                  {t.settings.playerLayout}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {playerLayouts.map((pl) => (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => onUpdateAppSettings({ playerLayout: pl.id })}
                      className="void-press min-h-[38px] px-3.5 rounded-xl text-xs font-medium"
                      style={{
                        backgroundColor:
                          appSettings.playerLayout === pl.id
                            ? activeTheme.accent
                            : activeTheme.surface2,
                        color: appSettings.playerLayout === pl.id ? '#FFFFFF' : activeTheme.text,
                      }}
                    >
                      {pl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="text-sm font-semibold mb-2.5" style={{ color: activeTheme.text }}>
                  {t.settings.visualizerStyle}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {visualizerStyles.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        onUpdateAppSettings({
                          visualizer: { ...appSettings.visualizer, style: st },
                        })
                      }
                      className="void-press min-h-[38px] px-3.5 rounded-xl text-xs font-medium capitalize"
                      style={{
                        backgroundColor:
                          appSettings.visualizer.style === st
                            ? activeTheme.accent
                            : activeTheme.surface2,
                        color:
                          appSettings.visualizer.style === st ? '#FFFFFF' : activeTheme.text,
                      }}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className="rounded-2xl p-3 flex flex-col gap-1.5"
                  style={{ backgroundColor: activeTheme.surface2 }}
                >
                  <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                    {t.settings.visualizerSensitivity} ({appSettings.visualizer.sensitivity.toFixed(1)}x)
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.1}
                    value={appSettings.visualizer.sensitivity}
                    onChange={(e) =>
                      onUpdateAppSettings({
                        visualizer: {
                          ...appSettings.visualizer,
                          sensitivity: Number(e.target.value),
                        },
                      })
                    }
                    style={{ accentColor: activeTheme.accent }}
                  />
                </div>

                <div
                  className="rounded-2xl p-3 flex flex-col gap-1.5"
                  style={{ backgroundColor: activeTheme.surface2 }}
                >
                  <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                    {t.settings.visualizerSpeed} ({appSettings.visualizer.speed.toFixed(1)}x)
                  </span>
                  <input
                    type="range"
                    min={0.5}
                    max={2}
                    step={0.1}
                    value={appSettings.visualizer.speed}
                    onChange={(e) =>
                      onUpdateAppSettings({
                        visualizer: {
                          ...appSettings.visualizer,
                          speed: Number(e.target.value),
                        },
                      })
                    }
                    style={{ accentColor: activeTheme.accent }}
                  />
                </div>

                <div
                  className="rounded-2xl p-3 flex items-center justify-between gap-2"
                  style={{ backgroundColor: activeTheme.surface2 }}
                >
                  <span className="text-xs font-medium" style={{ color: activeTheme.text }}>
                    {t.settings.visualizerColor}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setVisualizerColorMode('theme')}
                      className="px-2 py-1 rounded text-[11px]"
                      style={{
                        backgroundColor:
                          themeConfig.visualizerColorMode === 'theme'
                            ? activeTheme.accent
                            : activeTheme.surface,
                        color:
                          themeConfig.visualizerColorMode === 'theme'
                            ? '#FFFFFF'
                            : activeTheme.muted,
                      }}
                    >
                      Theme
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisualizerColorMode('spectrum')}
                      className="px-2 py-1 rounded text-[11px]"
                      style={{
                        backgroundColor:
                          themeConfig.visualizerColorMode === 'spectrum'
                            ? activeTheme.accent
                            : activeTheme.surface,
                        color:
                          themeConfig.visualizerColorMode === 'spectrum'
                            ? '#FFFFFF'
                            : activeTheme.muted,
                      }}
                    >
                      RGB
                    </button>
                    <input
                      type="color"
                      value={themeConfig.customVisualizerColor}
                      onChange={(e) => setCustomVisualizerColor(e.target.value)}
                      className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* 2. AUDIO ENGINE & PLAYBACK */}
        {activeCategory === 'audio' && (
          <div key="cat-audio" className="void-page-enter flex flex-col gap-4">
            {/* EQ Quick Card */}
            <section
              className="rounded-3xl p-5 flex flex-col gap-4"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
                backgroundImage: `radial-gradient(circle at 90% 10%, ${hexToRgba(activeTheme.accent, 0.14)}, transparent 55%)`,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: hexToRgba(activeTheme.accent, 0.16) }}
                  >
                    <Activity className="w-5 h-5" style={{ color: activeTheme.accent }} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold" style={{ color: activeTheme.text }}>
                      {t.eq.title}
                    </h2>
                    <p className="text-xs mt-0.5" style={{ color: activeTheme.muted }}>
                      {activePresetName}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono">{audioSettings.speed.toFixed(2)}x</span>
                    </p>
                  </div>
                </div>
                <span
                  className="text-[11px] font-mono font-semibold px-2.5 py-1 rounded-lg"
                  style={{
                    backgroundColor: audioSettings.eqEnabled
                      ? hexToRgba(activeTheme.accent, 0.16)
                      : activeTheme.surface2,
                    color: audioSettings.eqEnabled ? activeTheme.accent : activeTheme.muted,
                  }}
                >
                  {audioSettings.eqEnabled ? 'EQ ON' : 'EQ OFF'}
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenEqualizer}
                className="void-press min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold text-white"
                style={{ backgroundColor: activeTheme.accent }}
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{t.eq.title}</span>
              </button>
            </section>

            {/* Playback & Audio Behavior Switches */}
            <section
              className="rounded-3xl p-5 flex flex-col gap-2.5"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <div className="flex items-center gap-2 mb-1">
                <PlayCircle className="w-4 h-4" style={{ color: activeTheme.accent }} />
                <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                  {t.settings.categories.audio}
                </h2>
              </div>

              <VoidSwitch
                label={t.settings.resumePlayback}
                checked={appSettings.resumePlayback}
                onToggle={() =>
                  onUpdateAppSettings({ resumePlayback: !appSettings.resumePlayback })
                }
                accent={activeTheme.accent}
                surface={activeTheme.surface2}
                textColor={activeTheme.text}
              />
              <VoidSwitch
                label={t.settings.pauseOnDisconnect}
                checked={appSettings.pauseOnDisconnect}
                onToggle={() =>
                  onUpdateAppSettings({ pauseOnDisconnect: !appSettings.pauseOnDisconnect })
                }
                accent={activeTheme.accent}
                surface={activeTheme.surface2}
                textColor={activeTheme.text}
              />
              <VoidSwitch
                label={t.settings.gaplessPlayback}
                checked={appSettings.gaplessPlayback}
                onToggle={() =>
                  onUpdateAppSettings({ gaplessPlayback: !appSettings.gaplessPlayback })
                }
                accent={activeTheme.accent}
                surface={activeTheme.surface2}
                textColor={activeTheme.text}
              />
              <VoidSwitch
                label={t.settings.keepScreenAwake}
                checked={appSettings.keepScreenAwake}
                onToggle={() =>
                  onUpdateAppSettings({ keepScreenAwake: !appSettings.keepScreenAwake })
                }
                accent={activeTheme.accent}
                surface={activeTheme.surface2}
                textColor={activeTheme.text}
              />
            </section>
          </div>
        )}

        {/* 3. LIBRARY, SCANNER & USER DATA BACKUP */}
        {activeCategory === 'library' && (
          <div key="cat-library" className="void-page-enter flex flex-col gap-4">
            {/* Scan Rules & Filters */}
            <section
              className="rounded-3xl p-5 flex flex-col gap-4"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <VoidSwitch
                label={t.settings.autoScan}
                checked={appSettings.autoScanOnStart}
                onToggle={() =>
                  onUpdateAppSettings({ autoScanOnStart: !appSettings.autoScanOnStart })
                }
                accent={activeTheme.accent}
                surface={activeTheme.surface2}
                textColor={activeTheme.text}
              />

              <div
                className="rounded-2xl p-4 flex flex-col gap-2"
                style={{
                  backgroundColor: activeTheme.surface2,
                  border: '1px solid var(--void-border)',
                }}
              >
                <div className="flex items-center justify-between text-xs font-medium">
                  <span style={{ color: activeTheme.text }}>{t.settings.minDuration}</span>
                  <span className="font-mono font-semibold" style={{ color: activeTheme.accent }}>
                    {appSettings.minTrackDurationSec} {t.common.seconds}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={5}
                  value={appSettings.minTrackDurationSec}
                  onChange={(e) =>
                    onUpdateAppSettings({ minTrackDurationSec: Number(e.target.value) })
                  }
                  style={{ accentColor: activeTheme.accent }}
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <span
                  className="text-xs font-semibold inline-flex items-center gap-1.5"
                  style={{ color: activeTheme.muted }}
                >
                  <FolderMinus className="w-3.5 h-3.5" />
                  <span>{t.settings.excludedFolders}</span>
                </span>
                <form onSubmit={handleAddExcluded} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={excludedInput}
                    onChange={(e) => setExcludedInput(e.target.value)}
                    placeholder={t.settings.addExcludedFolder}
                    className="flex-1 min-h-[42px] rounded-xl px-3.5 text-xs focus:outline-none"
                    style={{
                      backgroundColor: activeTheme.surface2,
                      color: activeTheme.text,
                      border: '1px solid var(--void-border)',
                    }}
                  />
                  <button
                    type="submit"
                    className="void-press min-h-[42px] px-4 rounded-xl text-xs font-semibold text-white"
                    style={{ backgroundColor: activeTheme.accent }}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
                <div className="flex flex-wrap gap-2">
                  {appSettings.excludedFolders.map((folder) => (
                    <button
                      key={folder}
                      type="button"
                      onClick={() =>
                        onUpdateAppSettings({
                          excludedFolders: appSettings.excludedFolders.filter((f) => f !== folder),
                        })
                      }
                      className="void-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs"
                      style={{ backgroundColor: activeTheme.surface2, color: activeTheme.text }}
                    >
                      <span>{folder}</span>
                      <Trash2 className="w-3 h-3 text-rose-400" />
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Library Statistics */}
            <section
              className="rounded-3xl p-5 grid grid-cols-3 gap-3"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <div>
                <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                  {t.settings.totalTracks}
                </p>
                <p className="font-mono text-2xl font-bold mt-1" style={{ color: activeTheme.text }}>
                  {tracks.length}
                </p>
              </div>
              <div>
                <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                  {t.settings.localFiles}
                </p>
                <p className="font-mono text-2xl font-bold mt-1" style={{ color: activeTheme.accent }}>
                  {localFilesCount}
                </p>
              </div>
              <div>
                <p className="text-xs truncate" style={{ color: activeTheme.muted }}>
                  {t.settings.totalPlays}
                </p>
                <p className="font-mono text-2xl font-bold mt-1" style={{ color: activeTheme.text }}>
                  {totalPlaysCount}
                </p>
              </div>
            </section>

            {/* Playlists & Settings Data Backup + Reset Stats */}
            <section
              className="rounded-3xl p-5 flex flex-col gap-3"
              style={{
                backgroundColor: activeTheme.surface,
                border: '1px solid var(--void-border)',
              }}
            >
              <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                {t.settings.backupTitle}
              </h2>
              <input
                ref={backupRef}
                type="file"
                accept=".json,application/json"
                onChange={handleBackupImport}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={onExportBackup}
                  className="void-press min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white"
                  style={{ backgroundColor: activeTheme.accent }}
                >
                  <Download className="w-4 h-4" />
                  <span>{t.settings.exportBackup}</span>
                </button>
                <button
                  type="button"
                  onClick={() => backupRef.current?.click()}
                  className="void-press min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-medium"
                  style={{
                    backgroundColor: activeTheme.surface2,
                    color: activeTheme.text,
                    border: '1px solid var(--void-border)',
                  }}
                >
                  <Upload className="w-4 h-4" />
                  <span>{t.settings.importBackup}</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetStatsClick}
                  className="void-press min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 text-xs font-medium text-rose-400"
                  style={{
                    backgroundColor: activeTheme.surface2,
                    border: '1px solid var(--void-border)',
                  }}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.settings.resetStats}</span>
                </button>
              </div>
              {statsToast && (
                <p
                  className="void-dialog-pop text-xs font-medium"
                  style={{ color: activeTheme.accent }}
                >
                  {t.settings.statsResetDone}
                </p>
              )}
            </section>
          </div>
        )}

        {/* 4. MULTI-LANGUAGE SWITCHER */}
        {activeCategory === 'language' && (
          <section
            key="cat-language"
            className="void-page-enter rounded-3xl p-5 flex flex-col gap-4"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
            }}
          >
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4" style={{ color: activeTheme.accent }} />
              <h2 className="text-sm font-semibold" style={{ color: activeTheme.text }}>
                {t.settings.selectLanguage}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setLanguage(lang.code)}
                    className="void-press min-h-[52px] rounded-2xl px-4 flex items-center justify-between text-sm font-semibold"
                    style={{
                      backgroundColor: active
                        ? hexToRgba(activeTheme.accent, 0.16)
                        : activeTheme.surface2,
                      color: active ? activeTheme.accent : activeTheme.text,
                      border: `1px solid ${active ? activeTheme.accent : 'var(--void-border)'}`,
                    }}
                  >
                    <span>{lang.nativeName}</span>
                    <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded bg-black/20">
                      {lang.code} · {lang.dir.toUpperCase()}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. ABOUT VOID MUSIC (GOOGLE PLAY READY) */}
        {activeCategory === 'about' && (
          <section
            key="cat-about"
            className="void-page-enter rounded-3xl p-6 flex flex-col items-center text-center gap-4"
            style={{
              backgroundColor: activeTheme.surface,
              border: '1px solid var(--void-border)',
              backgroundImage: `radial-gradient(circle at 50% 0%, ${hexToRgba(activeTheme.accent, 0.16)}, transparent 60%)`,
            }}
          >
            <VoidLogo size={64} accent={activeTheme.accent} accent2={activeTheme.accent2} />
            <div>
              <h2 className="font-display text-xl font-bold" style={{ color: activeTheme.text }}>
                {t.settings.aboutTitle}
              </h2>
              <p className="text-xs font-mono mt-1" style={{ color: activeTheme.accent }}>
                {t.settings.versionLabel}
              </p>
            </div>
            <p className="text-xs sm:text-sm max-w-md leading-relaxed" style={{ color: activeTheme.muted }}>
              {t.settings.aboutDesc}
            </p>
            <div
              className="w-full max-w-md rounded-2xl p-4 flex items-center gap-3 text-start"
              style={{
                backgroundColor: activeTheme.surface2,
                border: '1px solid var(--void-border)',
              }}
            >
              <ShieldCheck className="w-5 h-5 shrink-0" style={{ color: activeTheme.accent }} />
              <span className="text-xs leading-relaxed" style={{ color: activeTheme.text }}>
                {t.settings.privacyNote}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono" style={{ color: activeTheme.muted }}>
              <Disc3 className="w-3.5 h-3.5" style={{ color: activeTheme.accent2 }} />
              <span>OFFLINE AUDIO ENGINE · MEDIA3 / MEDIASTORE</span>
            </div>
          </section>
        )}
      </div>
    );
  }
);
