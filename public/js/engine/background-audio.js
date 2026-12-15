// =========================================================================
// Audify Mobile MediaSession, WakeLock & Visibility Playback Guardian
// Avoids competing parent-document audio loops that steal YouTube audio focus
// =========================================================================

(function initBackgroundAudio() {
  if (typeof window === 'undefined') return;
  if (window.__audify_bg_audio_initialized) return;
  window.__audify_bg_audio_initialized = true;

  let isUnlocked = false;
  let wakeLock = null;
  let wakeLockPromise = null;

  function getEngine() {
    return window.__nauxEngine || window.__novaOrchestrator || null;
  }

  function isEngineRunning(engine) {
    return Boolean(engine && (engine.started || engine.running));
  }

  function isExternalAudioActive() {
    const pid = window.__audifyPlayback?.activeProviderId;
    return pid === 'html-audio' || pid === 'native-audio';
  }

  function isMobileUa() {
    const ua = navigator.userAgent || '';
    return /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua));
  }

  function recoverAudioContext() {
    try {
      const ctx = window.__novaOrchestrator?.proMixer?.ctx || getEngine()?.proMixer?.ctx;
      if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        ctx.resume().catch(() => {});
      }
    } catch (_) {}
  }

  function seekEngine(engine, sec) {
    if (!engine) return;
    if (typeof engine.seekLive === 'function') {
      engine.seekLive(sec);
    } else if (typeof engine.seek === 'function') {
      engine.seek(sec);
    } else {
      const deck = engine.liveDeck?.();
      if (deck?.player?.seekTo) {
        deck.player.seekTo(sec, true);
      }
    }
  }

  // Unlock Audio Session Hook (no competing foreground <audio> element)
  async function unlockAudioSession() {
    recoverAudioContext();
    if (isUnlocked) return;
    isUnlocked = true;
    requestWakeLock();
  }

  window.__audifyUnlockAudio = unlockAudioSession;

  ['touchstart', 'touchend', 'pointerdown', 'click', 'keydown'].forEach(evt => {
    window.addEventListener(evt, () => {
      unlockAudioSession();
    }, { capture: true, passive: true });
  });

  // 3. Screen WakeLock API (mutex-protected)
  async function requestWakeLock() {
    if (!('wakeLock' in navigator) || wakeLock || wakeLockPromise) return wakeLock;
    wakeLockPromise = navigator.wakeLock.request('screen')
      .then((lock) => {
        wakeLock = lock;
        lock.addEventListener('release', () => {
          if (wakeLock === lock) wakeLock = null;
        });
        return lock;
      })
      .catch(() => null)
      .finally(() => {
        wakeLockPromise = null;
      });
    return wakeLockPromise;
  }

  // 4. MediaSession API Integration (Lockscreen Controls & Metadata)
  function setupMediaSession() {
    if (!('mediaSession' in navigator)) return;

    try {
      navigator.mediaSession.setActionHandler('play', () => {
        recoverAudioContext();
        if (isExternalAudioActive()) {
          window.__audifyPlayback.play?.();
          navigator.mediaSession.playbackState = 'playing';
          return;
        }
        const engine = getEngine();
        if (engine && typeof engine.resume === 'function') {
          engine.resume();
        } else if (engine && typeof engine.togglePause === 'function' && engine.paused) {
          engine.togglePause();
        } else {
          const deck = engine?.liveDeck?.();
          if (deck?.player?.playVideo) {
            deck.player.playVideo();
          }
        }
        navigator.mediaSession.playbackState = 'playing';
      });

      navigator.mediaSession.setActionHandler('pause', () => {
        if (isExternalAudioActive()) {
          window.__audifyPlayback.pause?.();
          navigator.mediaSession.playbackState = 'paused';
          return;
        }
        const engine = getEngine();
        if (engine && typeof engine.pause === 'function') {
          engine.pause();
        } else if (engine && typeof engine.togglePause === 'function' && !engine.paused) {
          engine.togglePause();
        } else {
          const deck = engine?.liveDeck?.();
          if (deck?.player?.pauseVideo) {
            deck.player.pauseVideo();
          }
        }
        navigator.mediaSession.playbackState = 'paused';
      });

      navigator.mediaSession.setActionHandler('nexttrack', () => {
        if (isExternalAudioActive()) {
          window.__audifyPlayback.next?.();
          return;
        }
        const engine = getEngine();
        if (engine && typeof engine.skip === 'function') {
          engine.skip();
        } else {
          const skipBtn = document.querySelector('button[aria-label*="skip" i], button[aria-label*="next" i], button:has(svg[data-icon="forward"])');
          if (skipBtn) skipBtn.click();
        }
      });

      navigator.mediaSession.setActionHandler('previoustrack', () => {
        if (isExternalAudioActive()) {
          window.__audifyPlayback.previous?.();
          return;
        }
        seekEngine(getEngine(), 0);
      });

      navigator.mediaSession.setActionHandler('seekto', (details) => {
        const seekTime = details.seekTime;
        if (seekTime === undefined || seekTime === null) return;
        if (isExternalAudioActive()) {
          window.__audifyPlayback.seek?.(seekTime);
          return;
        }
        seekEngine(getEngine(), seekTime);
      });
    } catch (e) {
      console.warn('[Audify MediaSession] Handlers registration note:', e);
    }
  }

  let lastTrackId = null;

  function syncMediaSessionMetadata() {
    if (!('mediaSession' in navigator)) return;

    if (isExternalAudioActive()) {
      const pc = window.__audifyPlayback;
      const track = pc?.queue?.[pc.queueIndex];
      if (!track) return;

      const isPaused = pc.state === 'PAUSED' || pc.state === 'IDLE' || pc.state === 'ENDED' || pc.state === 'ERROR';
      try {
        navigator.mediaSession.playbackState = isPaused ? 'paused' : 'playing';
      } catch (_) {}

      const trackId = track.song_id || track.id || track.title;
      if (trackId !== lastTrackId) {
        lastTrackId = trackId;
        const artUrl = (typeof track.artworkUrl === 'string' && track.artworkUrl !== 'null' && track.artworkUrl.trim())
          ? track.artworkUrl.trim()
          : (typeof track.artwork === 'string' && track.artwork.trim() ? track.artwork.trim() : '');
        const ytId = (track.youtube_ids && track.youtube_ids[0]) || track.videoId || '';
        const artwork = artUrl
          ? [{ src: artUrl, sizes: '512x512', type: 'image/jpeg' }]
          : ytId
            ? [
                { src: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' },
                { src: `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`, sizes: '1280x720', type: 'image/jpeg' }
              ]
            : [{ src: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' }];

        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title || 'Audify AI Set',
            artist: track.artist || 'Audify Resident DJ',
            album: 'Audify Non-Stop AI Mix',
            artwork
          });
        } catch (_) {}
      }

      if (pc.activeProviderId === 'html-audio' && pc.htmlProvider?.audio) {
        const el = pc.htmlProvider.audio;
        if (Number.isFinite(el.duration) && el.duration > 0) {
          pc.syncMediaPosition?.(el.currentTime || 0, el.duration);
        }
      }
      if (!isPaused) requestWakeLock();
      return;
    }

    const engine = getEngine();
    if (!engine) return;

    const live = engine.liveDeck ? engine.liveDeck() : null;
    const cue = live?.cue || live?.track;
    if (!cue) {
      try {
        if (engine.finished || engine.paused) navigator.mediaSession.playbackState = 'paused';
      } catch (_) {}
      return;
    }

    const isPaused = Boolean(engine.paused || engine.finished);
    try {
      navigator.mediaSession.playbackState = isPaused ? 'paused' : 'playing';
    } catch (_) {}

    const trackId = cue.song_id || cue.id || cue.title;
    if (trackId !== lastTrackId) {
      lastTrackId = trackId;
      const title = cue.title || 'Audify AI Set';
      const artist = cue.artist || 'Audify Resident DJ';
      const ytId = (cue.youtube_ids && cue.youtube_ids[0]) || cue.videoId || '';
      const artwork = ytId
        ? [
            { src: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`, sizes: '480x360', type: 'image/jpeg' },
            { src: `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`, sizes: '1280x720', type: 'image/jpeg' }
          ]
        : [{ src: '/favicon.ico', sizes: '48x48', type: 'image/x-icon' }];

      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          album: 'Audify Non-Stop AI Mix',
          artwork
        });
      } catch (_) {}
    }

    if (typeof navigator.mediaSession.setPositionState === 'function') {
      try {
        const pos = typeof engine.getPosition === 'function'
          ? engine.getPosition()
          : (live ? { seconds: live.position || 0, duration: live.duration || cue.durationSec || 0 } : null);
        if (pos && Number.isFinite(pos.duration) && pos.duration > 0) {
          navigator.mediaSession.setPositionState({
            duration: pos.duration,
            playbackRate: 1,
            position: Math.max(0, Math.min(pos.seconds || 0, pos.duration))
          });
        }
      } catch (_) {}
    }

    if (!isPaused) requestWakeLock();
  }

  // 5. Visibility Change Guardian (Mobile Screen Off / App Switch)
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      recoverAudioContext();
      requestWakeLock();
    }

    if (isExternalAudioActive()) return;
    const engine = getEngine();
    if (!isEngineRunning(engine) || engine.paused || engine.finished || engine.crossfading) return;

    const live = engine.liveDeck ? engine.liveDeck() : null;
    const player = live?.player;

    if (!document.hidden && player) {
      try {
        if (!live?.awaitingUnmuteGesture) {
          player.unMute?.();
          player.setVolume?.(100);
        }
        player.playVideo?.();
        // On iOS/mobile, if OS suspended the YouTube iframe in background, notify user only if tap is genuinely needed
        if (isMobileUa()) {
          setTimeout(() => {
            try {
              if (document.hidden || isExternalAudioActive() || !isEngineRunning(engine) || engine.paused || engine.finished || engine.crossfading) return;
              const st = player.getPlayerState?.();
              if (st === 2 || st === -1 || st === 5) {
                engine.showMobileUnmuteBanner?.(true);
              }
            } catch (_) {}
          }, 450);
        }
      } catch (_) {}
    }
  });

  // Periodic metadata, lockscreen & playback watchdog (on PC, also guards backgrounded tabs)
  setInterval(() => {
    try {
      syncMediaSessionMetadata();
      if (isExternalAudioActive()) return;
      if (document.hidden && isMobileUa()) return;
      const engine = getEngine();
      if (isEngineRunning(engine) && !engine.paused && !engine.finished) {
        const live = engine.liveDeck ? engine.liveDeck() : null;
        if (live?.player && live.status === 'live' && !engine.crossfading && !engine.awaitingStart) {
          if (typeof live.player.getPlayerState === 'function') {
            try {
              if (live.player.getPlayerState() === 2) {
                if (!live.awaitingUnmuteGesture) {
                  live.player.unMute?.();
                  live.player.setVolume?.(100);
                }
                live.player.playVideo?.();
              }
            } catch (_) {}
          }
        }
      }
    } catch (_) {}
  }, 1000);

  // 6. PWA Service Worker Registration (never interrupts active playback)
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).then((reg) => {
      reg.addEventListener('updatefound', () => {
        const next = reg.installing;
        if (!next) return;
        next.addEventListener('statechange', () => {
          if (next.state === 'installed' && navigator.serviceWorker.controller) {
            const eng = getEngine();
            const isPlaying = Boolean(isEngineRunning(eng) && !eng.finished && !eng.paused);
            if (!isPlaying) {
              next.postMessage({ type: 'SKIP_WAITING' });
            }
          }
        });
      });
    }).catch(() => {});
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupMediaSession();
      registerServiceWorker();
    });
  } else {
    setupMediaSession();
    registerServiceWorker();
  }
})();
