# Audify AI DJ — Production Audit & Bug Registry

**Target URL:** `https://audify-ai-dj.vercel.app/`  
**Branch:** `audit-repair/mobile-playback-v1`

## 1. Architecture Summary
- **Frontend:** Pre-built Next.js/Turbopack static bundle (`public/naux/static/immutable/chunks/`) enhanced with modular vanilla JS engines (`public/js/engine/*`, `public/js/ui/*`).
- **Backend:** 12 Vercel Serverless Functions (`api/*.js`) on Node >=20, serving curated song pools (`api/_lib/curated-songs-db.js`), artists (`api/artists.js`), Google/guest auth (`api/me.js`), and likes/sets (`api/sets.js`).
- **Audio Providers:** Dual YouTube IFrame Player API decks (`#naux-deck-A`, `#naux-deck-B`) for catalog playback, plus newly added `HtmlAudioProvider` (`public/js/engine/playback-controller.js`) for authorized direct audio streams.

## 2. Actionable Bug Registry

| ID | Sev | Platform | Responsible File | Confirmed Root Cause | Fix Implemented | Status |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: |
| **AUD-01** | **P0** | Mobile | `public/styles/artist-explorer.css` | `.naux-players` was forced off-screen (`left: -9999px; top: -9999px; opacity: 0`), causing mobile Chrome/Safari to throttle/suspend video iframe decoding. | Restored in-viewport hidden layer (`left: 0; bottom: 0; opacity: 0.01; z-index: 0` behind `z-index: 2` stage). | **Fixed** |
| **AUD-02** | **P0** | Mobile | `public/styles/artist-explorer.css` | `main:has(.deck)` enforced `overflow: hidden; height: 100dvh`, clipping player controls on `320x568`, `390x844` (`847 > 844`), and `667x375` landscape. | Changed mobile/short-viewport rule to `min-height: 100dvh; height: auto; overflow-y: auto; touch-action: pan-y pinch-zoom`. | **Fixed** |
| **AUD-03** | **P0** | Mobile | `public/index.html` | Viewport meta included `maximum-scale=1.0, user-scalable=no`, blocking pinch-to-zoom accessibility. | Removed `maximum-scale=1.0, user-scalable=no`. | **Fixed** |
| **AUD-04** | **P0** | Mobile | `public/js/ui/eq-modal.js` | Document-level `touchend` listener registered with `{ passive: false, capture: true }` blocked compositor fast-scroll across the whole page. | Replaced with capture-phase `click` delegation (`touch-action: manipulation` handles 300ms delay). | **Fixed** |
| **AUD-05** | **P1** | All | `public/naux/static/immutable/chunks/3cq6guoi7hqi2.js` | `PlayerEngine.skip()` only checked `crossfading \|\| awaitingStart`, allowing duplicate skips & duplicate `/api/events` beacons while loading. | Added `this.endingSet \|\| "skip" === this.pendingHandoff` guard in `skip()`. | **Fixed** |
| **AUD-06** | **P1** | All | `public/naux/static/immutable/chunks/3cq6guoi7hqi2.js` | `PlayerEngine.finish()` did not clear `this.fadeTimer` or deck `_mobileGuard` timers. | Added `fadeTimer` & `clearTimer()` cleanup inside `finish()`. | **Fixed** |
| **AUD-07** | **P1** | All | `public/naux/static/immutable/chunks/3cq6guoi7hqi2.js` | `window.__startSetWithCues` inherited stale `B?.more` cursor, risking unrelated track injection into Liked/Artist sets. | Set `V.current = null` inside `__startSetWithCues`. | **Fixed** |
| **AUD-08** | **P1** | All | `public/naux/static/immutable/chunks/2yak1xb5ht175.js` | `/api/set` `fetch` calls lacked `AbortController` timeouts and retry logic, stalling indefinitely on hung requests. | Added 10s `AbortController` timeout + 2 exponential-backoff retries on 5xx/network/timeout errors. | **Fixed** |
| **AUD-09** | **P1** | Mobile | `public/js/ui/aurora-and-mix-engine.js`, `public/js/engine/background-audio.js` | 60fps `renderMiniSpectrum` allocated `createLinearGradient` every frame and ran when hidden/reduced-motion; 50ms volume guard fired 60x/3s. | Cached gradient, paused on `document.hidden` & `prefers-reduced-motion`, throttled mobile spectrum to 30fps, reduced guard to 250ms x 4. | **Fixed** |
| **AUD-10** | **P1** | All | `public/manifest.webmanifest`, `public/sw.js` | Missing PWA manifest and Service Worker. | Added `manifest.webmanifest` and versioned `sw.js` (shell-only, excludes `/api/*` & third-party streams). | **Fixed** |
| **AUD-11** | **P2** | Mobile | `public/js/engine/playback-controller.js` | No unified state machine or provider capability indicator distinguishing YouTube foreground-only from background-capable streams. | Added `PlaybackController` (`IDLE→LOADING→READY→PLAYING→PAUSED→BUFFERING→ENDED\|ERROR`) + capability indicator badge. | **Fixed** |
