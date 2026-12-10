package com.voidmusic.player;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.PlaybackParams;
import android.media.audiofx.BassBoost;
import android.media.audiofx.Equalizer;
import android.media.audiofx.Virtualizer;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.media.MediaMetadata;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;

import java.io.File;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class VoidPlaybackService extends Service {

    public static final String ACTION_PLAY = "com.voidmusic.player.ACTION_PLAY";
    public static final String ACTION_PAUSE = "com.voidmusic.player.ACTION_PAUSE";
    public static final String ACTION_TOGGLE = "com.voidmusic.player.ACTION_TOGGLE";
    public static final String ACTION_NEXT = "com.voidmusic.player.ACTION_NEXT";
    public static final String ACTION_PREV = "com.voidmusic.player.ACTION_PREV";
    public static final String ACTION_STOP = "com.voidmusic.player.ACTION_STOP";

    private static final String CHANNEL_ID = "void_music_playback";
    private static final int NOTIFICATION_ID = 7041;

    public static class TrackItem {
        public String id;
        public String title;
        public String artist;
        public String album;
        public String filePath;
        public String coverPath;
        public int duration;
    }

    public interface StateListener {
        void onStateChanged(boolean isPlaying, int currentIndex, String trackId, double currentTime, double duration);
    }

    private static VoidPlaybackService instance;
    private static StateListener stateListener;
    private static final List<TrackItem> pendingQueue = new ArrayList<>();
    private static int pendingIndex = -1;
    private static boolean pendingShuffle = false;
    private static String pendingRepeat = "all";
    private static boolean pendingAutoPlay = false;

    public static synchronized void queuePending(List<TrackItem> list, int index, boolean isShuffle, String repeat) {
        pendingQueue.clear();
        if (list != null) pendingQueue.addAll(list);
        pendingIndex = index;
        pendingShuffle = isShuffle;
        pendingRepeat = repeat != null ? repeat : "all";
    }

    public static synchronized void requestPendingPlay(int index) {
        pendingIndex = index;
        pendingAutoPlay = true;
    }

    public static VoidPlaybackService getInstance() {
        return instance;
    }

    public static void setStateListener(StateListener listener) {
        stateListener = listener;
    }

    private MediaPlayer mediaPlayer;
    private MediaSession mediaSession;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private NotificationManager notificationManager;

    private Equalizer equalizer;
    private BassBoost bassBoostFx;
    private Virtualizer virtualizerFx;

    private final List<TrackItem> queue = new ArrayList<>();
    private int currentIndex = -1;
    private boolean shuffle = false;
    private String repeatMode = "all"; // off, all, one
    private final Random random = new Random();

    private float volume = 0.88f;
    private float balance = 0.0f;
    private float speed = 1.0f;
    private boolean preservePitch = false;

    private boolean eqEnabled = true;
    private int[] eqBands = new int[] { 6, 5, 3, 0, -1, 1, 3, 4, 2, 1 };
    private boolean bassBoostEnabled = true;
    private int bassBoostDb = 8;
    private boolean virtualizerEnabled = true;
    private float virtualizerAmount = 0.45f;
    private boolean pauseOnDisconnect = true;

    private final Handler progressHandler = new Handler(Looper.getMainLooper());
    private final ExecutorService playbackExecutor = Executors.newSingleThreadExecutor();
    private volatile long playGeneration = 0L;
    private int consecutiveErrors = 0;
    private String cachedCoverPath = "";
    private Bitmap cachedCoverBitmap = null;

    private final Runnable progressRunnable = new Runnable() {
        @Override
        public void run() {
            emitState();
            if (isPlaying()) {
                progressHandler.postDelayed(this, 450);
            }
        }
    };

    private final BroadcastReceiver noisyReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (AudioManager.ACTION_AUDIO_BECOMING_NOISY.equals(intent.getAction()) && pauseOnDisconnect) {
                pausePlayback();
            }
        }
    };

    private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            pausePlayback();
        } else if (focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT_CAN_DUCK) {
            if (mediaPlayer != null) {
                applyVolumeAndBalance(volume * 0.35f, balance);
            }
        } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
            if (mediaPlayer != null) {
                applyVolumeAndBalance(volume, balance);
            }
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        notificationManager = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);

        createNotificationChannel();
        initMediaSession();

        IntentFilter noisyFilter = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) {
            registerReceiver(noisyReceiver, noisyFilter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(noisyReceiver, noisyFilter);
        }

        synchronized (VoidPlaybackService.class) {
            if (!pendingQueue.isEmpty()) {
                setQueue(pendingQueue, pendingIndex, pendingShuffle, pendingRepeat);
                pendingQueue.clear();
            }
            if (pendingAutoPlay && pendingIndex >= 0) {
                int idx = pendingIndex;
                pendingAutoPlay = false;
                playIndex(idx);
            }
        }
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && notificationManager != null) {
            NotificationChannel ch = new NotificationChannel(
                CHANNEL_ID,
                "VOID MUSIC Playback",
                NotificationManager.IMPORTANCE_LOW
            );
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            notificationManager.createNotificationChannel(ch);
        }
    }

    private void initMediaSession() {
        mediaSession = new MediaSession(this, "VoidMusicSession");
        mediaSession.setCallback(new MediaSession.Callback() {
            @Override
            public void onPlay() {
                resumePlayback();
            }

            @Override
            public void onPause() {
                pausePlayback();
            }

            @Override
            public void onSkipToNext() {
                skipNext();
            }

            @Override
            public void onSkipToPrevious() {
                skipPrevious();
            }

            @Override
            public void onSeekTo(long pos) {
                seekToSeconds(pos / 1000.0);
            }

            @Override
            public void onStop() {
                pausePlayback();
            }
        });
        mediaSession.setActive(true);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && intent.getAction() != null) {
            switch (intent.getAction()) {
                case ACTION_PLAY:
                    resumePlayback();
                    break;
                case ACTION_PAUSE:
                    pausePlayback();
                    break;
                case ACTION_TOGGLE:
                    if (isPlaying()) pausePlayback();
                    else resumePlayback();
                    break;
                case ACTION_NEXT:
                    skipNext();
                    break;
                case ACTION_PREV:
                    skipPrevious();
                    break;
                case ACTION_STOP:
                    pausePlayback();
                    stopForegroundCompat();
                    stopSelf();
                    break;
            }
        }
        return START_STICKY;
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        progressHandler.removeCallbacks(progressRunnable);
        playbackExecutor.shutdownNow();
        try {
            unregisterReceiver(noisyReceiver);
        } catch (Exception ignored) {
        }
        releaseAudioEffects();
        if (mediaPlayer != null) {
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {
            }
            mediaPlayer = null;
        }
        if (mediaSession != null) {
            mediaSession.release();
        }
        instance = null;
    }

    public synchronized void setQueue(List<TrackItem> newQueue, int index, boolean isShuffle, String repeat) {
        queue.clear();
        queue.addAll(newQueue);
        shuffle = isShuffle;
        repeatMode = repeat != null ? repeat : "all";
        if (index >= 0 && index < queue.size()) {
            currentIndex = index;
        } else if (queue.isEmpty()) {
            currentIndex = -1;
        } else if (currentIndex < 0 || currentIndex >= queue.size()) {
            currentIndex = 0;
        }
    }

    public synchronized void setPlaybackModes(boolean isShuffle, String repeat, boolean pauseOnNoisy) {
        shuffle = isShuffle;
        repeatMode = repeat != null ? repeat : "all";
        pauseOnDisconnect = pauseOnNoisy;
    }

    public synchronized void playIndex(int index) {
        if (queue.isEmpty() || index < 0 || index >= queue.size()) return;
        currentIndex = index;
        TrackItem item = queue.get(currentIndex);
        final long gen = ++playGeneration;
        playbackExecutor.execute(() -> startPlayingPath(item, gen));
    }

    private synchronized void startPlayingPath(TrackItem item, long gen) {
        if (gen != playGeneration) return;
        if (item == null || item.filePath == null || item.filePath.isEmpty()) return;
        requestAudioFocus();
        releaseAudioEffects();

        if (mediaPlayer == null) {
            mediaPlayer = new MediaPlayer();
            mediaPlayer.setWakeMode(getApplicationContext(), PowerManager.PARTIAL_WAKE_LOCK);
            mediaPlayer.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .build()
            );
            mediaPlayer.setOnCompletionListener(mp -> handleTrackCompleted());
            mediaPlayer.setOnErrorListener((mp, what, extra) -> {
                consecutiveErrors++;
                if (consecutiveErrors < Math.min(queue.size(), 5)) {
                    skipNext();
                } else {
                    consecutiveErrors = 0;
                    pausePlayback();
                }
                return true;
            });
        } else {
            try {
                mediaPlayer.reset();
            } catch (Exception ignored) {
            }
        }

        try {
            mediaPlayer.setDataSource(item.filePath);
            mediaPlayer.prepare();
            if (gen != playGeneration) return;
            applyVolumeAndBalance(volume, balance);
            applySpeedAndPitch(speed, preservePitch);
            attachAudioEffects(mediaPlayer.getAudioSessionId());
            mediaPlayer.start();
            consecutiveErrors = 0;

            updateMediaSessionAndNotification(true);
            progressHandler.removeCallbacks(progressRunnable);
            progressHandler.post(progressRunnable);
            emitState();
        } catch (Exception e) {
            emitState();
        }
    }

    private void handleTrackCompleted() {
        if ("one".equals(repeatMode) && currentIndex >= 0 && currentIndex < queue.size()) {
            playIndex(currentIndex);
        } else if ("all".equals(repeatMode) || currentIndex < queue.size() - 1) {
            skipNext();
        } else {
            updateMediaSessionAndNotification(false);
            emitState();
        }
    }

    public synchronized void resumePlayback() {
        if (mediaPlayer != null && !mediaPlayer.isPlaying()) {
            requestAudioFocus();
            mediaPlayer.start();
            updateMediaSessionAndNotification(true);
            progressHandler.removeCallbacks(progressRunnable);
            progressHandler.post(progressRunnable);
            emitState();
        } else if (mediaPlayer == null && currentIndex >= 0 && currentIndex < queue.size()) {
            playIndex(currentIndex);
        }
    }

    public synchronized void pausePlayback() {
        if (mediaPlayer != null && mediaPlayer.isPlaying()) {
            mediaPlayer.pause();
        }
        progressHandler.removeCallbacks(progressRunnable);
        updateMediaSessionAndNotification(false);
        emitState();
    }

    public synchronized void skipNext() {
        if (queue.isEmpty()) return;
        if (shuffle && queue.size() > 1) {
            int nextIdx = random.nextInt(queue.size());
            if (nextIdx == currentIndex) {
                nextIdx = (currentIndex + 1) % queue.size();
            }
            playIndex(nextIdx);
        } else {
            playIndex((currentIndex + 1) % queue.size());
        }
    }

    public synchronized void skipPrevious() {
        if (queue.isEmpty()) return;
        if (mediaPlayer != null && mediaPlayer.getCurrentPosition() > 4000) {
            seekToSeconds(0);
            return;
        }
        int prevIdx = (currentIndex - 1 + queue.size()) % queue.size();
        playIndex(prevIdx);
    }

    public synchronized void seekToSeconds(double seconds) {
        if (mediaPlayer == null) return;
        try {
            int ms = (int) Math.max(0, Math.min(seconds * 1000.0, mediaPlayer.getDuration()));
            mediaPlayer.seekTo(ms);
            updateMediaSessionAndNotification(isPlaying());
            emitState();
        } catch (Exception ignored) {
        }
    }

    public synchronized void updateVolumeBalance(float vol, float bal) {
        this.volume = Math.max(0f, Math.min(1f, vol));
        this.balance = Math.max(-1f, Math.min(1f, bal));
        applyVolumeAndBalance(this.volume, this.balance);
    }

    private void applyVolumeAndBalance(float vol, float bal) {
        if (mediaPlayer == null) return;
        float left = bal > 0 ? vol * (1f - bal) : vol;
        float right = bal < 0 ? vol * (1f + bal) : vol;
        try {
            mediaPlayer.setVolume(left, right);
        } catch (Exception ignored) {
        }
    }

    public synchronized void updateAudioFx(
        boolean eqOn,
        int[] bands,
        boolean bassOn,
        int bassDb,
        boolean virtOn,
        float virtAmt,
        float spd,
        boolean keepPitch
    ) {
        this.eqEnabled = eqOn;
        if (bands != null && bands.length == 10) {
            this.eqBands = bands;
        }
        this.bassBoostEnabled = bassOn;
        this.bassBoostDb = bassDb;
        this.virtualizerEnabled = virtOn;
        this.virtualizerAmount = virtAmt;
        this.speed = spd;
        this.preservePitch = keepPitch;

        applyEffectsValues();
        applySpeedAndPitch(this.speed, this.preservePitch);
    }

    private void applySpeedAndPitch(float spd, boolean keepPitch) {
        if (mediaPlayer == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;
        try {
            boolean wasPlaying = mediaPlayer.isPlaying();
            PlaybackParams params = mediaPlayer.getPlaybackParams();
            float clampedSpeed = Math.max(0.5f, Math.min(1.5f, spd));
            params.setSpeed(clampedSpeed);
            params.setPitch(keepPitch ? 1.0f : (float) Math.pow(clampedSpeed, 0.72));
            mediaPlayer.setPlaybackParams(params);
            if (!wasPlaying && mediaPlayer.isPlaying()) {
                mediaPlayer.pause();
            }
        } catch (Exception ignored) {
        }
    }

    private void attachAudioEffects(int sessionId) {
        try {
            equalizer = new Equalizer(0, sessionId);
            bassBoostFx = new BassBoost(0, sessionId);
            virtualizerFx = new Virtualizer(0, sessionId);
            applyEffectsValues();
        } catch (Exception ignored) {
        }
    }

    private void applyEffectsValues() {
        try {
            if (equalizer != null) {
                equalizer.setEnabled(eqEnabled);
                short numBands = equalizer.getNumberOfBands();
                short[] range = equalizer.getBandLevelRange();
                short minLvl = range[0];
                short maxLvl = range[1];
                for (short b = 0; b < numBands; b++) {
                    int mappedIdx = Math.min(9, (b * 10) / Math.max(1, numBands));
                    int db = eqBands[mappedIdx]; // -12 to +12
                    short mB = (short) Math.max(minLvl, Math.min(maxLvl, db * 100));
                    equalizer.setBandLevel(b, mB);
                }
            }
        } catch (Exception ignored) {
        }

        try {
            if (bassBoostFx != null) {
                bassBoostFx.setEnabled(bassBoostEnabled && bassBoostDb > 0);
                if (bassBoostFx.getStrengthSupported()) {
                    short strength = (short) Math.min(1000, Math.max(0, (bassBoostDb * 1000) / 15));
                    bassBoostFx.setStrength(strength);
                }
            }
        } catch (Exception ignored) {
        }

        try {
            if (virtualizerFx != null) {
                virtualizerFx.setEnabled(virtualizerEnabled && virtualizerAmount > 0.02f);
                if (virtualizerFx.getStrengthSupported()) {
                    short strength = (short) Math.min(1000, Math.max(0, (int) (virtualizerAmount * 1000)));
                    virtualizerFx.setStrength(strength);
                }
            }
        } catch (Exception ignored) {
        }
    }

    private void releaseAudioEffects() {
        try {
            if (equalizer != null) {
                equalizer.release();
                equalizer = null;
            }
            if (bassBoostFx != null) {
                bassBoostFx.release();
                bassBoostFx = null;
            }
            if (virtualizerFx != null) {
                virtualizerFx.release();
                virtualizerFx = null;
            }
        } catch (Exception ignored) {
        }
    }

    private void requestAudioFocus() {
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(
                    new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                )
                .setOnAudioFocusChangeListener(focusListener)
                .build();
            audioManager.requestAudioFocus(audioFocusRequest);
        } else {
            audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_MUSIC, AudioManager.AUDIOFOCUS_GAIN);
        }
    }

    private void updateMediaSessionAndNotification(boolean playing) {
        TrackItem item = (currentIndex >= 0 && currentIndex < queue.size()) ? queue.get(currentIndex) : null;
        if (item == null) return;

        Bitmap artwork = null;
        if (item.coverPath != null && !item.coverPath.isEmpty()) {
            if (item.coverPath.equals(cachedCoverPath) && cachedCoverBitmap != null) {
                artwork = cachedCoverBitmap;
            } else {
                File f = new File(item.coverPath);
                if (f.exists()) {
                    BitmapFactory.Options opts = new BitmapFactory.Options();
                    opts.inSampleSize = 2;
                    artwork = BitmapFactory.decodeFile(item.coverPath, opts);
                    cachedCoverPath = item.coverPath;
                    cachedCoverBitmap = artwork;
                }
            }
        }

        long posMs = mediaPlayer != null ? mediaPlayer.getCurrentPosition() : 0;
        long durMs = mediaPlayer != null ? mediaPlayer.getDuration() : item.duration * 1000L;

        MediaMetadata.Builder metaBuilder = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, item.title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, item.artist)
            .putString(MediaMetadata.METADATA_KEY_ALBUM, item.album)
            .putLong(MediaMetadata.METADATA_KEY_DURATION, durMs);
        if (artwork != null) {
            metaBuilder.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, artwork);
        }
        mediaSession.setMetadata(metaBuilder.build());

        long actions = PlaybackState.ACTION_PLAY
            | PlaybackState.ACTION_PAUSE
            | PlaybackState.ACTION_PLAY_PAUSE
            | PlaybackState.ACTION_SKIP_TO_NEXT
            | PlaybackState.ACTION_SKIP_TO_PREVIOUS
            | PlaybackState.ACTION_SEEK_TO;

        mediaSession.setPlaybackState(
            new PlaybackState.Builder()
                .setActions(actions)
                .setState(
                    playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED,
                    posMs,
                    speed
                )
                .build()
        );

        int piFlags = Build.VERSION.SDK_INT >= 23
            ? PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            : PendingIntent.FLAG_UPDATE_CURRENT;

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent contentIntent = PendingIntent.getActivity(this, 0, openIntent, piFlags);

        PendingIntent prevPi = PendingIntent.getService(
            this, 1, new Intent(this, VoidPlaybackService.class).setAction(ACTION_PREV), piFlags
        );
        PendingIntent togglePi = PendingIntent.getService(
            this, 2, new Intent(this, VoidPlaybackService.class).setAction(ACTION_TOGGLE), piFlags
        );
        PendingIntent nextPi = PendingIntent.getService(
            this, 3, new Intent(this, VoidPlaybackService.class).setAction(ACTION_NEXT), piFlags
        );

        Notification.Builder nb = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID)
            : new Notification.Builder(this);

        nb.setSmallIcon(getApplicationInfo().icon)
            .setContentTitle(item.title)
            .setContentText(item.artist)
            .setSubText(item.album)
            .setContentIntent(contentIntent)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setOnlyAlertOnce(true)
            .setOngoing(playing)
            .addAction(new Notification.Action.Builder(
                android.R.drawable.ic_media_previous, "Previous", prevPi
            ).build())
            .addAction(new Notification.Action.Builder(
                playing ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play,
                playing ? "Pause" : "Play",
                togglePi
            ).build())
            .addAction(new Notification.Action.Builder(
                android.R.drawable.ic_media_next, "Next", nextPi
            ).build())
            .setStyle(new Notification.MediaStyle()
                .setMediaSession(mediaSession.getSessionToken())
                .setShowActionsInCompactView(0, 1, 2));

        if (artwork != null) {
            nb.setLargeIcon(artwork);
        }

        Notification notif = nb.build();
        if (playing) {
            if (Build.VERSION.SDK_INT >= 29) {
                startForeground(NOTIFICATION_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(NOTIFICATION_ID, notif);
            }
        } else if (notificationManager != null) {
            stopForegroundCompat();
            notificationManager.notify(NOTIFICATION_ID, notif);
        }
    }

    private void stopForegroundCompat() {
        if (Build.VERSION.SDK_INT >= 24) {
            stopForeground(STOP_FOREGROUND_DETACH);
        } else {
            stopForeground(false);
        }
    }

    public boolean isPlaying() {
        return mediaPlayer != null && mediaPlayer.isPlaying();
    }

    public int getCurrentIndex() {
        return currentIndex;
    }

    public String getCurrentTrackId() {
        if (currentIndex >= 0 && currentIndex < queue.size()) {
            return queue.get(currentIndex).id;
        }
        return "";
    }

    public double getCurrentTimeSeconds() {
        if (mediaPlayer == null) return 0;
        try {
            return mediaPlayer.getCurrentPosition() / 1000.0;
        } catch (Exception e) {
            return 0;
        }
    }

    public double getDurationSeconds() {
        if (mediaPlayer == null) return 0;
        try {
            int d = mediaPlayer.getDuration();
            return d > 0 ? d / 1000.0 : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    private void emitState() {
        if (stateListener != null) {
            stateListener.onStateChanged(
                isPlaying(),
                getCurrentIndex(),
                getCurrentTrackId(),
                getCurrentTimeSeconds(),
                getDurationSeconds()
            );
        }
    }
}
