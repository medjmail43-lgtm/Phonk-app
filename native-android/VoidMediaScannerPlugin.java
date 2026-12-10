package com.voidmusic.player;

import android.Manifest;
import android.content.ContentResolver;
import android.database.Cursor;
import android.media.MediaMetadataRetriever;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "VoidMediaScanner",
    permissions = {
        @Permission(
            alias = "mediaAudio",
            strings = {
                Manifest.permission.READ_MEDIA_AUDIO,
                Manifest.permission.POST_NOTIFICATIONS
            }
        ),
        @Permission(
            alias = "mediaAudioOnly",
            strings = { Manifest.permission.READ_MEDIA_AUDIO }
        ),
        @Permission(
            alias = "legacyStorage",
            strings = { Manifest.permission.READ_EXTERNAL_STORAGE }
        )
    }
)
public class VoidMediaScannerPlugin extends Plugin {

    private final ExecutorService scanExecutor = Executors.newSingleThreadExecutor();
    private final ExecutorService coverExecutor = Executors.newSingleThreadExecutor();

    private String getAudioAlias() {
        return Build.VERSION.SDK_INT >= 33 ? "mediaAudioOnly" : "legacyStorage";
    }

    @PluginMethod
    public void checkAudioPermission(PluginCall call) {
        boolean granted = getPermissionState(getAudioAlias()) == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestAudioPermission(PluginCall call) {
        String audioAlias = getAudioAlias();
        if (getPermissionState(audioAlias) == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        String requestAlias = Build.VERSION.SDK_INT >= 33 ? "mediaAudio" : "legacyStorage";
        requestPermissionForAlias(requestAlias, call, "audioPermissionCallback");
    }

    @PermissionCallback
    private void audioPermissionCallback(PluginCall call) {
        boolean granted = getPermissionState(getAudioAlias()) == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void scanAudio(PluginCall call) {
        if (getPermissionState(getAudioAlias()) != PermissionState.GRANTED) {
            call.reject("AUDIO_PERMISSION_DENIED");
            return;
        }

        final int minDurationSec = call.getInt("minDurationSec", 10);
        final List<String> excludedFolders = new ArrayList<>();
        JSArray excludedArr = call.getArray("excludedFolders");
        if (excludedArr != null) {
            for (int i = 0; i < excludedArr.length(); i++) {
                try {
                    String f = excludedArr.getString(i);
                    if (f != null && !f.trim().isEmpty()) {
                        excludedFolders.add(f.trim().toLowerCase(Locale.ROOT));
                    }
                } catch (Exception ignored) {
                }
            }
        }

        scanExecutor.execute(() -> {
            JSArray tracks = new JSArray();
            Map<Long, String> pendingCovers = new HashMap<>();
            ContentResolver resolver = getContext().getContentResolver();
            File coverDir = new File(getContext().getCacheDir(), "void_covers");
            if (!coverDir.exists()) {
                coverDir.mkdirs();
            }

            Uri collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
            String[] projection = new String[] {
                MediaStore.Audio.Media._ID,
                MediaStore.Audio.Media.TITLE,
                MediaStore.Audio.Media.ARTIST,
                MediaStore.Audio.Media.ALBUM,
                MediaStore.Audio.Media.ALBUM_ID,
                MediaStore.Audio.Media.DURATION,
                MediaStore.Audio.Media.DATA,
                MediaStore.Audio.Media.SIZE,
                MediaStore.Audio.Media.MIME_TYPE,
                MediaStore.Audio.Media.DATE_ADDED,
                MediaStore.Audio.Media.IS_MUSIC
            };

            String selection = MediaStore.Audio.Media.IS_MUSIC + " != 0";
            String sortOrder = MediaStore.Audio.Media.DATE_ADDED + " DESC";

            try (Cursor cursor = resolver.query(collection, projection, selection, null, sortOrder)) {
                if (cursor != null) {
                    int idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID);
                    int titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE);
                    int artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST);
                    int albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM);
                    int albumIdCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID);
                    int durCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION);
                    int dataCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATA);
                    int sizeCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.SIZE);
                    int mimeCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.MIME_TYPE);
                    int dateCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DATE_ADDED);

                    while (cursor.moveToNext()) {
                        String filePath = cursor.getString(dataCol);
                        if (filePath == null || filePath.isEmpty()) continue;

                        long durationMs = cursor.getLong(durCol);
                        int durationSec = (int) Math.max(0, durationMs / 1000L);
                        if (durationSec < minDurationSec) continue;

                        int lastSlash = filePath.lastIndexOf('/');
                        String folderName = "Music";
                        if (lastSlash > 0) {
                            int prevSlash = filePath.lastIndexOf('/', lastSlash - 1);
                            if (prevSlash >= 0) {
                                folderName = filePath.substring(prevSlash + 1, lastSlash);
                            }
                        }

                        String folderLower = folderName.toLowerCase(Locale.ROOT);
                        String pathLower = filePath.toLowerCase(Locale.ROOT);
                        boolean excluded = false;
                        for (String ex : excludedFolders) {
                            if (folderLower.contains(ex) || pathLower.contains("/" + ex + "/")) {
                                excluded = true;
                                break;
                            }
                        }
                        if (excluded) continue;

                        long mediaId = cursor.getLong(idCol);
                        long albumId = cursor.getLong(albumIdCol);
                        String title = cursor.getString(titleCol);
                        String artist = cursor.getString(artistCol);
                        String album = cursor.getString(albumCol);
                        long size = cursor.getLong(sizeCol);
                        String mime = cursor.getString(mimeCol);
                        long dateAdded = cursor.getLong(dateCol) * 1000L;

                        if (title == null || title.trim().isEmpty()) {
                            String fname = lastSlash >= 0 ? filePath.substring(lastSlash + 1) : filePath;
                            int dot = fname.lastIndexOf('.');
                            title = dot > 0 ? fname.substring(0, dot) : fname;
                        }
                        if (artist == null || artist.trim().isEmpty() || "<unknown>".equalsIgnoreCase(artist)) {
                            artist = "Unknown Artist";
                        }
                        if (album == null || album.trim().isEmpty()) {
                            album = folderName;
                        }

                        // Instant O(1) cache lookup without blocking scan on MediaMetadataRetriever
                        File cachedCover = new File(coverDir, "alb_" + albumId + ".jpg");
                        String coverPath = cachedCover.exists() && cachedCover.length() > 0
                            ? cachedCover.getAbsolutePath()
                            : "";
                        if (coverPath.isEmpty() && !pendingCovers.containsKey(albumId)) {
                            pendingCovers.put(albumId, filePath);
                        }

                        JSObject obj = new JSObject();
                        obj.put("id", "ms-" + mediaId);
                        obj.put("albumId", String.valueOf(albumId));
                        obj.put("title", title.trim());
                        obj.put("artist", artist.trim());
                        obj.put("album", album.trim());
                        obj.put("genre", "Music");
                        obj.put("folder", folderName);
                        obj.put("duration", durationSec);
                        obj.put("filePath", filePath);
                        obj.put("coverPath", coverPath);
                        obj.put("addedAt", dateAdded > 0 ? dateAdded : System.currentTimeMillis());
                        obj.put("fileSize", size);
                        obj.put("mimeType", mime != null ? mime : "audio/mpeg");
                        tracks.put(obj);
                    }
                }
            } catch (Exception e) {
                call.reject("SCAN_FAILED: " + e.getMessage());
                return;
            }

            JSObject result = new JSObject();
            result.put("tracks", tracks);
            call.resolve(result);

            // Extract missing album covers asynchronously in background without blocking UI
            if (!pendingCovers.isEmpty()) {
                extractCoversInBackground(coverDir, pendingCovers);
            }
        });
    }

    private void extractCoversInBackground(File coverDir, Map<Long, String> pendingCovers) {
        coverExecutor.execute(() -> {
            JSObject batch = new JSObject();
            int count = 0;
            for (Map.Entry<Long, String> entry : pendingCovers.entrySet()) {
                long albumId = entry.getKey();
                String audioPath = entry.getValue();
                File target = new File(coverDir, "alb_" + albumId + ".jpg");
                if (target.exists() && target.length() > 0) continue;

                MediaMetadataRetriever mmr = new MediaMetadataRetriever();
                try {
                    mmr.setDataSource(audioPath);
                    byte[] art = mmr.getEmbeddedPicture();
                    if (art != null && art.length > 0) {
                        try (FileOutputStream fos = new FileOutputStream(target)) {
                            fos.write(art);
                        }
                        batch.put(String.valueOf(albumId), target.getAbsolutePath());
                        count++;
                        if (count >= 12) {
                            JSObject ev = new JSObject();
                            ev.put("covers", batch);
                            notifyListeners("coversUpdated", ev);
                            batch = new JSObject();
                            count = 0;
                        }
                    }
                } catch (Exception ignored) {
                } finally {
                    try {
                        mmr.release();
                    } catch (Exception ignored) {
                    }
                }
            }
            if (count > 0) {
                JSObject ev = new JSObject();
                ev.put("covers", batch);
                notifyListeners("coversUpdated", ev);
            }
        });
    }

    @PluginMethod
    public void readSidecarLyrics(PluginCall call) {
        String filePath = call.getString("filePath", "");
        JSObject ret = new JSObject();
        if (filePath == null || filePath.isEmpty()) {
            ret.put("lyrics", "");
            call.resolve(ret);
            return;
        }
        try {
            int dot = filePath.lastIndexOf('.');
            if (dot > 0) {
                File lrcFile = new File(filePath.substring(0, dot) + ".lrc");
                if (lrcFile.exists() && lrcFile.canRead() && lrcFile.length() <= 102400) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader br = new BufferedReader(
                        new InputStreamReader(new FileInputStream(lrcFile), StandardCharsets.UTF_8)
                    )) {
                        String line;
                        while ((line = br.readLine()) != null) {
                            sb.append(line).append('\n');
                        }
                    }
                    ret.put("lyrics", sb.toString().trim());
                    call.resolve(ret);
                    return;
                }
            }
        } catch (Exception ignored) {
        }
        ret.put("lyrics", "");
        call.resolve(ret);
    }
}
