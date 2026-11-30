package party.audify.dj

import android.content.ComponentName
import android.net.Uri
import androidx.core.content.ContextCompat
import androidx.media3.common.MediaItem
import androidx.media3.common.MediaMetadata
import androidx.media3.common.Player
import androidx.media3.session.MediaController
import androidx.media3.session.SessionToken
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.google.common.util.concurrent.ListenableFuture

@CapacitorPlugin(name = "AudifyAudio")
class AudifyAudioPlugin : Plugin() {
    private var controllerFuture: ListenableFuture<MediaController>? = null
    private var controller: MediaController? = null
    private var queueRevision: Int = 0
    private var userPaused: Boolean = false

    override fun load() {
        connectToService {}
    }

    private fun connectToService(onReady: (MediaController) -> Unit) {
        controller?.let {
            onReady(it)
            return
        }
        val act = bridge.activity ?: return
        act.runOnUiThread {
            if (controllerFuture == null) {
                val token = SessionToken(context, ComponentName(context, AudifyMediaSessionService::class.java))
                controllerFuture = MediaController.Builder(context, token).buildAsync()
            }
            controllerFuture?.addListener({
                try {
                    val mc = controllerFuture?.get() ?: return@addListener
                    if (controller == null) {
                        controller = mc
                        mc.addListener(object : Player.Listener {
                            override fun onPlaybackStateChanged(playbackState: Int) {
                                val label = when (playbackState) {
                                    Player.STATE_BUFFERING -> "BUFFERING"
                                    Player.STATE_READY -> if (mc.playWhenReady) "PLAYING" else "READY"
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
                                emitState(if (mc.isPlaying) "PLAYING" else "READY")
                            }
                        })
                    }
                    onReady(mc)
                } catch (e: Exception) {
                    notifyListeners("audioError", JSObject().put("message", e.message ?: "MediaController error"))
                }
            }, ContextCompat.getMainExecutor(context))
        }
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
            val artworkUrl = obj.optString("artworkUrl", "")
            val startMs = (obj.optDouble("entry_sec", 0.0).coerceAtLeast(0.0) * 1000).toLong()
            val exitSec = obj.optDouble("exit_sec", -1.0)
            val playFull = obj.optBoolean("play_full", false)

            val metaBuilder = MediaMetadata.Builder()
                .setTitle(title)
                .setArtist(artist)
            if (artworkUrl.isNotEmpty()) {
                metaBuilder.setArtworkUri(Uri.parse(artworkUrl))
            }

            val builder = MediaItem.Builder()
                .setMediaId(songId)
                .setUri(url)
                .setMediaMetadata(metaBuilder.build())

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
        connectToService { mc ->
            mc.setMediaItems(items, startIdx.coerceIn(0, (items.size - 1).coerceAtLeast(0)), 0L)
            mc.prepare()
            mc.playWhenReady = autoplay
            call.resolve(JSObject().put("loaded", items.size).put("revision", queueRevision))
        }
    }

    @PluginMethod
    fun play(call: PluginCall) {
        userPaused = false
        connectToService { mc ->
            mc.play()
            call.resolve(JSObject().put("state", "PLAYING"))
        }
    }

    @PluginMethod
    fun pause(call: PluginCall) {
        userPaused = true
        connectToService { mc ->
            mc.pause()
            call.resolve(JSObject().put("state", "PAUSED"))
        }
    }

    @PluginMethod
    fun seek(call: PluginCall) {
        val sec = call.getDouble("seconds") ?: 0.0
        connectToService { mc ->
            mc.seekTo((sec.coerceAtLeast(0.0) * 1000).toLong())
            call.resolve(JSObject().put("seconds", sec))
        }
    }

    @PluginMethod
    fun next(call: PluginCall) {
        connectToService { mc ->
            if (mc.hasNextMediaItem()) mc.seekToNextMediaItem()
            call.resolve(JSObject().put("index", mc.currentMediaItemIndex))
        }
    }

    @PluginMethod
    fun previous(call: PluginCall) {
        connectToService { mc ->
            if (mc.currentPosition > 4000L || !mc.hasPreviousMediaItem()) mc.seekTo(0L)
            else mc.seekToPreviousMediaItem()
            call.resolve(JSObject().put("index", mc.currentMediaItemIndex))
        }
    }

    @PluginMethod
    fun getState(call: PluginCall) {
        connectToService { mc ->
            val st = if (mc.isPlaying) "PLAYING" else if (userPaused) "PAUSED" else "IDLE"
            call.resolve(
                JSObject()
                    .put("state", st)
                    .put("index", mc.currentMediaItemIndex)
                    .put("revision", queueRevision)
                    .put("songId", mc.currentMediaItem?.mediaId ?: "")
                    .put("position", mc.currentPosition / 1000.0)
            )
        }
    }

    private fun emitState(state: String) {
        val mc = controller ?: return
        val data = JSObject()
            .put("state", state)
            .put("index", mc.currentMediaItemIndex)
            .put("revision", queueRevision)
            .put("songId", mc.currentMediaItem?.mediaId ?: "")
        notifyListeners("playbackState", data)
    }

    override fun handleOnDestroy() {
        controllerFuture?.let { MediaController.releaseFuture(it) }
        controllerFuture = null
        controller = null
    }
}
