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

  function callPlugin(method, arg) {
    try {
      const plugin = getPlugin();
      if (!plugin || typeof plugin[method] !== 'function') return Promise.resolve(null);
      const res = arg !== undefined ? plugin[method](arg) : plugin[method]();
      if (res && typeof res.catch === 'function') {
        return res.catch((err) => {
          console.warn(`[AudifyNativeBridge] ${method} failed:`, err);
          return null;
        });
      }
      return Promise.resolve(res);
    } catch (err) {
      console.warn(`[AudifyNativeBridge] ${method} error:`, err);
      return Promise.resolve(null);
    }
  }

  function parseOptionalSec(val) {
    if (val === null || val === undefined || val === '') return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }

  async function sendQueue(tracks = [], startIndex = 0, autoplay = true) {
    const plugin = getPlugin();
    if (!plugin) return null;
    queueRevision += 1;
    const rev = queueRevision;
    const list = Array.isArray(tracks) ? tracks : [];
    const safeStart = Math.max(0, Number(startIndex) || 0);
    const payload = [];
    let mappedStartIndex = 0;
    let mappedFound = false;

    for (let i = 0; i < list.length; i++) {
      const t = list[i];
      if (!t || typeof t.audioUrl !== 'string' || t.audioUrl.length === 0) continue;
      if (!mappedFound && i >= safeStart) {
        mappedStartIndex = payload.length;
        mappedFound = true;
      }
      const entrySec = parseOptionalSec(t.entry_sec !== undefined ? t.entry_sec : t.entrySec);
      const exitSec = parseOptionalSec(t.exit_sec !== undefined ? t.exit_sec : t.exitSec);
      const durationSec = parseOptionalSec(t.duration_sec !== undefined ? t.duration_sec : t.durationSec);
      const rawArt = t.artworkUrl ?? t.artwork ?? t.coverUrl;
      const artworkUrl = (typeof rawArt === 'string' && rawArt.trim() && rawArt !== 'null' && rawArt !== 'undefined')
        ? rawArt.trim()
        : null;

      const item = {
        song_id: String(t.song_id || t.id || ''),
        title: String(t.title || 'Audify Track'),
        artist: String(t.artist || 'Audify DJ'),
        audioUrl: t.audioUrl,
        entry_sec: entrySec !== null ? entrySec : 0,
        duration_sec: durationSec !== null && durationSec > 0 ? durationSec : 210,
        play_full: Boolean(t.play_full ?? t.playFull),
      };
      if (exitSec !== null) item.exit_sec = exitSec;
      if (artworkUrl) item.artworkUrl = artworkUrl;
      payload.push(item);
    }

    if (!payload.length) return null;
    if (!mappedFound) mappedStartIndex = 0;
    return callPlugin('loadQueue', { tracks: payload, startIndex: mappedStartIndex, revision: rev, autoplay });
  }

  function isStaleEvent(evt) {
    if (!evt) return true;
    return evt.revision !== undefined && Number(evt.revision) < queueRevision;
  }

  function attachListeners() {
    const plugin = getPlugin();
    if (!plugin || typeof plugin.addListener !== 'function') return;
    plugin.addListener('playbackState', (evt) => {
      if (isStaleEvent(evt)) return;
      const pc = window.__audifyPlayback;
      if (!pc) return;
      if (typeof evt.index === 'number' && evt.index >= 0 && evt.index < pc.queue.length && evt.index !== pc.queueIndex) {
        pc.queueIndex = evt.index;
        pc.emit({ type: 'trackChange', index: evt.index, track: pc.queue[evt.index] || null });
      }
      if (evt.state) {
        pc.setState(evt.state);
      }
    });
    plugin.addListener('trackChange', (evt) => {
      if (isStaleEvent(evt)) return;
      const pc = window.__audifyPlayback;
      if (!pc) return;
      if (typeof evt.index === 'number' && evt.index >= 0 && evt.index < pc.queue.length) {
        pc.queueIndex = evt.index;
        pc.emit({ type: 'trackChange', index: evt.index, track: pc.queue[evt.index] || evt.track || null });
      } else if (evt.track) {
        pc.emit({ type: 'trackChange', index: pc.queueIndex, track: evt.track });
      }
    });
    plugin.addListener('progress', (evt) => {
      if (isStaleEvent(evt)) return;
      const pc = window.__audifyPlayback;
      if (pc && typeof evt.seconds === 'number') {
        const qTrack = pc.queue[pc.queueIndex];
        const fallbackDur = qTrack?.duration_sec ?? qTrack?.durationSec ?? 0;
        const duration = Number.isFinite(evt.duration) && evt.duration > 0 ? evt.duration : fallbackDur;
        pc.syncMediaPosition?.(evt.seconds, duration);
        pc.emit({ type: 'progress', currentTime: evt.seconds, duration });
      }
    });
    plugin.addListener('error', (evt) => {
      if (isStaleEvent(evt)) return;
      const pc = window.__audifyPlayback;
      if (!pc) return;
      pc.setState('ERROR');
      pc.emit({
        type: 'error',
        code: evt.code ?? 0,
        message: evt.message || 'Native audio playback error.',
      });
    });
  }

  window.__audifyNativeBridge = {
    isAvailable,
    sendQueue,
    play: () => callPlugin('play'),
    pause: () => callPlugin('pause'),
    seek: (seconds) => callPlugin('seek', { seconds }),
    next: () => callPlugin('next'),
    previous: () => callPlugin('previous'),
    setVolume: (volume) => callPlugin('setVolume', { volume }),
    getState: () => callPlugin('getState'),
    getRevision: () => queueRevision,
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachListeners);
  } else {
    attachListeners();
  }
})();
