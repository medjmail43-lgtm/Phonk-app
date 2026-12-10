import { SupportedLanguage } from '../types/void';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeName: string;
  dir: 'rtl' | 'ltr';
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'ar', nativeName: 'العربية', dir: 'rtl' },
  { code: 'en', nativeName: 'English', dir: 'ltr' },
  { code: 'pt', nativeName: 'Português', dir: 'ltr' },
  { code: 'es', nativeName: 'Español', dir: 'ltr' },
  { code: 'ru', nativeName: 'Русский', dir: 'ltr' },
  { code: 'fr', nativeName: 'Français', dir: 'ltr' },
];

export interface Translations {
  nav: {
    home: string;
    library: string;
    playlists: string;
    search: string;
    settings: string;
  };
  greetings: {
    morning: string;
    afternoon: string;
    evening: string;
    night: string;
  };
  home: {
    subtitle: string;
    featuredNow: string;
    scanDevice: string;
    importFiles: string;
    recentlyPlayed: string;
    recentlyAdded: string;
    mostPlayed: string;
    favorites: string;
    albums: string;
    artists: string;
    playlists: string;
    recommended: string;
    songsCount: string;
    playsCount: string;
    noHistory: string;
    listeningToday: string;
    songsHeardToday: string;
    totalListening: string;
    topTenTitle: string;
    topTenEmpty: string;
    hoursShort: string;
    minutesShort: string;
    uniqueSongs: string;
  };
  library: {
    title: string;
    tabs: {
      songs: string;
      albums: string;
      artists: string;
      genres: string;
      folders: string;
      favorites: string;
      recent: string;
      most_played: string;
    };
    scanFolder: string;
    addAudioFiles: string;
    rescan: string;
    scanning: string;
    foundTracks: string;
    sortBy: string;
    sortTitle: string;
    sortArtist: string;
    sortAdded: string;
    sortPlays: string;
    sortDuration: string;
    selectMode: string;
    cancelSelect: string;
    selectedCount: string;
    addToQueue: string;
    addToPlaylist: string;
    toggleFav: string;
    editMetadata: string;
    songInfo: string;
    deleteFromLibrary: string;
    emptyTitle: string;
    emptyDesc: string;
    localBadge: string;
    studioBadge: string;
    saveMeta: string;
    customCover: string;
  };
  player: {
    nowPlaying: string;
    layoutLabel: string;
    layouts: {
      classic: string;
      vinyl: string;
      fullart: string;
      minimal: string;
      neon: string;
    };
    lyrics: string;
    queue: string;
    equalizer: string;
    sleepTimer: string;
    share: string;
    speed: string;
    noLyricsTitle: string;
    noLyricsDesc: string;
    addLyrics: string;
    editLyrics: string;
    saveLyrics: string;
    syncLine: string;
    karaokeMode: string;
    queueTitle: string;
    upNext: string;
    clearQueue: string;
    emptyQueue: string;
    sleepOff: string;
    sleepMinutes: string;
    sleepEndOfTrack: string;
    shareCopied: string;
  };
  eq: {
    title: string;
    subtitle: string;
    enableEq: string;
    reset: string;
    bassBoost: string;
    virtualizer: string;
    reverb: string;
    saturation: string;
    balance: string;
    crossfade: string;
    normalize: string;
    playbackSpeed: string;
    preservePitch: string;
    presets: string;
    savePreset: string;
    presetNamePlaceholder: string;
    deletePreset: string;
    customBadge: string;
    deviceNote: string;
  };
  playlists: {
    title: string;
    createNew: string;
    namePlaceholder: string;
    create: string;
    rename: string;
    delete: string;
    smartPlaylists: string;
    yourPlaylists: string;
    recentlyDeleted: string;
    restore: string;
    emptyPlaylists: string;
    tracks: string;
    playAll: string;
    backupExport: string;
    backupImport: string;
    backupSuccess: string;
    moveUp: string;
    moveDown: string;
    removeSong: string;
  };
  search: {
    title: string;
    placeholder: string;
    recentSearches: string;
    clearHistory: string;
    allResults: string;
    songs: string;
    artists: string;
    albums: string;
    playlists: string;
    genres: string;
    folders: string;
    noResults: string;
  };
  settings: {
    title: string;
    categories: {
      appearance: string;
      audio: string;
      library: string;
      language: string;
      about: string;
    };
    themes: string;
    customAccent: string;
    customBg: string;
    amoledMode: string;
    gradientBg: string;
    dynamicArtwork: string;
    smoothAnimations: string;
    showMiniPlayerProgress: string;
    compactTrackList: string;
    keepScreenAwake: string;
    visualizerStyle: string;
    visualizerColor: string;
    visualizerSensitivity: string;
    visualizerSpeed: string;
    visualizerOpacity: string;
    saveCustomTheme: string;
    themeNamePlaceholder: string;
    restoreDefaults: string;
    playerLayout: string;
    autoScan: string;
    minDuration: string;
    excludedFolders: string;
    addExcludedFolder: string;
    resumePlayback: string;
    pauseOnDisconnect: string;
    gaplessPlayback: string;
    selectLanguage: string;
    storageStats: string;
    totalTracks: string;
    localFiles: string;
    totalPlays: string;
    backupTitle: string;
    exportBackup: string;
    importBackup: string;
    resetStats: string;
    statsResetDone: string;
    aboutTitle: string;
    aboutDesc: string;
    privacyNote: string;
    versionLabel: string;
  };
  common: {
    play: string;
    pause: string;
    cancel: string;
    save: string;
    close: string;
    confirm: string;
    offlineBadge: string;
    installApp: string;
    seconds: string;
    minutes: string;
  };
}

const en: Translations = {
  nav: {
    home: 'Home',
    library: 'Library',
    playlists: 'Playlists',
    search: 'Search',
    settings: 'Settings',
  },
  greetings: {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Late night session',
  },
  home: {
    subtitle: 'Offline Phonk & Hi-Res Audio Deck',
    featuredNow: 'Featured Deck',
    scanDevice: 'Scan Music Folder',
    importFiles: 'Add Audio Files',
    recentlyPlayed: 'Recently Played',
    recentlyAdded: 'Recently Added',
    mostPlayed: 'Most Played',
    favorites: 'Favorite Tracks',
    albums: 'Albums',
    artists: 'Artists',
    playlists: 'Playlists',
    recommended: 'Recommended For You',
    songsCount: 'tracks',
    playsCount: 'plays',
    noHistory: 'Play any track to build your listening history.',
    listeningToday: 'Listened Today',
    songsHeardToday: 'Songs Today',
    totalListening: 'Total Time',
    topTenTitle: 'Top 10 Most Played',
    topTenEmpty: 'Play your songs to populate your personal Top 10 chart.',
    hoursShort: 'h',
    minutesShort: 'm',
    uniqueSongs: 'unique',
  },
  library: {
    title: 'Music Library',
    tabs: {
      songs: 'All Songs',
      albums: 'Albums',
      artists: 'Artists',
      genres: 'Genres',
      folders: 'Folders',
      favorites: 'Favorites',
      recent: 'Recent',
      most_played: 'Most Played',
    },
    scanFolder: 'Scan Folder',
    addAudioFiles: 'Import Audio',
    rescan: 'Rescan Library',
    scanning: 'Scanning audio files...',
    foundTracks: 'tracks in library',
    sortBy: 'Sort',
    sortTitle: 'Title',
    sortArtist: 'Artist',
    sortAdded: 'Date Added',
    sortPlays: 'Most Played',
    sortDuration: 'Duration',
    selectMode: 'Select',
    cancelSelect: 'Done',
    selectedCount: 'selected',
    addToQueue: 'Add to Queue',
    addToPlaylist: 'Add to Playlist',
    toggleFav: 'Favorite',
    editMetadata: 'Edit Metadata',
    songInfo: 'Track Info',
    deleteFromLibrary: 'Remove from Library',
    emptyTitle: 'No audio tracks yet',
    emptyDesc: 'Grant audio permission on Android for automatic scanning, or select a music folder from your device.',
    localBadge: 'Device',
    studioBadge: 'Audio',
    saveMeta: 'Save Changes',
    customCover: 'Custom Cover',
  },
  player: {
    nowPlaying: 'Now Playing',
    layoutLabel: 'Player Layout',
    layouts: {
      classic: 'Classic',
      vinyl: 'Vinyl',
      fullart: 'Full Artwork',
      minimal: 'Minimal',
      neon: 'Neon',
    },
    lyrics: 'Lyrics',
    queue: 'Queue',
    equalizer: 'Equalizer',
    sleepTimer: 'Sleep Timer',
    share: 'Share',
    speed: 'Speed',
    noLyricsTitle: 'No Lyrics Available',
    noLyricsDesc: 'Add plain text or LRC [mm:ss.xx] synchronized lyrics manually.',
    addLyrics: 'Add Lyrics',
    editLyrics: 'Edit Lyrics',
    saveLyrics: 'Save Lyrics',
    syncLine: 'Stamp Current Time',
    karaokeMode: 'Karaoke Sync',
    queueTitle: 'Playback Queue',
    upNext: 'Up Next',
    clearQueue: 'Clear',
    emptyQueue: 'Queue is empty. Add songs from your library.',
    sleepOff: 'Off',
    sleepMinutes: 'min',
    sleepEndOfTrack: 'End of track',
    shareCopied: 'Track details copied',
  },
  eq: {
    title: 'Audio Engine & Equalizer',
    subtitle: 'Real-time Web Audio 10-band EQ, Bass Boost, Spatializer & Crossfade',
    enableEq: '10-Band Equalizer',
    reset: 'Reset',
    bassBoost: 'Bass Boost',
    virtualizer: 'Stereo Virtualizer',
    reverb: 'Hall Reverb',
    saturation: 'Analog Tape Drive',
    balance: 'Stereo Balance (L / R)',
    crossfade: 'Crossfade Duration',
    normalize: 'Volume Normalization & Limiter',
    playbackSpeed: 'Playback Speed',
    preservePitch: 'Preserve Pitch',
    presets: 'Sound Presets',
    savePreset: 'Save Custom Preset',
    presetNamePlaceholder: 'Preset name...',
    deletePreset: 'Delete',
    customBadge: 'Custom',
    deviceNote: 'All DSP stages process active audio in real time via Web Audio API.',
  },
  playlists: {
    title: 'Playlists',
    createNew: 'New Playlist',
    namePlaceholder: 'Playlist name...',
    create: 'Create',
    rename: 'Rename',
    delete: 'Delete',
    smartPlaylists: 'Smart Playlists',
    yourPlaylists: 'Your Playlists',
    recentlyDeleted: 'Recently Deleted',
    restore: 'Restore',
    emptyPlaylists: 'Create your first playlist to organize Phonk & local tracks.',
    tracks: 'tracks',
    playAll: 'Play All',
    backupExport: 'Export Backup',
    backupImport: 'Import Backup',
    backupSuccess: 'Backup restored',
    moveUp: 'Move Up',
    moveDown: 'Move Down',
    removeSong: 'Remove',
  },
  search: {
    title: 'Global Search',
    placeholder: 'Search songs, artists, albums, genres, folders...',
    recentSearches: 'Recent Searches',
    clearHistory: 'Clear History',
    allResults: 'Results',
    songs: 'Songs',
    artists: 'Artists',
    albums: 'Albums',
    playlists: 'Playlists',
    genres: 'Genres',
    folders: 'Folders',
    noResults: 'No matching audio results found.',
  },
  settings: {
    title: 'Settings',
    categories: {
      appearance: 'Appearance',
      audio: 'Audio & Playback',
      library: 'Library & Data',
      language: 'Language',
      about: 'About',
    },
    themes: 'Built-in & Custom Themes',
    customAccent: 'Custom Accent Color',
    customBg: 'Custom Background',
    amoledMode: 'Pure AMOLED Black (#000000)',
    gradientBg: 'Ambient Gradient Lighting',
    dynamicArtwork: 'Dynamic Artwork Backdrop',
    smoothAnimations: 'Smooth UI Animations',
    showMiniPlayerProgress: 'Mini-Player Progress Bar',
    compactTrackList: 'Compact Song Rows',
    keepScreenAwake: 'Keep Screen Awake While Playing',
    visualizerStyle: 'Visualizer Style',
    visualizerColor: 'Visualizer Color',
    visualizerSensitivity: 'Sensitivity',
    visualizerSpeed: 'Animation Speed',
    visualizerOpacity: 'Backdrop Opacity',
    saveCustomTheme: 'Save Current Theme',
    themeNamePlaceholder: 'Theme name...',
    restoreDefaults: 'Restore Default Themes',
    playerLayout: 'Default Player Layout',
    autoScan: 'Auto-scan local library on launch',
    minDuration: 'Exclude short clips under (seconds)',
    excludedFolders: 'Excluded Folders',
    addExcludedFolder: 'Folder name to exclude...',
    resumePlayback: 'Restore last played track on open',
    pauseOnDisconnect: 'Pause when audio device disconnects',
    gaplessPlayback: 'Gapless queue transitions',
    selectLanguage: 'App Language',
    storageStats: 'Library Statistics',
    totalTracks: 'Total Tracks',
    localFiles: 'Device Files',
    totalPlays: 'Total Plays',
    backupTitle: 'Playlists & Settings Backup',
    exportBackup: 'Export Backup JSON',
    importBackup: 'Restore Backup JSON',
    resetStats: 'Reset Listening Stats',
    statsResetDone: 'Listening stats reset',
    aboutTitle: 'VOID MUSIC',
    aboutDesc: 'High-precision offline Phonk & Hi-Res local audio player crafted for pure Android performance.',
    privacyNote: '100% Offline · All music, playlists, and stats stay privately on your device.',
    versionLabel: 'Version 1.0.0',
  },
  common: {
    play: 'Play',
    pause: 'Pause',
    cancel: 'Cancel',
    save: 'Save',
    close: 'Close',
    confirm: 'Confirm',
    offlineBadge: 'Offline Mode',
    installApp: 'Install App',
    seconds: 's',
    minutes: 'm',
  },
};

const ar: Translations = {
  nav: {
    home: 'الرئيسية',
    library: 'المكتبة',
    playlists: 'القوائم',
    search: 'بحث',
    settings: 'الإعدادات',
  },
  greetings: {
    morning: 'صباح الخير',
    afternoon: 'مساء النور',
    evening: 'مساء الخير',
    night: 'جلسة ليلية هادئة',
  },
  home: {
    subtitle: 'مشغل موسيقى أوفلاين ومعالج صوت فونك احترافي',
    featuredNow: 'المشغل الرئيسي',
    scanDevice: 'مسح مجلد موسيقى',
    importFiles: 'استيراد ملفات صوت',
    recentlyPlayed: 'شُغّل مؤخراً',
    recentlyAdded: 'أُضيف حديثاً',
    mostPlayed: 'الأكثر تشغيلاً',
    favorites: 'المفضلة',
    albums: 'الألبومات',
    artists: 'الفنانون',
    playlists: 'قوائم التشغيل',
    recommended: 'مقترح لك حسب استماعك',
    songsCount: 'مقطع',
    playsCount: 'تشغيل',
    noHistory: 'شغّل أي مقطع لتظهر توصياتك وسجل الاستماع هنا.',
    listeningToday: 'مدة الاستماع اليوم',
    songsHeardToday: 'الأغاني المسموعة اليوم',
    totalListening: 'إجمالي الاستماع',
    topTenTitle: 'أكثر 10 أغاني استماعاً',
    topTenEmpty: 'ابدأ بسماع أغانيك لتظهر هنا قائمة أكثر 10 مقاطع تستمع إليها.',
    hoursShort: 'س',
    minutesShort: 'د',
    uniqueSongs: 'فريدة',
  },
  library: {
    title: 'مكتبة الموسيقى',
    tabs: {
      songs: 'كل الأغاني',
      albums: 'الألبومات',
      artists: 'الفنانون',
      genres: 'الأنواع',
      folders: 'المجلدات',
      favorites: 'المفضلة',
      recent: 'الأخيرة',
      most_played: 'الأكثر تشغيلاً',
    },
    scanFolder: 'مسح مجلد',
    addAudioFiles: 'استيراد صوت',
    rescan: 'إعادة المسح',
    scanning: 'جاري مسح الملفات الصوتية...',
    foundTracks: 'مقطع في المكتبة',
    sortBy: 'ترتيب',
    sortTitle: 'الاسم',
    sortArtist: 'الفنان',
    sortAdded: 'تاريخ الإضافة',
    sortPlays: 'الأكثر تشغيلاً',
    sortDuration: 'المدة',
    selectMode: 'تحديد',
    cancelSelect: 'تم',
    selectedCount: 'محدد',
    addToQueue: 'أضف لقائمة الانتظار',
    addToPlaylist: 'أضف لقائمة تشغيل',
    toggleFav: 'تفضيل',
    editMetadata: 'تعديل البيانات',
    songInfo: 'معلومات المقطع',
    deleteFromLibrary: 'إزالة من المكتبة',
    emptyTitle: 'لا توجد أغاني في المكتبة بعد',
    emptyDesc: 'يتم مسح أغاني الهاتف تلقائياً عند منح إذن الصوت على أندرويد، أو يمكنك اختيار مجلد الموسيقى مباشرة.',
    localBadge: 'الجهاز',
    studioBadge: 'صوت',
    saveMeta: 'حفظ التعديلات',
    customCover: 'غلاف مخصص',
  },
  player: {
    nowPlaying: 'يعمل الآن',
    layoutLabel: 'تصميم المشغل',
    layouts: {
      classic: 'كلاسيكي',
      vinyl: 'فينيل دوّار',
      fullart: 'غلاف كامل',
      minimal: 'بسيط',
      neon: 'نيون',
    },
    lyrics: 'الكلمات',
    queue: 'الانتظار',
    equalizer: 'المعادل EQ',
    sleepTimer: 'مؤقت النوم',
    share: 'مشاركة',
    speed: 'السرعة',
    noLyricsTitle: 'لا توجد كلمات لهذا المقطع',
    noLyricsDesc: 'يمكنك إضافة كلمات نصية أو متزامنة بصيغة LRC يدوياً.',
    addLyrics: 'إضافة كلمات',
    editLyrics: 'تعديل الكلمات',
    saveLyrics: 'حفظ الكلمات',
    syncLine: 'تثبيت الوقت الحالي',
    karaokeMode: 'تمرير كاريوكي',
    queueTitle: 'قائمة الانتظار',
    upNext: 'التالي',
    clearQueue: 'مسح',
    emptyQueue: 'قائمة الانتظار فارغة. أضف مقاطع من المكتبة.',
    sleepOff: 'إيقاف',
    sleepMinutes: 'دقيقة',
    sleepEndOfTrack: 'نهاية المقطع الحالي',
    shareCopied: 'تم نسخ تفاصيل المقطع',
  },
  eq: {
    title: 'محرك الصوت والمعادل الاحترافي',
    subtitle: 'معالج صوت حقيقي بـ 10 نطاقات، تضخيم بيس، محيطي وتلاشي متداخل',
    enableEq: 'تفعيل المعادل (10 نطاقات)',
    reset: 'إعادة ضبط',
    bassBoost: 'تضخيم البيس (Bass Boost)',
    virtualizer: 'الصوت المحيطي (Virtualizer)',
    reverb: 'صدى القاعة (Reverb)',
    saturation: 'تشبّع الكاسيت التناظري',
    balance: 'توازن السماعات (يمين / يسار)',
    crossfade: 'التداخل بين الأغاني (Crossfade)',
    normalize: 'توحيد وموازنة مستوى الصوت',
    playbackSpeed: 'سرعة التشغيل',
    preservePitch: 'الحفاظ على طبقة الصوت',
    presets: 'الأوضاع الجاهزة',
    savePreset: 'حفظ وضع مخصص',
    presetNamePlaceholder: 'اسم الوضع...',
    deletePreset: 'حذف',
    customBadge: 'مخصص',
    deviceNote: 'جميع الفلاتر تعالج الصوت فعلياً في الوقت الحقيقي عبر محرك Web Audio.',
  },
  playlists: {
    title: 'قوائم التشغيل',
    createNew: 'قائمة جديدة',
    namePlaceholder: 'اسم قائمة التشغيل...',
    create: 'إنشاء',
    rename: 'إعادة تسمية',
    delete: 'حذف',
    smartPlaylists: 'القوائم الذكية',
    yourPlaylists: 'قوائمك',
    recentlyDeleted: 'المحذوفة مؤخراً',
    restore: 'استعادة',
    emptyPlaylists: 'أنشئ أول قائمة تشغيل لترتيب مقاطع الفونك وملفاتك.',
    tracks: 'مقطع',
    playAll: 'تشغيل الكل',
    backupExport: 'تصدير نسخة احتياطية',
    backupImport: 'استيراد نسخة',
    backupSuccess: 'تمت استعادة النسخة بنجاح',
    moveUp: 'لأعلى',
    moveDown: 'لأسفل',
    removeSong: 'إزالة',
  },
  search: {
    title: 'البحث الشامل',
    placeholder: 'ابحث في الأغاني، الفنانين، الألبومات، الأنواع، المجلدات...',
    recentSearches: 'عمليات البحث الأخيرة',
    clearHistory: 'مسح السجل',
    allResults: 'النتائج',
    songs: 'الأغاني',
    artists: 'الفنانون',
    albums: 'الألبومات',
    playlists: 'القوائم',
    genres: 'الأنواع',
    folders: 'المجلدات',
    noResults: 'لا توجد نتائج صوتية مطابقة.',
  },
  settings: {
    title: 'الإعدادات',
    categories: {
      appearance: 'المظهر والحركة',
      audio: 'الصوت والتشغيل',
      library: 'المكتبة والبيانات',
      language: 'اللغة',
      about: 'حول التطبيق',
    },
    themes: 'الثيمات المدمجة والمخصصة',
    customAccent: 'لون التمييز المخصص',
    customBg: 'لون الخلفية المخصص',
    amoledMode: 'وضع AMOLED الأسود الخالص (#000000)',
    gradientBg: 'تدرجات إضاءة نيون خفيفة',
    dynamicArtwork: 'خلفية ديناميكية من غلاف الألبوم',
    smoothAnimations: 'أنميشن وتنقلات سلسة',
    showMiniPlayerProgress: 'شريط التقدم في المشغل المصغر',
    compactTrackList: 'عرض مضغوط لقائمة الأغاني',
    keepScreenAwake: 'إبقاء الشاشة مضاءة أثناء التشغيل',
    visualizerStyle: 'نمط المرقاب البصري',
    visualizerColor: 'لون المرقاب',
    visualizerSensitivity: 'الحساسية',
    visualizerSpeed: 'سرعة الحركة',
    visualizerOpacity: 'شفافية الخلفية',
    saveCustomTheme: 'حفظ الثيم الحالي',
    themeNamePlaceholder: 'اسم الثيم...',
    restoreDefaults: 'استعادة الثيمات الافتراضية',
    playerLayout: 'شكل المشغل الافتراضي',
    autoScan: 'فحص المكتبة تلقائياً عند التثبيت',
    minDuration: 'استبعاد المقاطع القصيرة أقل من (ثانية)',
    excludedFolders: 'المجلدات المستبعدة',
    addExcludedFolder: 'اسم المجلد للاستبعاد...',
    resumePlayback: 'استعادة آخر مقطع عند فتح التطبيق',
    pauseOnDisconnect: 'إيقاف التشغيل عند فصل السماعة',
    gaplessPlayback: 'تشغيل متواصل بدون فجوات',
    selectLanguage: 'لغة التطبيق',
    storageStats: 'إحصائيات المكتبة',
    totalTracks: 'إجمالي المقاطع',
    localFiles: 'ملفات الجهاز',
    totalPlays: 'مرات التشغيل',
    backupTitle: 'النسخ الاحتياطي للقوائم والإعدادات',
    exportBackup: 'تصدير نسخة احتياطية JSON',
    importBackup: 'استعادة نسخة احتياطية JSON',
    resetStats: 'تصفير إحصائيات الاستماع',
    statsResetDone: 'تم تصفير الإحصائيات',
    aboutTitle: 'VOID MUSIC',
    aboutDesc: 'مشغل موسيقى أوفلاين متطور بدعم الفونك ومعالج الصوت الاحترافي وتخصيص المظهر الكامل.',
    privacyNote: 'يعمل بدون إنترنت 100% · جميع أغانيك وقوائمك وإحصائياتك محفوظة بخصوصية على جهازك فقط.',
    versionLabel: 'الإصدار 1.0.0',
  },
  common: {
    play: 'تشغيل',
    pause: 'إيقاف مؤقت',
    cancel: 'إلغاء',
    save: 'حفظ',
    close: 'إغلاق',
    confirm: 'تأكيد',
    offlineBadge: 'وضع بدون إنترنت',
    installApp: 'تثبيت التطبيق',
    seconds: 'ث',
    minutes: 'د',
  },
};

const pt: Translations = {
  ...en,
  nav: {
    home: 'Início',
    library: 'Biblioteca',
    playlists: 'Playlists',
    search: 'Buscar',
    settings: 'Ajustes',
  },
  greetings: {
    morning: 'Bom dia',
    afternoon: 'Boa tarde',
    evening: 'Boa noite',
    night: 'Sessão da madrugada',
  },
  home: {
    ...en.home,
    subtitle: 'Player Offline de Phonk e Áudio Hi-Res',
    scanDevice: 'Escanear Pasta',
    importFiles: 'Importar Áudio',
    recentlyPlayed: 'Tocados Recentemente',
    recentlyAdded: 'Adicionados Agora',
    mostPlayed: 'Mais Tocadas',
    favorites: 'Favoritas',
    albums: 'Álbuns',
    artists: 'Artistas',
    playlists: 'Playlists',
    recommended: 'Recomendados para Você',
    songsCount: 'faixas',
    playsCount: 'reproduções',
    listeningToday: 'Tempo Hoje',
    songsHeardToday: 'Músicas Hoje',
    totalListening: 'Tempo Total',
    topTenTitle: 'Top 10 Mais Tocadas',
    topTenEmpty: 'Ouça suas músicas para montar seu Top 10.',
    hoursShort: 'h',
    minutesShort: 'm',
    uniqueSongs: 'únicas',
  },
  library: {
    ...en.library,
    title: 'Biblioteca Musical',
    tabs: {
      songs: 'Todas',
      albums: 'Álbuns',
      artists: 'Artistas',
      genres: 'Gêneros',
      folders: 'Pastas',
      favorites: 'Favoritas',
      recent: 'Recentes',
      most_played: 'Mais Tocadas',
    },
    scanFolder: 'Escanear Pasta',
    addAudioFiles: 'Importar Áudios',
    rescan: 'Reescanear',
  },
  player: {
    ...en.player,
    nowPlaying: 'Tocando Agora',
    lyrics: 'Letras',
    queue: 'Fila',
    equalizer: 'Equalizador',
    sleepTimer: 'Temporizador',
    share: 'Compartilhar',
  },
  eq: {
    ...en.eq,
    title: 'Motor de Áudio & Equalizador',
    bassBoost: 'Reforço de Graves',
    virtualizer: 'Virtualizador Espacial',
    presets: 'Perfis de Som',
  },
  settings: {
    ...en.settings,
    title: 'Configurações',
    categories: {
      appearance: 'Aparência',
      audio: 'Áudio & Reprodução',
      library: 'Biblioteca & Dados',
      language: 'Idioma',
      about: 'Sobre',
    },
    smoothAnimations: 'Animações Suaves',
    showMiniPlayerProgress: 'Barra de Progresso no Mini-Player',
    compactTrackList: 'Lista Compacta',
    keepScreenAwake: 'Manter Tela Ativa ao Tocar',
    selectLanguage: 'Idioma do Aplicativo',
  },
  common: {
    ...en.common,
    play: 'Tocar',
    pause: 'Pausar',
    cancel: 'Cancelar',
    save: 'Salvar',
    close: 'Fechar',
    offlineBadge: 'Modo Offline',
  },
};

const es: Translations = {
  ...en,
  nav: {
    home: 'Inicio',
    library: 'Biblioteca',
    playlists: 'Listas',
    search: 'Buscar',
    settings: 'Ajustes',
  },
  greetings: {
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
    night: 'Sesión nocturna',
  },
  home: {
    ...en.home,
    subtitle: 'Reproductor Offline de Phonk y Audio Hi-Res',
    scanDevice: 'Escanear Carpeta',
    importFiles: 'Importar Audio',
    recentlyPlayed: 'Escuchado Recientemente',
    recentlyAdded: 'Añadido Recientemente',
    mostPlayed: 'Más Escuchadas',
    favorites: 'Favoritas',
    albums: 'Álbumes',
    artists: 'Artistas',
    playlists: 'Listas',
    recommended: 'Recomendado para Ti',
    songsCount: 'pistas',
    playsCount: 'reproducciones',
    listeningToday: 'Tiempo Hoy',
    songsHeardToday: 'Canciones Hoy',
    totalListening: 'Tiempo Total',
    topTenTitle: 'Top 10 Más Escuchadas',
    topTenEmpty: 'Escucha tus pistas para ver tu Top 10 personal.',
    hoursShort: 'h',
    minutesShort: 'm',
    uniqueSongs: 'únicas',
  },
  library: {
    ...en.library,
    title: 'Biblioteca Musical',
    tabs: {
      songs: 'Canciones',
      albums: 'Álbumes',
      artists: 'Artistas',
      genres: 'Géneros',
      folders: 'Carpetas',
      favorites: 'Favoritas',
      recent: 'Recientes',
      most_played: 'Más Escuchadas',
    },
  },
  player: {
    ...en.player,
    nowPlaying: 'Reproduciendo',
    lyrics: 'Letras',
    queue: 'Cola',
    equalizer: 'Ecualizador',
    sleepTimer: 'Temporizador',
    share: 'Compartir',
  },
  settings: {
    ...en.settings,
    title: 'Configuración',
    categories: {
      appearance: 'Apariencia',
      audio: 'Audio & Reproducción',
      library: 'Biblioteca & Datos',
      language: 'Idioma',
      about: 'Acerca de',
    },
    smoothAnimations: 'Animaciones Fluidas',
    showMiniPlayerProgress: 'Progreso en Mini-Reproductor',
    compactTrackList: 'Lista Compacta',
    keepScreenAwake: 'Mantener Pantalla Encendida',
    selectLanguage: 'Idioma de la Aplicación',
  },
  common: {
    ...en.common,
    play: 'Reproducir',
    pause: 'Pausar',
    cancel: 'Cancelar',
    save: 'Guardar',
    close: 'Cerrar',
    offlineBadge: 'Modo Sin Conexión',
  },
};

const ru: Translations = {
  ...en,
  nav: {
    home: 'Главная',
    library: 'Медиатека',
    playlists: 'Плейлисты',
    search: 'Поиск',
    settings: 'Настройки',
  },
  greetings: {
    morning: 'Доброе утро',
    afternoon: 'Добрый день',
    evening: 'Добрый вечер',
    night: 'Ночная сессия',
  },
  home: {
    ...en.home,
    subtitle: 'Офлайн Phonk плеер и студия эффектов',
    scanDevice: 'Сканировать папку',
    importFiles: 'Добавить аудио',
    recentlyPlayed: 'Недавние',
    recentlyAdded: 'Добавленные',
    mostPlayed: 'Популярные',
    favorites: 'Избранное',
    albums: 'Альбомы',
    artists: 'Исполнители',
    playlists: 'Плейлисты',
    recommended: 'Рекомендации',
    songsCount: 'треков',
    playsCount: 'прослушиваний',
    listeningToday: 'Сегодня',
    songsHeardToday: 'Треков сегодня',
    totalListening: 'Всего времени',
    topTenTitle: 'Топ-10 треков',
    topTenEmpty: 'Слушайте музыку, чтобы составить личный Топ-10.',
    hoursShort: 'ч',
    minutesShort: 'м',
    uniqueSongs: 'уник.',
  },
  library: {
    ...en.library,
    title: 'Медиатека',
    tabs: {
      songs: 'Все треки',
      albums: 'Альбомы',
      artists: 'Артисты',
      genres: 'Жанры',
      folders: 'Папки',
      favorites: 'Избранное',
      recent: 'Недавние',
      most_played: 'Топ треков',
    },
  },
  player: {
    ...en.player,
    nowPlaying: 'Сейчас играет',
    lyrics: 'Текст',
    queue: 'Очередь',
    equalizer: 'Эквалайзер',
    sleepTimer: 'Таймер сна',
    share: 'Поделиться',
  },
  eq: {
    ...en.eq,
    title: 'Аудиодвижок и Эквалайзер',
    bassBoost: 'Усиление баса',
    virtualizer: 'Объёмный звук',
    presets: 'Пресеты',
  },
  settings: {
    ...en.settings,
    title: 'Настройки',
    categories: {
      appearance: 'Оформление',
      audio: 'Звук и Плеер',
      library: 'Медиатека и Данные',
      language: 'Язык',
      about: 'О приложении',
    },
    smoothAnimations: 'Плавные анимации',
    showMiniPlayerProgress: 'Прогресс в мини-плеере',
    compactTrackList: 'Компактный список треков',
    keepScreenAwake: 'Не выключать экран при игре',
    selectLanguage: 'Язык приложения',
  },
  common: {
    ...en.common,
    play: 'Играть',
    pause: 'Пауза',
    cancel: 'Отмена',
    save: 'Сохранить',
    close: 'Закрыть',
    offlineBadge: 'Офлайн-режим',
  },
};

const fr: Translations = {
  ...en,
  nav: {
    home: 'Accueil',
    library: 'Bibliothèque',
    playlists: 'Playlists',
    search: 'Recherche',
    settings: 'Paramètres',
  },
  greetings: {
    morning: 'Bonjour',
    afternoon: 'Bon après-midi',
    evening: 'Bonsoir',
    night: 'Session nocturne',
  },
  home: {
    ...en.home,
    subtitle: 'Lecteur Audio Offline Phonk & Hi-Res',
    scanDevice: 'Scanner Dossier',
    importFiles: 'Importer Audio',
    recentlyPlayed: 'Écoutés Récemment',
    recentlyAdded: 'Ajoutés Récemment',
    mostPlayed: 'Les Plus Écoutés',
    favorites: 'Favoris',
    albums: 'Albums',
    artists: 'Artistes',
    playlists: 'Playlists',
    recommended: 'Recommandés pour Vous',
    songsCount: 'titres',
    playsCount: 'écoutes',
    listeningToday: 'Écoute Aujourd’hui',
    songsHeardToday: 'Titres Aujourd’hui',
    totalListening: 'Temps Total',
    topTenTitle: 'Top 10 Plus Écoutés',
    topTenEmpty: 'Écoutez vos morceaux pour voir votre Top 10.',
    hoursShort: 'h',
    minutesShort: 'm',
    uniqueSongs: 'uniques',
  },
  library: {
    ...en.library,
    title: 'Bibliothèque',
    tabs: {
      songs: 'Titres',
      albums: 'Albums',
      artists: 'Artistes',
      genres: 'Genres',
      folders: 'Dossiers',
      favorites: 'Favoris',
      recent: 'Récents',
      most_played: 'Plus Écoutés',
    },
  },
  player: {
    ...en.player,
    nowPlaying: 'Lecture en cours',
    lyrics: 'Paroles',
    queue: 'File',
    equalizer: 'Égaliseur',
    sleepTimer: 'Minuteur',
    share: 'Partager',
  },
  settings: {
    ...en.settings,
    title: 'Paramètres',
    categories: {
      appearance: 'Apparence',
      audio: 'Audio & Lecture',
      library: 'Bibliothèque & Données',
      language: 'Langue',
      about: 'À propos',
    },
    smoothAnimations: 'Animations Fluides',
    showMiniPlayerProgress: 'Progression Mini-Lecteur',
    compactTrackList: 'Liste Compacte',
    keepScreenAwake: 'Garder l’écran allumé',
    selectLanguage: 'Langue de l’application',
  },
  common: {
    ...en.common,
    play: 'Lire',
    pause: 'Pause',
    cancel: 'Annuler',
    save: 'Enregistrer',
    close: 'Fermer',
    offlineBadge: 'Mode Hors-ligne',
  },
};

export const TRANSLATIONS: Record<SupportedLanguage, Translations> = {
  ar,
  en,
  pt,
  es,
  ru,
  fr,
};
