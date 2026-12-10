package com.voidmusic.player;

import android.content.Context;
import android.content.Intent;
import android.os.Build;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

@CapacitorPlugin(name = "VoidNativeAudio")
public class VoidNativeAudioPlugin extends Plugin {

    @Override
    public void load() {
        VoidPlaybackService.setStateListener((isPlaying, currentIndex, trackId, currentTime, duration) -> {
            JSObject data = new JSObject();
            data.put("isPlaying", isPlaying);
            data.put("currentIndex", currentIndex);
            data.put("trackId", trackId);
            data.put("currentTime", currentTime);
            data.put("duration", duration);
            notifyListeners("playbackState", data);
        });
        try {
            Context ctx = getContext();
            ctx.startService(new Intent(ctx, VoidPlaybackService.class));
        } catch (Exception ignored) {
        }
    }

    private VoidPlaybackService ensureService(boolean foreground) {
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc == null) {
            Context ctx = getContext();
            Intent intent = new Intent(ctx, VoidPlaybackService.class);
            try {
                if (foreground && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    ctx.startForegroundService(intent);
                } else {
                    ctx.startService(intent);
                }
            } catch (Exception ignored) {
            }
        }
        return VoidPlaybackService.getInstance();
    }

    @PluginMethod
    public void setQueue(PluginCall call) {
        JSArray arr = call.getArray("tracks");
        int currentIndex = call.getInt("currentIndex", 0);
        boolean shuffle = Boolean.TRUE.equals(call.getBoolean("shuffle", false));
        String repeatMode = call.getString("repeatMode", "all");

        List<VoidPlaybackService.TrackItem> list = new ArrayList<>();
        if (arr != null) {
            for (int i = 0; i < arr.length(); i++) {
                try {
                    JSONObject obj = arr.getJSONObject(i);
                    VoidPlaybackService.TrackItem item = new VoidPlaybackService.TrackItem();
                    item.id = obj.optString("id", "");
                    item.title = obj.optString("title", "Unknown");
                    item.artist = obj.optString("artist", "Unknown");
                    item.album = obj.optString("album", "Music");
                    item.filePath = obj.optString("filePath", "");
                    item.coverPath = obj.optString("coverPath", "");
                    item.duration = obj.optInt("duration", 0);
                    list.add(item);
                } catch (Exception ignored) {
                }
            }
        }

        VoidPlaybackService svc = ensureService(false);
        if (svc != null) {
            svc.setQueue(list, currentIndex, shuffle, repeatMode);
        } else {
            VoidPlaybackService.queuePending(list, currentIndex, shuffle, repeatMode);
        }
        call.resolve();
    }

    @PluginMethod
    public void setModes(PluginCall call) {
        boolean shuffle = Boolean.TRUE.equals(call.getBoolean("shuffle", false));
        String repeatMode = call.getString("repeatMode", "all");
        boolean pauseOnDisconnect = Boolean.TRUE.equals(call.getBoolean("pauseOnDisconnect", true));
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) {
            svc.setPlaybackModes(shuffle, repeatMode, pauseOnDisconnect);
        }
        call.resolve();
    }

    @PluginMethod
    public void playIndex(PluginCall call) {
        int index = call.getInt("index", 0);
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) {
            Context ctx = getContext();
            Intent serviceIntent = new Intent(ctx, VoidPlaybackService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(serviceIntent);
            } else {
                ctx.startService(serviceIntent);
            }
            svc.playIndex(index);
        } else {
            VoidPlaybackService.requestPendingPlay(index);
            ensureService(true);
        }
        call.resolve();
    }

    @PluginMethod
    public void togglePlayPause(PluginCall call) {
        VoidPlaybackService svc = ensureService(false);
        boolean nowPlaying = false;
        if (svc != null) {
            if (svc.isPlaying()) {
                svc.pausePlayback();
                nowPlaying = false;
            } else {
                svc.resumePlayback();
                nowPlaying = svc.isPlaying();
            }
        }
        JSObject ret = new JSObject();
        ret.put("isPlaying", nowPlaying);
        call.resolve(ret);
    }

    @PluginMethod
    public void pause(PluginCall call) {
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) svc.pausePlayback();
        call.resolve();
    }

    @PluginMethod
    public void next(PluginCall call) {
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) svc.skipNext();
        call.resolve();
    }

    @PluginMethod
    public void previous(PluginCall call) {
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) svc.skipPrevious();
        call.resolve();
    }

    @PluginMethod
    public void seek(PluginCall call) {
        double sec = call.getDouble("seconds", 0.0);
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) svc.seekToSeconds(sec);
        call.resolve();
    }

    @PluginMethod
    public void setVolumeBalance(PluginCall call) {
        float vol = call.getFloat("volume", 0.88f);
        float bal = call.getFloat("balance", 0.0f);
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) svc.updateVolumeBalance(vol, bal);
        call.resolve();
    }

    @PluginMethod
    public void setAudioSettings(PluginCall call) {
        boolean eqEnabled = Boolean.TRUE.equals(call.getBoolean("eqEnabled", true));
        boolean bassBoostEnabled = Boolean.TRUE.equals(call.getBoolean("bassBoostEnabled", true));
        int bassBoost = call.getInt("bassBoost", 8);
        boolean virtualizerEnabled = Boolean.TRUE.equals(call.getBoolean("virtualizerEnabled", true));
        float virtualizer = call.getFloat("virtualizer", 0.45f);
        float speed = call.getFloat("speed", 1.0f);
        boolean preservePitch = Boolean.TRUE.equals(call.getBoolean("preservePitch", false));

        int[] bands = new int[10];
        JSArray bandsArr = call.getArray("eqBands");
        if (bandsArr != null) {
            for (int i = 0; i < Math.min(10, bandsArr.length()); i++) {
                try {
                    bands[i] = bandsArr.getInt(i);
                } catch (Exception ignored) {
                }
            }
        }

        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        if (svc != null) {
            svc.updateAudioFx(
                eqEnabled, bands, bassBoostEnabled, bassBoost,
                virtualizerEnabled, virtualizer, speed, preservePitch
            );
        }
        call.resolve();
    }

    @PluginMethod
    public void getState(PluginCall call) {
        VoidPlaybackService svc = VoidPlaybackService.getInstance();
        JSObject ret = new JSObject();
        if (svc != null) {
            ret.put("isPlaying", svc.isPlaying());
            ret.put("currentIndex", svc.getCurrentIndex());
            ret.put("trackId", svc.getCurrentTrackId());
            ret.put("currentTime", svc.getCurrentTimeSeconds());
            ret.put("duration", svc.getDurationSeconds());
        } else {
            ret.put("isPlaying", false);
            ret.put("currentIndex", -1);
            ret.put("trackId", "");
            ret.put("currentTime", 0);
            ret.put("duration", 0);
        }
        call.resolve(ret);
    }
}
