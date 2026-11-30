package party.audify.dj

import android.content.Context
import android.media.AudioManager
import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "AudifyAudio")
class AudifyAudioPlugin : Plugin() {
    private var exoPlayer: ExoPlayer? = null
    private var queueRevision: Int = 0
    private var userPaused: Boolean = false

    override fun load() {
        bridge.activity?.runOnUiThread {
            ensurePlayer()
        }
    }

    private fun ensurePlayer(): ExoPlayer {
        exoPlayer?.let { return it }
        val audioAttrs = AudioAttributes.Builder()
            .setUsage(C.USAGE_MEDIA)
            .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
            .build()

        val player = ExoPlayer.Builder(context)
            .setAudioAttributes(audioAttrs, true)
            .setHandleAudioBecomingNoisy(true)
            .build()

        player.addListener(object : Player.Listener {
            override fun onPlaybackStateChanged(playbackState: Int) {
                val label = when (playbackState) {
                    Player.STATE_BUFFERING -> "BUFFERING"
                    Player.STATE_READY -> if (player.playWhenReady) "PLAYING" else "READY"
                    Player.STATE_ENDED -> "ENDED"
                    else -> "IDLE"
                }
                emitState(label)
            }

            override fun onIsPlayingChanged(isPlaying: Boolean) {
                if (isPlaying) emitState("PLAYING")
                else if (userPaused) emitState("PAUSED")
            }

            override fun onMediaItemTransition(mediaItem: MediaItem?, reason: Int) {
                emitState(if (player.isPlaying) "PLAYING" else "READY")
            }
        })
        exoPlayer = player
        return player
    }

    @PluginMethod
    fun loadQueue(call: PluginCall) {
        val rawTracks = call.getArray("tracks") ?: run {
            call.reject("tracks array is required")
            return
        }
        val startIdx = call.getInt("startIndex") ?: 0
        val rev = call.getInt("revision") ?: (queueRevision + 1)
        val autoplay = call.getBoolean("autoplay") ?: true

        val items = mutableListOf<MediaItem>()
        for (i in 0 until rawTracks.length()) {
            val obj = rawTracks.optJSONObject(i) ?: continue
            val url = obj.optString("audioUrl", "")
            if (url.isEmpty()) continue

            val songId = obj.optString("song_id", "track-$i")
            val title = obj.optString("title", "Audify Track")
            val artist = obj.optString("artist", "Audify DJ")
            val startMs = (obj.optDouble("entry_sec", 0.0).coerceAtLeast(0.0) * 1000).toLong()
            val exitSec = obj.optDouble("exit_sec", -1.0)
            val playFull = obj.optBoolean("play_full", false)

            val builder = MediaItem.Builder()
                .setMediaId(songId)
                .setUri(url)
                .setMediaMetadata(
                    MediaMetadata.Builder()
                        .setTitle(title)
                        .setArtist(artist)
                        .build()
                )

            if (!playFull && exitSec > 0 && (exitSec * 1000).toLong() > startMs) {
                builder.setClippingConfiguration(
                    MediaItem.ClippingConfiguration.Builder()
                        .setStartPositionMs(startMs)
                        .setEndPositionMs((exitSec * 1000).toLong())
                        .build()
                )
            } else if (startMs > 0) {
                builder.setClippingConfiguration(
                    MediaItem.ClippingConfiguration.Builder()
                        .setStartPositionMs(startMs)
                        .build()
                )
            }
            items.add(builder.build())
        }

        queueRevision = rev
        userPaused = !autoplay
        bridge.activity?.runOnUiThread {
            val p = ensurePlayer()
            p.setMediaItems(items, startIdx.coerceIn(0, (items.size - 1).coerceAtLeast(0)), 0L)
            p.prepare()
            p.playWhenReady = autoplay
            call.resolve(JSObject().put("loaded", items.size).put("revision", queueRevision))
        }
    }

    @PluginMethod
    fun play(call: PluginCall) {
        userPaused = false
        bridge.activity?.runOnUiThread {
            ensurePlayer().play()
            call.resolve(JSObject().put("state", "PLAYING"))
        }
    }

    @PluginMethod
    fun pause(call: PluginCall) {
        userPaused = true
        bridge.activity?.runOnUiThread {
            ensurePlayer().pause()
            call.resolve(JSObject().put("state", "PAUSED"))
        }
    }

    @PluginMethod
    fun seek(call: PluginCall) {
        val sec = call.getDouble("seconds") ?: 0.0
        bridge.activity?.runOnUiThread {
            ensurePlayer().seekTo((sec.coerceAtLeast(0.0) * 1000).toLong())
            call.resolve(JSObject().put("seconds", sec))
        }
    }

    @PluginMethod
    fun next(call: PluginCall) {
        bridge.activity?.runOnUiThread {
            val p = ensurePlayer()
            if (p.hasNextMediaItem()) p.seekToNextMediaItem()
            call.resolve(JSObject().put("index", p.currentMediaItemIndex))
        }
    }

    @PluginMethod
    fun previous(call: PluginCall) {
        bridge.activity?.runOnUiThread {
            val p = ensurePlayer()
            if (p.currentPosition > 4000L || !p.hasPreviousMediaItem()) p.seekTo(0L)
            else p.seekToPreviousMediaItem()
            call.resolve(JSObject().put("index", p.currentMediaItemIndex))
        }
    }

    @PluginMethod
    fun getState(call: PluginCall) {
        bridge.activity?.runOnUiThread {
            val p = ensurePlayer()
            val st = if (p.isPlaying) "PLAYING" else if (userPaused) "PAUSED" else "IDLE"
            call.resolve(
                JSObject()
                    .put("state", st)
                    .put("index", p.currentMediaItemIndex)
                    .put("revision", queueRevision)
                    .put("songId", p.currentMediaItem?.mediaId ?: "")
                    .put("position", p.currentPosition / 1000.0)
            )
        }
    }

    private fun emitState(state: String) {
        val p = exoPlayer ?: return
        val data = JSObject()
            .put("state", state)
            .put("index", p.currentMediaItemIndex)
            .put("revision", queueRevision)
            .put("songId", p.currentMediaItem?.mediaId ?: "")
        notifyListeners("playbackState", data)
    }

    override fun handleOnDestroy() {
        exoPlayer?.release()
        exoPlayer = null
    }
}
