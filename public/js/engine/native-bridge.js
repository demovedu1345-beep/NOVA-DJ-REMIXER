// ============================================================================
// Audify Typed Native Bridge (Capacitor AudifyAudioPlugin <-> PlaybackController)
// Ensures native state takes precedence & guards against stale queue revisions
// ============================================================================

(function initAudifyNativeBridge() {
  if (typeof window === 'undefined') return;
  if (window.__audifyNativeBridge) return;

  let queueRevision = 0;

  function getPlugin() {
    return window.Capacitor?.Plugins?.AudifyAudio || null;
  }

  function isAvailable() {
    return Boolean(window.Capacitor?.isNativePlatform?.() && getPlugin());
  }

  async function sendQueue(tracks = [], startIndex = 0, autoplay = true) {
    const plugin = getPlugin();
    if (!plugin) return null;
    queueRevision += 1;
    const rev = queueRevision;
    const payload = tracks
      .filter((t) => t && typeof t.audioUrl === 'string' && t.audioUrl.length > 0)
      .map((t) => ({
        song_id: String(t.song_id || t.id || ''),
        title: String(t.title || 'Audify Track'),
        artist: String(t.artist || 'Audify DJ'),
        audioUrl: t.audioUrl,
        artworkUrl: t.artworkUrl || null,
        entry_sec: Number(t.entry_sec || 0),
        exit_sec: Number.isFinite(Number(t.exit_sec)) ? Number(t.exit_sec) : null,
        duration_sec: Number(t.duration_sec || 210),
        play_full: Boolean(t.play_full),
      }));
    return plugin.loadQueue({ tracks: payload, startIndex, revision: rev, autoplay });
  }

  function attachListeners() {
    const plugin = getPlugin();
    if (!plugin || typeof plugin.addListener !== 'function') return;
    plugin.addListener('playbackState', (evt) => {
      if (!evt || (evt.revision && evt.revision < queueRevision)) return;
      const pc = window.__audifyPlayback;
      if (pc && evt.state) {
        pc.setState(evt.state);
        if (typeof evt.index === 'number') pc.queueIndex = evt.index;
      }
    });
    plugin.addListener('progress', (evt) => {
      if (!evt || (evt.revision && evt.revision < queueRevision)) return;
      const pc = window.__audifyPlayback;
      if (pc && typeof evt.seconds === 'number') {
        pc.emit({ type: 'progress', currentTime: evt.seconds, duration: pc.queue[pc.queueIndex]?.duration_sec || 0 });
      }
    });
  }

  window.__audifyNativeBridge = {
    isAvailable,
    sendQueue,
    play: () => getPlugin()?.play(),
    pause: () => getPlugin()?.pause(),
    seek: (seconds) => getPlugin()?.seek({ seconds }),
    next: () => getPlugin()?.next(),
    previous: () => getPlugin()?.previous(),
    getState: () => getPlugin()?.getState(),
    getRevision: () => queueRevision,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachListeners);
  } else {
    attachListeners();
  }
})();
