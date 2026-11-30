# Audify AI DJ — Mobile Forensic Audit

**Branch:** `mobile-extreme/native-perf-v2`  
**Target:** `https://audify-ai-dj.vercel.app/`

| ID | Sev | Area | Root Cause | Fix | Status |
| :--- | :---: | :--- | :--- | :--- | :---: |
| **MOB-01** | **P0** | Continuous `SKIP` | `SKIP` button disabled whenever `W.status !== "live"` (`!J`), locking users out during loading/buffering; mobile `skip()` also fired simultaneous dual-video loads. | Enabled `SKIP` whenever `W?.cue \|\| J` exists; mobile `skip()` loads directly onto unlocked `liveDeck` and debounces Deck B preload by 2000ms. | **PASS** |
| **MOB-02** | **P0** | Mobile GPU/CPU Lag | `NowPlaying` polled React state every `100ms`; WebGL2 dual-shader ran 60fps at 360px; heavy `backdrop-filter: blur(28px)` ran on mobile overlays. | Reduced React tick to `250ms`; capped mobile WebGL2 at `220px` & 20fps (`50ms` gate); disabled mobile `backdrop-filter` in CSS. Long tasks dropped from `104` to `9` (`-91.3%`). | **PASS** |
| **MOB-03** | **P0** | Mobile Scrolling | `main:has(.deck)` used `overflow: hidden; height: 100dvh`, clipping controls on small/landscape phones; `eq-modal.js` had a non-passive document `touchend` listener. | Set `min-height: 100dvh; height: auto; overflow-y: auto; touch-action: pan-y pinch-zoom` on mobile; removed blocking `touchend` listener; enabled pinch-to-zoom. | **PASS** |
| **MOB-04** | **P0** | Off-Screen IFrame | `.naux-players` sat at `left: -9999px; opacity: 0`, triggering mobile browser throttling. | Restored `.naux-players` inside viewport (`left: 0; bottom: 0; opacity: 0.01; z-index: 0`). | **PASS** |
| **MOB-05** | **P1** | Large Lists (10k) | Rendering large lists directly created unbounded DOM nodes. | Added `public/js/ui/virtual-list.js` (0.5ms mount for 10,000 rows, 14–20 DOM nodes). | **PASS** |
