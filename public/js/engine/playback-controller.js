// ============================================================================
// Audify Authoritative PlaybackController & Extensible Audio Provider Layer
// State Machine: IDLE -> LOADING -> READY -> PLAYING -> PAUSED -> BUFFERING -> ENDED | ERROR
// ============================================================================

(function initAudifyPlaybackController() {
  if (typeof window === 'undefined') return;
  if (window.__audifyPlayback) return;

  const STATES = Object.freeze({
    IDLE: 'IDLE',
    LOADING: 'LOADING',
    READY: 'READY',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    BUFFERING: 'BUFFERING',
    ENDED: 'ENDED',
    ERROR: 'ERROR',
  });

  const VALID_TRANSITIONS = {
    IDLE: ['LOADING', 'PAUSED', 'BUFFERING', 'ENDED', 'ERROR'],
    LOADING: ['READY', 'PLAYING', 'PAUSED', 'BUFFERING', 'ERROR', 'IDLE'],
    READY: ['PLAYING', 'PAUSED', 'LOADING', 'ERROR', 'IDLE'],
    PLAYING: ['PAUSED', 'BUFFERING', 'ENDED', 'LOADING', 'ERROR', 'IDLE'],
    PAUSED: ['PLAYING', 'LOADING', 'ENDED', 'ERROR', 'IDLE'],
    BUFFERING: ['PLAYING', 'PAUSED', 'ENDED', 'ERROR', 'LOADING', 'IDLE'],
    ENDED: ['LOADING', 'PLAYING', 'IDLE'],
    ERROR: ['LOADING', 'IDLE', 'PLAYING'],
  };

  function isMobileDevice() {
    if (typeof navigator === 'undefined') return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  }

  function isNativeCapacitor() {
    return Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
  }

  // Authorized HTML5 Audio Provider (supports direct MP3/AAC/OGG/native HLS streams + background playback)
  class HtmlAudioProvider {
    constructor(onEvent) {
      this.id = 'html-audio';
      this.onEvent = onEvent;
      this.audio = null;
      this.currentTrack = null;
      this.retryCount = 0;
      this.maxRetries = 3;
      this.retryTimer = null;
      this.opToken = 0;
      this.userPaused = false;
      this._seekDone = true;
      this._exitTriggered = false;
    }

    getCapabilities() {
      return {
        provider: 'html-audio',
        foregroundPlayback: true,
        backgroundPlayback: true,
        seeking: true,
        queueAdvancement: true,
        offlinePlayback: false,
        nativePlayback: isNativeCapacitor(),
      };
    }

    _parseExitSec(track) {
      if (!track) return null;
      const playFull = Boolean(track.play_full ?? track.playFull);
      if (playFull) return null;
      const raw = track.exit_sec !== undefined ? track.exit_sec : track.exitSec;
      if (raw === null || raw === undefined || raw === '') return null;
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? n : null;
    }

    _parseEntrySec(track) {
      if (!track) return 0;
      const playFull = Boolean(track.play_full ?? track.playFull);
      if (playFull) return 0;
      const raw = track.entry_sec !== undefined ? track.entry_sec : track.entrySec;
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? n : 0;
    }

    _startElementPlay(el, token) {
      if (!el || token !== this.opToken || this.userPaused || !this.currentTrack) return Promise.resolve();
      return el.play().catch((err) => {
        if (token !== this.opToken || this.userPaused || !this.currentTrack) return;
        if (err?.name === 'AbortError') return;
        if (err?.name === 'NotAllowedError') {
          this.onEvent('state', STATES.PAUSED);
          return;
        }
        if (err?.name === 'NotSupportedError') {
          this.onEvent('error', {
            code: 4,
            name: 'NotSupportedError',
            message: err.message || 'Authorized audio format not supported.',
          });
          return;
        }
        this.onEvent('error', {
          code: el.error?.code || 0,
          name: err?.name || 'PlayError',
          message: err?.message || 'Authorized audio playback failed.',
        });
      });
    }

    _seekWhenReadyAndPlay(el, targetSec, token, autoplay) {
      let settled = false;
      const run = () => {
        if (settled) return;
        settled = true;
        el.removeEventListener('loadedmetadata', run);
        el.removeEventListener('canplay', run);
        el.removeEventListener('error', onErr);
        if (token !== this.opToken || !this.currentTrack) return;
        if (targetSec > 0) {
          try {
            const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : Infinity;
            if (targetSec < dur) el.currentTime = targetSec;
          } catch (_) {}
        }
        this._seekDone = true;
        if (autoplay && !this.userPaused) {
          this._startElementPlay(el, token);
        }
      };
      const onErr = () => {
        if (settled) return;
        settled = true;
        el.removeEventListener('loadedmetadata', run);
        el.removeEventListener('canplay', run);
        el.removeEventListener('error', onErr);
      };
      if (el.readyState >= 1) {
        run();
      } else {
        el.addEventListener('loadedmetadata', run, { once: true });
        el.addEventListener('canplay', run, { once: true });
        el.addEventListener('error', onErr, { once: true });
      }
    }

    ensureElement() {
      if (this.audio) return this.audio;
      const el = document.createElement('audio');
      el.id = 'audify-authorized-audio';
      el.preload = 'metadata';
      // Do not force crossOrigin='anonymous' when no Web Audio node is attached (prevents CORS failures on signed URLs)
      el.setAttribute('playsinline', '');
      el.style.display = 'none';

      el.addEventListener('loadstart', () => {
        if (!this.currentTrack) return;
        this.onEvent('state', STATES.LOADING);
      });
      el.addEventListener('canplay', () => {
        if (!this.currentTrack || this.userPaused) return;
        this.retryCount = 0;
        this.onEvent('state', el.paused ? STATES.READY : STATES.PLAYING);
      });
      el.addEventListener('playing', () => {
        if (!this.currentTrack || this.userPaused) return;
        this.retryCount = 0;
        this.onEvent('state', STATES.PLAYING);
      });
      el.addEventListener('pause', () => {
        if (!this.currentTrack) return;
        if (!el.ended) this.onEvent('state', STATES.PAUSED);
      });
      el.addEventListener('waiting', () => {
        if (!this.currentTrack) return;
        this.onEvent('state', STATES.BUFFERING);
      });
      el.addEventListener('ended', () => {
        if (!this.currentTrack) return;
        this.onEvent('ended');
      });
      el.addEventListener('timeupdate', () => {
        if (!this.currentTrack) return;
        const cur = el.currentTime || 0;
        const dur = Number.isFinite(el.duration) ? el.duration : 0;
        this.onEvent('progress', { currentTime: cur, duration: dur });
        if (this._seekDone && !this._exitTriggered) {
          const exitSec = this._parseExitSec(this.currentTrack);
          if (exitSec !== null && cur >= exitSec) {
            this._exitTriggered = true;
            el.pause();
            this.onEvent('ended');
          }
        }
      });
      el.addEventListener('error', () => this.handleMediaError());

      if (document.body) document.body.appendChild(el);
      else document.addEventListener('DOMContentLoaded', () => document.body.appendChild(el), { once: true });

      this.audio = el;
      return el;
    }

    handleMediaError() {
      if (!this.currentTrack) return;
      const el = this.audio;
      const errCode = el?.error?.code || 0;
      // Network error (2) or decode/src transient: bounded exponential backoff
      if ((errCode === 2 || errCode === 4) && this.retryCount < this.maxRetries && this.currentTrack?.audioUrl) {
        this.retryCount += 1;
        const delayMs = Math.min(8000, 800 * Math.pow(2, this.retryCount - 1));
        clearTimeout(this.retryTimer);
        const token = this.opToken;
        this.retryTimer = setTimeout(() => {
          if (token !== this.opToken || !this.currentTrack || this.userPaused) return;
          const pos = (el.currentTime && el.currentTime > 0) ? el.currentTime : this._parseEntrySec(this.currentTrack);
          this._seekDone = pos <= 0;
          el.src = this.currentTrack.audioUrl;
          this._seekWhenReadyAndPlay(el, pos, token, true);
        }, delayMs);
        return;
      }
      this.onEvent('error', { code: errCode, message: 'Authorized audio stream unavailable.' });
    }

    load(track, autoplay = true) {
      const token = ++this.opToken;
      clearTimeout(this.retryTimer);
      this.retryCount = 0;
      this.userPaused = false;
      this._exitTriggered = false;
      this.currentTrack = track;
      const el = this.ensureElement();
      el.pause();
      el.src = track.audioUrl;

      const entrySec = this._parseEntrySec(track);
      this._seekDone = entrySec <= 0;

      if (entrySec > 0) {
        this._seekWhenReadyAndPlay(el, entrySec, token, autoplay);
      } else if (autoplay) {
        this._startElementPlay(el, token);
      }
    }

    play() {
      this.userPaused = false;
      const token = ++this.opToken;
      const el = this.ensureElement();
      return this._startElementPlay(el, token);
    }

    pause() {
      this.userPaused = true;
      ++this.opToken;
      clearTimeout(this.retryTimer);
      this.audio?.pause();
    }

    seek(sec) {
      if (!this.audio) return;
      const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : Infinity;
      try {
        this.audio.currentTime = Math.max(0, Math.min(sec, dur));
      } catch (_) {}
    }

    setVolume(v01) {
      if (this.audio) this.audio.volume = Math.max(0, Math.min(1, v01));
    }

    stop() {
      ++this.opToken;
      this.userPaused = false;
      this._exitTriggered = false;
      clearTimeout(this.retryTimer);
      this.currentTrack = null;
      if (this.audio) {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
      }
    }
  }

  // Compliant YouTube IFrame Provider (delegates to __nauxEngine without hidden extraction)
  class YouTubeProvider {
    getCapabilities() {
      const mobileBrowser = isMobileDevice() && !isNativeCapacitor();
      return {
        provider: 'youtube-iframe',
        foregroundPlayback: true,
        backgroundPlayback: !mobileBrowser,
        backgroundNote: mobileBrowser
          ? 'Mobile browsers suspend YouTube video iframes when minimized or screen-locked.'
          : 'Foreground active',
        seeking: true,
        queueAdvancement: !mobileBrowser,
        offlinePlayback: false,
        nativePlayback: isNativeCapacitor(),
      };
    }

    engine() {
      return window.__nauxEngine || window.__novaOrchestrator || null;
    }

    play() {
      const eng = this.engine();
      try {
        if (eng?.resume) eng.resume();
        else if (eng?.togglePause && eng.paused) eng.togglePause();
      } catch (_) {}
    }

    pause() {
      const eng = this.engine();
      try {
        if (eng?.pause) eng.pause();
        else if (eng?.togglePause && !eng.paused) eng.togglePause();
      } catch (_) {}
    }

    seek(sec) {
      const eng = this.engine();
      try {
        if (eng?.seek) eng.seek(sec);
        else if (eng?.seekLive) eng.seekLive(sec);
      } catch (_) {}
    }

    skip() {
      const eng = this.engine();
      try { if (eng?.skip) eng.skip(); } catch (_) {}
    }

    setVolume(v01) {
      const deck = this.engine()?.liveDeck?.();
      try { deck?.player?.setVolume?.(Math.round(Math.max(0, Math.min(1, v01)) * 100)); } catch (_) {}
    }
  }

  class PlaybackController {
    constructor() {
      this.state = STATES.IDLE;
      this.listeners = new Set();
      this.queue = [];
      this.queueIndex = 0;
      this.repeat = 'off'; // 'off' | 'one' | 'all'
      this.shuffle = false;
      this.volume = 1.0;
      this.activeProviderId = 'youtube-iframe';
      this.consecutiveErrors = 0;
      this.errorRetryTimer = null;
      this._queueOpId = 0;
      this.ytProvider = new YouTubeProvider();
      this.htmlProvider = new HtmlAudioProvider((evt, payload) => this.handleHtmlEvent(evt, payload));
      this._pendingOp = Promise.resolve();
    }

    clearErrorRetry() {
      if (this.errorRetryTimer) {
        clearTimeout(this.errorRetryTimer);
        this.errorRetryTimer = null;
      }
    }

    setState(next) {
      if (!STATES[next] || this.state === next) return;
      const allowed = VALID_TRANSITIONS[this.state] || [];
      if (!allowed.includes(next)) return;
      this.state = next;
      this.emit({ type: 'state', state: next, capabilities: this.getCapabilities() });
    }

    handleHtmlEvent(evt, payload) {
      if (this.activeProviderId !== 'html-audio') return;
      if (evt === 'state') {
        if (payload === STATES.PLAYING) this.consecutiveErrors = 0;
        this.setState(payload);
      } else if (evt === 'ended') {
        this.consecutiveErrors = 0;
        this.setState(STATES.ENDED);
        this.next();
      } else if (evt === 'progress') {
        this.syncMediaPosition(payload.currentTime, payload.duration);
        this.emit({ type: 'progress', ...payload });
      } else if (evt === 'error') {
        this.consecutiveErrors += 1;
        this.setState(STATES.ERROR);
        this.emit({ type: 'error', ...payload });
        // Recover by advancing if more tracks exist and error streak is bounded
        this.clearErrorRetry();
        if (this.consecutiveErrors < 5 && (this.queueIndex + 1 < this.queue.length || this.repeat === 'all')) {
          this.errorRetryTimer = setTimeout(() => {
            this.errorRetryTimer = null;
            this.next();
          }, 1000);
        }
      }
    }

    syncMediaPosition(pos, dur) {
      if (!('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
      if (!Number.isFinite(dur) || dur <= 0) return;
      try {
        navigator.mediaSession.setPositionState({
          duration: dur,
          playbackRate: 1,
          position: Math.max(0, Math.min(pos || 0, dur)),
        });
      } catch (_) {}
    }

    getCapabilities() {
      if (this.activeProviderId === 'native-audio') {
        return {
          provider: 'native-audio',
          foregroundPlayback: true,
          backgroundPlayback: true,
          backgroundNote: 'Native Capacitor background audio active.',
          seeking: true,
          queueAdvancement: true,
          offlinePlayback: false,
          nativePlayback: true,
        };
      }
      if (this.activeProviderId === 'html-audio') return this.htmlProvider.getCapabilities();
      return this.ytProvider.getCapabilities();
    }

    detectProviderForTrack(track) {
      if (track && typeof track.audioUrl === 'string' && /^(https?:\/\/|\/|\.\/)/i.test(track.audioUrl)) {
        if (window.__audifyNativeBridge?.isAvailable?.()) return 'native-audio';
        return 'html-audio';
      }
      return 'youtube-iframe';
    }

    async loadQueue(tracks = [], startIndex = 0) {
      this.clearErrorRetry();
      const opId = ++this._queueOpId;
      this._pendingOp = this._pendingOp.then(async () => {
        if (opId !== this._queueOpId) return;
        this.queue = Array.isArray(tracks) ? tracks.slice() : [];
        this.queueIndex = Math.max(0, Math.min(startIndex, Math.max(0, this.queue.length - 1)));
        const track = this.queue[this.queueIndex];
        if (!track) {
          this.htmlProvider.stop();
          this.setState(STATES.IDLE);
          return;
        }
        this.emit({ type: 'trackChange', index: this.queueIndex, track });
        const provider = this.detectProviderForTrack(track);
        if (provider === 'native-audio') {
          this.ytProvider.pause();
          this.htmlProvider.stop();
          this.activeProviderId = 'native-audio';
          this.setState(STATES.LOADING);
          await window.__audifyNativeBridge.sendQueue(this.queue, this.queueIndex, true);
        } else if (provider === 'html-audio') {
          this.ytProvider.pause();
          this.activeProviderId = 'html-audio';
          this.setState(STATES.LOADING);
          // Decouple _pendingOp from slow buffered el.play() so rapid track switches never queue behind network buffering
          this.htmlProvider.load(track, true);
        } else {
          this.htmlProvider.stop();
          this.activeProviderId = 'youtube-iframe';
          if (typeof window.__startSetWithCues === 'function') {
            window.__startSetWithCues(this.queue.slice(this.queueIndex));
          }
        }
      }).catch(() => {});
      return this._pendingOp;
    }

    play() {
      this.clearErrorRetry();
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.play();
      if (this.activeProviderId === 'html-audio') return this.htmlProvider.play();
      return this.ytProvider.play();
    }

    pause() {
      this.clearErrorRetry();
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.pause();
      if (this.activeProviderId === 'html-audio') return this.htmlProvider.pause();
      return this.ytProvider.pause();
    }

    resume() {
      return this.play();
    }

    seek(sec) {
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.seek(sec);
      if (this.activeProviderId === 'html-audio') return this.htmlProvider.seek(sec);
      return this.ytProvider.seek(sec);
    }

    _pickNextIndex() {
      if (!this.queue.length) return -1;
      if (this.repeat === 'one') return this.queueIndex;
      if (this.shuffle && this.queue.length > 1) {
        let rand = Math.floor(Math.random() * (this.queue.length - 1));
        if (rand >= this.queueIndex) rand += 1;
        return rand;
      }
      if (this.queueIndex + 1 < this.queue.length) return this.queueIndex + 1;
      if (this.repeat === 'all') return 0;
      return -1;
    }

    next() {
      this.clearErrorRetry();
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.next();
      if (this.activeProviderId === 'html-audio') {
        const nextIdx = this._pickNextIndex();
        if (nextIdx < 0) {
          this.setState(STATES.ENDED);
          return;
        }
        return this.loadQueue(this.queue, nextIdx);
      }
      if (this.repeat === 'one') {
        const curTrack = this.queue[this.queueIndex] || this.ytProvider.engine()?.liveDeck?.()?.cue;
        const startAt = Number(curTrack?.entry_sec ?? curTrack?.entrySec ?? 0) || 0;
        return this.seek(startAt);
      }
      if (this.shuffle && this.queue.length > 1) {
        const nextIdx = this._pickNextIndex();
        if (nextIdx >= 0) return this.loadQueue(this.queue, nextIdx);
      }
      return this.ytProvider.skip();
    }

    previous() {
      this.clearErrorRetry();
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.previous();
      if (this.activeProviderId === 'html-audio') {
        if ((this.htmlProvider.audio?.currentTime || 0) > 4) {
          return this.seek(0);
        }
        const prevIdx = this.queueIndex > 0
          ? this.queueIndex - 1
          : (this.repeat === 'all' && this.queue.length ? this.queue.length - 1 : 0);
        return this.loadQueue(this.queue, prevIdx);
      }
      const eng = this.ytProvider.engine();
      const pos = typeof eng?.getPosition === 'function'
        ? (eng.getPosition()?.seconds || 0)
        : (eng?.liveDeck?.()?.position || 0);
      if (pos > 4) {
        return this.seek(0);
      }
      if (this.queue.length > 0 && (this.queueIndex > 0 || this.repeat === 'all')) {
        const prevIdx = this.queueIndex > 0 ? this.queueIndex - 1 : this.queue.length - 1;
        return this.loadQueue(this.queue, prevIdx);
      }
      if (pos > 0) this.seek(0);
    }

    setVolume(v01) {
      this.volume = Math.max(0, Math.min(1, Number(v01) || 0));
      if (this.activeProviderId === 'native-audio') {
        window.__audifyNativeBridge?.setVolume?.(this.volume);
      }
      this.htmlProvider.setVolume(this.volume);
      this.ytProvider.setVolume(this.volume);
    }

    setRepeat(mode) {
      if (['off', 'one', 'all'].includes(mode)) this.repeat = mode;
    }

    setShuffle(enabled) {
      this.shuffle = Boolean(enabled);
    }

    subscribe(fn) {
      if (typeof fn === 'function') this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    emit(event) {
      for (const fn of this.listeners) {
        try { fn(event); } catch (_) {}
      }
    }

    // Sync state from PlayerEngine or NovaOrchestrator events without creating duplicate players
    syncFromLegacyEngine() {
      if (this.activeProviderId !== 'youtube-iframe') return;
      const eng = this.ytProvider.engine();
      if (!eng) return;

      if (typeof eng.getState === 'function') {
        const st = eng.getState();
        if (!st) return;
        if (st.finished) this.setState(STATES.ENDED);
        else if (st.paused) this.setState(STATES.PAUSED);
        else if (st.waiting) this.setState(STATES.BUFFERING);
        else if (st.decks?.[st.live]?.status === 'live') this.setState(STATES.PLAYING);
        else if (st.decks?.[st.live]?.status === 'loading') this.setState(STATES.LOADING);
      } else {
        const live = eng.liveDeck?.();
        if (eng.finished) this.setState(STATES.ENDED);
        else if (eng.paused) this.setState(STATES.PAUSED);
        else if (live?.status === 'live') this.setState(STATES.PLAYING);
        else if (live?.status === 'loading') this.setState(STATES.LOADING);
      }

      const pos = typeof eng.getPosition === 'function'
        ? eng.getPosition()
        : (() => {
            const live = eng.liveDeck?.();
            return live && live.status === 'live'
              ? { seconds: live.position || 0, duration: live.duration || live.track?.durationSec || 0 }
              : null;
          })();
      if (pos && Number.isFinite(pos.duration) && pos.duration > 0) {
        this.syncMediaPosition(pos.seconds, pos.duration);
      }
    }
  }

  const controller = new PlaybackController();
  window.__audifyPlayback = controller;

  // Lightweight state sync & capability badge indicator on mobile player screen
  function updateCapabilityNotice() {
    if (!isMobileDevice() || isNativeCapacitor()) return;
    const eng = window.__nauxEngine;
    const isPlayingScreen = Boolean(eng && (eng.started || eng.running) && !eng.finished && document.querySelector('.deck'));
    let badge = document.getElementById('audify-provider-cap-note');
    if (!isPlayingScreen) {
      if (badge) badge.style.display = 'none';
      return;
    }
    const caps = controller.getCapabilities();
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'audify-provider-cap-note';
      badge.className = 'audify-cap-pill';
      document.body.appendChild(badge);
    }
    if (caps.backgroundPlayback) {
      badge.textContent = 'BACKGROUND AUDIO READY';
      badge.title = caps.backgroundNote || 'Authorized background & lock-screen audio active.';
      badge.style.display = 'inline-flex';
    } else {
      badge.textContent = 'FOREGROUND ONLY (YOUTUBE)';
      badge.title = caps.backgroundNote || 'YouTube tracks play in foreground only on mobile browsers.';
      badge.style.display = 'inline-flex';
    }
  }

  setInterval(() => {
    controller.syncFromLegacyEngine();
    if (!document.hidden) updateCapabilityNotice();
  }, 1000);
})();
