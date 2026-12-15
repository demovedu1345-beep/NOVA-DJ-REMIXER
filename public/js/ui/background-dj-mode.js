// ============================================================================
// Audify AI DJ — Original Curated vs Background-Compatible DJ Mode UI
// Preserves all 5,386 curated YouTube DJ sets while offering an explicit,
// authorized Background-Compatible DJ Mode (Audius Full-DSP + Native Bridge).
// ============================================================================

(function initBackgroundDjMode() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__audifyBgDjInit) return;
  window.__audifyBgDjInit = true;

  const state = {
    mode: 'curated', // 'curated' | 'background'
    panelOpen: false,
    loading: false,
    status: 'Ready — authorized background-capable Audius streams.',
    vibe: 'peak',
    query: '',
    tracks: [],
    currentIndex: 0,
    isPlaying: false,
  };

  let requestEpoch = 0;
  let playbackUnsub = null;

  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  function pauseLegacyYouTube() {
    try {
      const eng = window.__nauxEngine;
      if (eng && eng.started && !eng.finished && !eng.paused && typeof eng.pause === 'function') {
        eng.pause();
      }
      document.querySelectorAll('video, audio').forEach((el) => {
        if (el.id !== 'audify-html-audio' && !el.paused) {
          try { el.pause(); } catch {}
        }
      });
    } catch {}
  }

  function ensurePlaybackSubscription() {
    if (playbackUnsub || !window.__audifyPlayback?.subscribe) return;
    playbackUnsub = window.__audifyPlayback.subscribe((evt) => {
      if (!evt || state.mode !== 'background') return;
      let dirty = false;
      if (evt.type === 'trackChange' && typeof evt.index === 'number' && evt.index !== state.currentIndex) {
        state.currentIndex = evt.index;
        dirty = true;
      } else if (evt.type === 'state') {
        const playing = evt.state === 'PLAYING' || evt.state === 'LOADING' || evt.state === 'BUFFERING';
        if (playing !== state.isPlaying) {
          state.isPlaying = playing;
          dirty = true;
        }
      }
      if (dirty && state.panelOpen) renderPanel();
    });
  }

  async function fetchBackgroundSet(vibe = state.vibe) {
    const epoch = ++requestEpoch;
    state.loading = true;
    state.vibe = vibe;
    state.status = `Loading authorized ${vibe.toUpperCase()} background DJ set...`;
    renderPanel();
    try {
      const res = await fetch('/api/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ backgroundOnly: true, mode: 'background', vibe, count: 30 }),
      });
      const data = await res.json().catch(() => ({}));
      if (epoch !== requestEpoch) return;
      if (!res.ok || !Array.isArray(data?.cues)) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      const valid = data.cues.filter(
        (c) => c && typeof c.audioUrl === 'string' && c.audioUrl.length > 0 && c.capabilities?.background
      );
      if (!valid.length) {
        throw new Error('No authorized background streams returned.');
      }
      state.tracks = valid.map((c, idx) => ({
        song_id: c.song_id || `audius-bg-${idx}`,
        title: c.title || 'Untitled Track',
        artist: c.artist || 'Audius Artist',
        audioUrl: c.audioUrl,
        artworkUrl: c.artworkUrl || null,
        duration_sec: Math.max(30, Number(c.duration_sec) || 210),
        entry_sec: 0,
        exit_sec: Math.max(30, Number(c.duration_sec) || 210),
        play_full: true,
        provider: 'audius',
        capabilities: c.capabilities,
      }));
      state.currentIndex = 0;
      state.status = `${state.tracks.length} background-ready Audius tracks loaded (full-track playback).`;
    } catch (err) {
      if (epoch !== requestEpoch) return;
      state.tracks = [];
      state.status = `Unavailable: ${err?.message || 'Could not load background streams.'}`;
    } finally {
      if (epoch === requestEpoch) {
        state.loading = false;
        renderPanel();
      }
    }
  }

  async function searchAudiusBackground(query) {
    const q = String(query || '').trim();
    if (!q) return fetchBackgroundSet(state.vibe);
    const epoch = ++requestEpoch;
    state.loading = true;
    state.query = q;
    state.status = `Searching Audius Full-DSP for "${q}"...`;
    renderPanel();
    try {
      const url = `https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&app_name=AudifyAIDJ&limit=25`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      if (epoch !== requestEpoch) return;
      const rows = Array.isArray(json?.data) ? json.data : [];
      const valid = rows
        .filter((t) => t && t.id && t.is_streamable !== false && Number(t.duration) >= 30)
        .map((t) => ({
          song_id: `audius-${t.id}`,
          title: t.title || 'Untitled',
          artist: t.user?.name || t.user?.handle || 'Audius Artist',
          audioUrl: `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=AudifyAIDJ`,
          artworkUrl: t.artwork?.['480x480'] || t.artwork?.['150x150'] || null,
          duration_sec: Number(t.duration) || 210,
          entry_sec: 0,
          exit_sec: Number(t.duration) || 210,
          play_full: true,
          provider: 'audius',
          capabilities: { provider: 'audius', foreground: true, background: true, seeking: true, timestampCompatible: true },
        }));
      if (!valid.length) {
        state.status = `No streamable background tracks found for "${q}".`;
      } else {
        state.tracks = valid;
        state.currentIndex = 0;
        state.status = `Found ${valid.length} authorized background tracks for "${q}".`;
      }
    } catch (err) {
      if (epoch !== requestEpoch) return;
      state.status = `Search error: ${err?.message || 'Network failure'}`;
    } finally {
      if (epoch === requestEpoch) {
        state.loading = false;
        renderPanel();
      }
    }
  }

  async function playAt(index) {
    ensurePlaybackSubscription();
    const pc = window.__audifyPlayback;
    if (!state.tracks.length) {
      state.isPlaying = false;
      state.status = 'No background tracks loaded. Pick a vibe or search above.';
      renderPanel();
      return;
    }
    if (!pc || typeof pc.loadQueue !== 'function') {
      state.isPlaying = false;
      state.status = 'Playback engine is unavailable or still initializing. Please try again.';
      renderPanel();
      renderBar();
      return;
    }
    pauseLegacyYouTube();
    const idx = Math.max(0, Math.min(index, state.tracks.length - 1));
    state.currentIndex = idx;
    state.isPlaying = true;
    renderPanel();
    renderBar();
    try {
      const ok = await pc.loadQueue(state.tracks, idx, true);
      if (ok === false) {
        throw new Error('Could not start background stream.');
      }
      state.status = `Playing: ${state.tracks[idx].title} — ${state.tracks[idx].artist}`;
    } catch (err) {
      state.isPlaying = false;
      state.status = `Playback error: ${err?.message || 'Could not start stream.'}`;
    }
    renderPanel();
    renderBar();
  }

  function injectStyles() {
    if (document.getElementById('audify-bg-dj-style')) return;
    const style = document.createElement('style');
    style.id = 'audify-bg-dj-style';
    style.textContent = `
      #audify-dj-mode-bar {
        position: fixed;
        top: max(6px, env(safe-area-inset-top));
        left: 12px;
        z-index: 9000;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px;
        border-radius: 999px;
        background: rgba(10, 10, 14, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.16);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        font-family: system-ui, -apple-system, sans-serif;
      }
      .audify-mode-btn {
        border: 0;
        border-radius: 999px;
        min-height: 30px;
        padding: 5px 11px;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.02em;
        cursor: pointer;
        white-space: nowrap;
        color: rgba(255, 255, 255, 0.85);
        background: transparent;
        transition: transform 0.15s ease, background-color 0.15s ease, color 0.15s ease;
      }
      @media (max-width: 400px) {
        #audify-dj-mode-bar { left: 8px; padding: 2px; gap: 2px; }
        .audify-mode-btn { font-size: 10px; padding: 5px 8px; }
      }
      .audify-mode-btn:active { transform: scale(0.95); }
      .audify-mode-btn.active { background: #c8ff00; color: #050507; }
      #audify-bg-dj-panel {
        position: fixed;
        inset: 0;
        z-index: 10050;
        background: #050507;
        color: #fff;
        display: none;
        flex-direction: column;
        padding: max(16px, env(safe-area-inset-top)) 16px max(20px, env(safe-area-inset-bottom));
        font-family: system-ui, -apple-system, sans-serif;
      }
      #audify-bg-dj-panel.open { display: flex; }
      .audify-bg-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
      .audify-bg-search { display: flex; gap: 8px; margin-top: 12px; }
      .audify-bg-search input {
        flex: 1; background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.16);
        border-radius: 12px; padding: 10px 12px; color: #fff; font-size: 14px;
      }
      .audify-bg-vibes { display: flex; gap: 6px; overflow-x: auto; margin-top: 10px; padding-bottom: 4px; }
      .audify-bg-vibe {
        border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.06); color: #fff;
        border-radius: 999px; padding: 6px 12px; font-size: 12px; font-weight: 600; white-space: nowrap; cursor: pointer;
      }
      .audify-bg-vibe.active { background: #c8ff00; color: #050507; border-color: #c8ff00; }
      .audify-bg-list { flex: 1 1 0%; min-height: 0; overflow-y: auto; overflow-x: hidden; margin-top: 10px; display: flex; flex-direction: column; gap: 8px; }
      .audify-bg-row {
        display: flex; align-items: center; justify-content: space-between; gap: 10px;
        padding: 10px 12px; border-radius: 12px; background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.08); cursor: pointer; text-align: left; color: #fff; flex-shrink: 0;
      }
      .audify-bg-row.active { border-color: #c8ff00; background: rgba(200,255,0,0.12); }
      .audify-bg-controls {
        flex-shrink: 0; position: relative; z-index: 2; background: #050507;
        margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.12);
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      .audify-bg-ctrl-btn {
        border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08); color: #fff;
        border-radius: 12px; padding: 10px 14px; font-weight: 700; cursor: pointer;
      }
      .audify-bg-ctrl-btn.primary { background: #c8ff00; color: #050507; border-color: #c8ff00; }
    `;
    document.head.appendChild(style);
  }

  function renderBar() {
    let bar = document.getElementById('audify-dj-mode-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'audify-dj-mode-bar';
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', 'DJ Playback Mode');
      document.body.appendChild(bar);
    }
    bar.innerHTML = `
      <button type="button" class="audify-mode-btn ${state.mode === 'curated' ? 'active' : ''}" data-audify-mode="curated" aria-pressed="${state.mode === 'curated'}">Curated DJ</button>
      <button type="button" class="audify-mode-btn ${state.mode === 'background' ? 'active' : ''}" data-audify-mode="background" aria-pressed="${state.mode === 'background'}">Background DJ</button>
    `;
    bar.querySelectorAll('[data-audify-mode]').forEach((btn) => {
      btn.onclick = () => {
        const nextMode = btn.getAttribute('data-audify-mode');
        state.mode = nextMode;
        if (nextMode === 'background') {
          pauseLegacyYouTube();
          state.panelOpen = true;
          if (!state.tracks.length) fetchBackgroundSet(state.vibe);
          else renderPanel();
        } else {
          try {
            if (window.__audifyPlayback && typeof window.__audifyPlayback.pause === 'function') {
              window.__audifyPlayback.pause();
            }
          } catch {}
          state.isPlaying = false;
          state.panelOpen = false;
          renderPanel();
        }
        renderBar();
      };
    });
  }

  function renderPanel() {
    let panel = document.getElementById('audify-bg-dj-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'audify-bg-dj-panel';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Background-Compatible DJ Mode');
      document.body.appendChild(panel);
    }
    panel.classList.toggle('open', state.panelOpen);
    if (!state.panelOpen) return;

    const current = state.tracks[state.currentIndex];
    const vibes = ['warmup', 'peak', 'afterhours', 'electronic'];

    panel.innerHTML = `
      <div class="audify-bg-header">
        <div>
          <div style="font-size:16px;font-weight:800;color:#c8ff00">BACKGROUND-COMPATIBLE DJ MODE</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.65)">${esc(state.status)}</div>
        </div>
        <button type="button" id="audify-bg-close" class="audify-bg-ctrl-btn">✕ Close</button>
      </div>
      <div class="audify-bg-search">
        <input id="audify-bg-query" type="search" value="${esc(state.query)}" placeholder="Search authorized Audius Full-DSP tracks..." />
        <button type="button" id="audify-bg-search-btn" class="audify-bg-ctrl-btn primary">Search</button>
      </div>
      <div class="audify-bg-vibes">
        ${vibes.map((v) => `<button type="button" class="audify-bg-vibe ${state.vibe === v ? 'active' : ''}" data-bg-vibe="${v}">${v.toUpperCase()}</button>`).join('')}
      </div>
      <div class="audify-bg-list">
        ${state.loading ? '<div style="padding:20px;text-align:center;color:rgba(255,255,255,0.6)">Loading verified streams...</div>' : ''}
        ${!state.loading && !state.tracks.length ? '<div style="padding:20px;text-align:center;color:rgba(255,255,255,0.6)">No tracks loaded. Pick a vibe or search above.</div>' : ''}
        ${state.tracks.map((t, idx) => `
          <button type="button" class="audify-bg-row ${idx === state.currentIndex ? 'active' : ''}" data-bg-idx="${idx}">
            <div style="min-width:0;flex:1">
              <div style="font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.title)}</div>
              <div style="font-size:12px;color:rgba(255,255,255,0.65)">${esc(t.artist)} · ${fmtTime(t.duration_sec)}</div>
            </div>
            <span style="font-size:11px;font-weight:700;color:#c8ff00">BG READY</span>
          </button>
        `).join('')}
      </div>
      <div class="audify-bg-controls">
        <div style="min-width:0;flex:1">
          <div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(current ? current.title : 'Select a track')}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.6)">${esc(current ? current.artist : 'Audius Full-DSP')}</div>
        </div>
        <div style="display:flex;gap:6px">
          <button type="button" id="audify-bg-prev" class="audify-bg-ctrl-btn">⏮</button>
          <button type="button" id="audify-bg-toggle" class="audify-bg-ctrl-btn primary">${state.isPlaying ? '⏸' : '▶'}</button>
          <button type="button" id="audify-bg-next" class="audify-bg-ctrl-btn">⏭</button>
        </div>
      </div>
    `;

    document.getElementById('audify-bg-close').onclick = () => {
      state.panelOpen = false;
      renderPanel();
    };
    document.getElementById('audify-bg-search-btn').onclick = () => {
      const val = document.getElementById('audify-bg-query')?.value || '';
      searchAudiusBackground(val);
    };
    document.getElementById('audify-bg-query').onkeydown = (e) => {
      if (e.key === 'Enter') searchAudiusBackground(e.target.value);
    };
    panel.querySelectorAll('[data-bg-vibe]').forEach((b) => {
      b.onclick = () => fetchBackgroundSet(b.getAttribute('data-bg-vibe'));
    });
    panel.querySelectorAll('[data-bg-idx]').forEach((b) => {
      b.onclick = () => playAt(Number(b.getAttribute('data-bg-idx')));
    });
    document.getElementById('audify-bg-prev').onclick = () => playAt(Math.max(0, state.currentIndex - 1));
    document.getElementById('audify-bg-next').onclick = () => playAt((state.currentIndex + 1) % Math.max(1, state.tracks.length));
    document.getElementById('audify-bg-toggle').onclick = async () => {
      ensurePlaybackSubscription();
      const pc = window.__audifyPlayback;
      if (!pc) {
        state.isPlaying = false;
        state.status = 'Playback engine is unavailable or still initializing.';
        renderPanel();
        return;
      }
      if (state.isPlaying) {
        try { pc.pause(); } catch {}
        state.isPlaying = false;
        renderPanel();
      } else if (pc.queue?.length) {
        pauseLegacyYouTube();
        state.isPlaying = true;
        renderPanel();
        try {
          const ok = await pc.play();
          if (ok === false) throw new Error('Could not resume playback.');
        } catch (err) {
          state.isPlaying = false;
          state.status = `Playback error: ${err?.message || 'Unable to resume.'}`;
          renderPanel();
        }
      } else if (state.tracks.length) {
        playAt(state.currentIndex);
      } else {
        state.status = 'No background tracks loaded. Pick a vibe or search above.';
        renderPanel();
      }
    };
  }

  function syncDockState() {
    ensurePlaybackSubscription();
    const path = (window.location?.pathname || '').toLowerCase();
    const onSongsPage = path === '/songs' || path.startsWith('/songs/');
    const isSplash = !onSongsPage && !document.querySelector('main button, .deck[data-slot="live"], main[data-paused], [data-open-cat], #btn-play-category-set');
    document.body.classList.toggle('audify-dock-active', !isSplash);
  }

  function boot() {
    injectStyles();
    renderBar();
    renderPanel();
    syncDockState();
    setInterval(syncDockState, 800);
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !state.panelOpen) return;
      const panel = document.getElementById('audify-bg-dj-panel');
      const myZ = panel ? (parseInt(getComputedStyle(panel).zIndex, 10) || 10050) : 10050;
      const occluding = [
        document.querySelector('.audify-google-backdrop'),
        document.querySelector('.audify-liked-backdrop'),
        document.querySelector('#audify-eq-overlay.open'),
        document.querySelector('#audify-artist-explorer:not(.hidden)'),
      ].filter(Boolean).some((el) => (parseInt(getComputedStyle(el).zIndex, 10) || 0) >= myZ);
      if (occluding) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      state.panelOpen = false;
      renderPanel();
    });
    ensurePlaybackSubscription();
    window.__audifyBgDj = { state, fetchBackgroundSet, searchAudiusBackground, playAt };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
