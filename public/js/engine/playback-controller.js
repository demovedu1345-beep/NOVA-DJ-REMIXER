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
    IDLE: ['LOADING', 'ERROR'],
    LOADING: ['READY', 'PLAYING', 'BUFFERING', 'ERROR', 'IDLE'],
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

    ensureElement() {
      if (this.audio) return this.audio;
      const el = document.createElement('audio');
      el.id = 'audify-authorized-audio';
      el.preload = 'metadata';
      el.crossOrigin = 'anonymous';
      el.setAttribute('playsinline', '');
      el.style.display = 'none';

      el.addEventListener('loadstart', () => this.onEvent('state', STATES.LOADING));
      el.addEventListener('canplay', () => {
        this.retryCount = 0;
        this.onEvent('state', el.paused ? STATES.READY : STATES.PLAYING);
      });
      el.addEventListener('playing', () => {
        this.retryCount = 0;
        this.onEvent('state', STATES.PLAYING);
      });
      el.addEventListener('pause', () => {
        if (!el.ended) this.onEvent('state', STATES.PAUSED);
      });
      el.addEventListener('waiting', () => this.onEvent('state', STATES.BUFFERING));
      el.addEventListener('ended', () => this.onEvent('ended'));
      el.addEventListener('timeupdate', () => this.onEvent('progress', {
        currentTime: el.currentTime || 0,
        duration: Number.isFinite(el.duration) ? el.duration : 0,
      }));
      el.addEventListener('error', () => this.handleMediaError());

      if (document.body) document.body.appendChild(el);
      else document.addEventListener('DOMContentLoaded', () => document.body.appendChild(el), { once: true });

      this.audio = el;
      return el;
    }

    handleMediaError() {
      const el = this.audio;
      const errCode = el?.error?.code || 0;
      // Network error (2) or decode/src transient: bounded exponential backoff
      if ((errCode === 2 || errCode === 4) && this.retryCount < this.maxRetries && this.currentTrack?.audioUrl) {
        this.retryCount += 1;
        const delayMs = Math.min(8000, 800 * Math.pow(2, this.retryCount - 1));
        clearTimeout(this.retryTimer);
        const token = this.opToken;
        this.retryTimer = setTimeout(() => {
          if (token !== this.opToken || !this.currentTrack) return;
          const pos = el.currentTime || this.currentTrack.entry_sec || 0;
          el.src = this.currentTrack.audioUrl;
          el.currentTime = pos;
          el.play().catch(() => {});
        }, delayMs);
        return;
      }
      this.onEvent('error', { code: errCode, message: 'Authorized audio stream unavailable.' });
    }

    async load(track, autoplay = true) {
      const token = ++this.opToken;
      clearTimeout(this.retryTimer);
      this.retryCount = 0;
      this.currentTrack = track;
      const el = this.ensureElement();
      el.pause();
      el.src = track.audioUrl;
      if (Number.isFinite(track.entry_sec) && track.entry_sec > 0) {
        el.addEventListener('loadedmetadata', () => {
          if (token === this.opToken && track.entry_sec < (el.duration || Infinity)) {
            try { el.currentTime = track.entry_sec; } catch (_) {}
          }
        }, { once: true });
      }
      if (autoplay) {
        try {
          await el.play();
        } catch (err) {
          if (err?.name === 'NotAllowedError') {
            this.onEvent('state', STATES.PAUSED);
          }
        }
      }
    }

    play() {
      const el = this.ensureElement();
      return el.play().catch(() => {});
    }

    pause() {
      clearTimeout(this.retryTimer);
      this.audio?.pause();
    }

    seek(sec) {
      if (!this.audio) return;
      const dur = Number.isFinite(this.audio.duration) ? this.audio.duration : Infinity;
      this.audio.currentTime = Math.max(0, Math.min(sec, dur));
    }

    setVolume(v01) {
      if (this.audio) this.audio.volume = Math.max(0, Math.min(1, v01));
    }

    stop() {
      ++this.opToken;
      clearTimeout(this.retryTimer);
      if (this.audio) {
        this.audio.pause();
        this.audio.removeAttribute('src');
        this.audio.load();
      }
      this.currentTrack = null;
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
      return window.__nauxEngine || null;
    }

    play() {
      const eng = this.engine();
      if (eng?.resume) eng.resume();
    }

    pause() {
      const eng = this.engine();
      if (eng?.pause) eng.pause();
    }

    seek(sec) {
      const eng = this.engine();
      if (eng?.seek) eng.seek(sec);
    }

    skip() {
      const eng = this.engine();
      if (eng?.skip) eng.skip();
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
      this.ytProvider = new YouTubeProvider();
      this.htmlProvider = new HtmlAudioProvider((evt, payload) => this.handleHtmlEvent(evt, payload));
      this._pendingOp = Promise.resolve();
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
      if (evt === 'state') this.setState(payload);
      else if (evt === 'ended') {
        this.setState(STATES.ENDED);
        this.next();
      } else if (evt === 'progress') {
        this.syncMediaPosition(payload.currentTime, payload.duration);
        this.emit({ type: 'progress', ...payload });
      } else if (evt === 'error') {
        this.setState(STATES.ERROR);
        this.emit({ type: 'error', ...payload });
        // Recover by advancing if more tracks exist
        if (this.queueIndex + 1 < this.queue.length) {
          setTimeout(() => this.next(), 1000);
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
      this._pendingOp = this._pendingOp.then(async () => {
        this.queue = Array.isArray(tracks) ? tracks.slice() : [];
        this.queueIndex = Math.max(0, Math.min(startIndex, Math.max(0, this.queue.length - 1)));
        const track = this.queue[this.queueIndex];
        if (!track) {
          this.setState(STATES.IDLE);
          return;
        }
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
          await this.htmlProvider.load(track, true);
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
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.play();
      if (this.activeProviderId === 'html-audio') return this.htmlProvider.play();
      return this.ytProvider.play();
    }

    pause() {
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

    next() {
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.next();
      if (this.activeProviderId === 'html-audio') {
        if (!this.queue.length) return;
        if (this.repeat === 'one') return this.loadQueue(this.queue, this.queueIndex);
        let nextIdx = this.shuffle
          ? Math.floor(Math.random() * this.queue.length)
          : this.queueIndex + 1;
        if (nextIdx >= this.queue.length) {
          if (this.repeat === 'all') nextIdx = 0;
          else { this.setState(STATES.ENDED); return; }
        }
        return this.loadQueue(this.queue, nextIdx);
      }
      return this.ytProvider.skip();
    }

    previous() {
      if (this.activeProviderId === 'native-audio') return window.__audifyNativeBridge?.previous();
      if (this.activeProviderId === 'html-audio') {
        if ((this.htmlProvider.audio?.currentTime || 0) > 4) {
          return this.seek(0);
        }
        const prevIdx = Math.max(0, this.queueIndex - 1);
        return this.loadQueue(this.queue, prevIdx);
      }
      const eng = this.ytProvider.engine();
      const pos = eng?.getPosition?.()?.seconds || 0;
      if (pos > 0) this.seek(0);
    }

    setVolume(v01) {
      this.volume = Math.max(0, Math.min(1, Number(v01) || 0));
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

    // Sync state from PlayerEngine events without creating duplicate players
    syncFromLegacyEngine() {
      if (this.activeProviderId !== 'youtube-iframe') return;
      const eng = this.ytProvider.engine();
      if (!eng) return;
      const st = eng.getState?.();
      if (!st) return;
      if (st.finished) this.setState(STATES.ENDED);
      else if (st.paused) this.setState(STATES.PAUSED);
      else if (st.waiting) this.setState(STATES.BUFFERING);
      else if (st.decks?.[st.live]?.status === 'live') this.setState(STATES.PLAYING);
      else if (st.decks?.[st.live]?.status === 'loading') this.setState(STATES.LOADING);

      const pos = eng.getPosition?.();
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
    const isPlayingScreen = Boolean(eng && eng.started && !eng.finished && document.querySelector('.deck'));
    let badge = document.getElementById('audify-provider-cap-note');
    if (!isPlayingScreen) {
      if (badge) badge.style.display = 'none';
      return;
    }
    const caps = controller.getCapabilities();
    if (caps.backgroundPlayback) {
      if (badge) badge.style.display = 'none';
      return;
    }
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'audify-provider-cap-note';
      badge.className = 'audify-cap-pill';
      badge.textContent = 'YT FOREGROUND · BG AUDIO';
      badge.title = caps.backgroundNote || 'Mobile browsers pause YouTube iframes in background. Tap to try authorized Audius background streams.';
      badge.style.pointerEvents = 'auto';
      badge.style.cursor = 'pointer';
      badge.addEventListener('click', async () => {
        badge.textContent = 'LOADING BG STREAMS…';
        try {
          const res = await fetch('https://discoveryprovider.audius.co/v1/tracks/trending?app_name=AudifyDJ&limit=20');
          if (!res.ok) throw new Error('Audius unavailable');
          const json = await res.json();
          const tracks = (json?.data || []).filter((t) => t?.id && t?.is_streamable !== false).map((t) => ({
            song_id: `audius-${t.id}`,
            title: t.title || 'Audius Track',
            artist: t.user?.name || 'Audius Artist',
            audioUrl: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=AudifyDJ`,
            artworkUrl: t.artwork?.['480x480'] || t.artwork?.['150x150'] || null,
            entry_sec: 0,
            duration_sec: Number(t.duration) || 180,
            play_full: true,
          }));
          if (tracks.length) {
            await controller.loadQueue(tracks, 0);
            badge.textContent = 'BG AUDIO ACTIVE (AUDIUS)';
            return;
          }
        } catch (_) {}
        badge.textContent = 'YT FOREGROUND';
      });
      document.body.appendChild(badge);
    }
    badge.style.display = 'inline-flex';
  }

  setInterval(() => {
    if (document.hidden) return;
    controller.syncFromLegacyEngine();
    updateCapabilityNotice();
  }, 1000);
})();
