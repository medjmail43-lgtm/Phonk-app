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
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "VoidMediaScanner",
    permissions = {
        @Permission(
            alias = "mediaAudio",
            strings = { Manifest.permission.READ_MEDIA_AUDIO }
        ),
        @Permission(
            alias = "legacyStorage",
            strings = { Manifest.permission.READ_EXTERNAL_STORAGE }
        )
    }
)
public class VoidMediaScannerPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    private String getActiveAlias() {
        return Build.VERSION.SDK_INT >= 33 ? "mediaAudio" : "legacyStorage";
    }

    @PluginMethod
    public void checkAudioPermission(PluginCall call) {
        boolean granted = getPermissionState(getActiveAlias()) == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void requestAudioPermission(PluginCall call) {
        String alias = getActiveAlias();
        if (getPermissionState(alias) == PermissionState.GRANTED) {
            JSObject ret = new JSObject();
            ret.put("granted", true);
            call.resolve(ret);
            return;
        }
        requestPermissionForAlias(alias, call, "audioPermissionCallback");
    }

    @PermissionCallback
    private void audioPermissionCallback(PluginCall call) {
        boolean granted = getPermissionState(getActiveAlias()) == PermissionState.GRANTED;
        JSObject ret = new JSObject();
        ret.put("granted", granted);
        call.resolve(ret);
    }

    @PluginMethod
    public void scanAudio(PluginCall call) {
        if (getPermissionState(getActiveAlias()) != PermissionState.GRANTED) {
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

        executor.execute(() -> {
            JSArray tracks = new JSArray();
            ContentResolver resolver = getContext().getContentResolver();
            File coverDir = new File(getContext().getCacheDir(), "void_covers");
            if (!coverDir.exists()) {
                coverDir.mkdirs();
            }

            Uri collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI;
            List<String> projectionList = new ArrayList<>();
            projectionList.add(MediaStore.Audio.Media._ID);
            projectionList.add(MediaStore.Audio.Media.TITLE);
            projectionList.add(MediaStore.Audio.Media.ARTIST);
            projectionList.add(MediaStore.Audio.Media.ALBUM);
            projectionList.add(MediaStore.Audio.Media.ALBUM_ID);
            projectionList.add(MediaStore.Audio.Media.DURATION);
            projectionList.add(MediaStore.Audio.Media.DATA);
            projectionList.add(MediaStore.Audio.Media.SIZE);
            projectionList.add(MediaStore.Audio.Media.MIME_TYPE);
            projectionList.add(MediaStore.Audio.Media.DATE_ADDED);
            projectionList.add(MediaStore.Audio.Media.IS_MUSIC);

            String[] projection = projectionList.toArray(new String[0]);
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

                        File audioFile = new File(filePath);
                        if (!audioFile.exists() || !audioFile.canRead()) continue;

                        long durationMs = cursor.getLong(durCol);
                        int durationSec = (int) Math.max(0, durationMs / 1000L);
                        if (durationSec < minDurationSec) continue;

                        File parentDir = audioFile.getParentFile();
                        String folderName = parentDir != null ? parentDir.getName() : "Music";
                        String folderLower = folderName.toLowerCase(Locale.ROOT);
                        boolean excluded = false;
                        for (String ex : excludedFolders) {
                            if (folderLower.contains(ex) || filePath.toLowerCase(Locale.ROOT).contains("/" + ex + "/")) {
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
                            String fname = audioFile.getName();
                            int dot = fname.lastIndexOf('.');
                            title = dot > 0 ? fname.substring(0, dot) : fname;
                        }
                        if (artist == null || artist.trim().isEmpty() || "<unknown>".equalsIgnoreCase(artist)) {
                            artist = "Unknown Artist";
                        }
                        if (album == null || album.trim().isEmpty()) {
                            album = folderName;
                        }

                        String coverPath = resolveAlbumCover(coverDir, albumId, filePath);
                        String lrcLyrics = readSidecarLrc(filePath);

                        JSObject obj = new JSObject();
                        obj.put("id", "ms-" + mediaId);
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
                        if (lrcLyrics != null) {
                            obj.put("lyrics", lrcLyrics);
                        }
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
        });
    }

    private String resolveAlbumCover(File coverDir, long albumId, String audioFilePath) {
        File cached = new File(coverDir, "alb_" + albumId + ".jpg");
        if (cached.exists() && cached.length() > 0) {
            return cached.getAbsolutePath();
        }
        MediaMetadataRetriever mmr = new MediaMetadataRetriever();
        try {
            mmr.setDataSource(audioFilePath);
            byte[] art = mmr.getEmbeddedPicture();
            if (art != null && art.length > 0) {
                try (FileOutputStream fos = new FileOutputStream(cached)) {
                    fos.write(art);
                }
                return cached.getAbsolutePath();
            }
        } catch (Exception ignored) {
        } finally {
            try {
                mmr.release();
            } catch (Exception ignored) {
            }
        }
        return "";
    }

    private String readSidecarLrc(String audioFilePath) {
        try {
            int dot = audioFilePath.lastIndexOf('.');
            if (dot <= 0) return null;
            File lrcFile = new File(audioFilePath.substring(0, dot) + ".lrc");
            if (!lrcFile.exists() || !lrcFile.canRead() || lrcFile.length() > 102400) {
                return null;
            }
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(
                new InputStreamReader(new FileInputStream(lrcFile), StandardCharsets.UTF_8)
            )) {
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line).append('\n');
                }
            }
            String out = sb.toString().trim();
            return out.isEmpty() ? null : out;
        } catch (Exception ignored) {
            return null;
        }
    }
}
