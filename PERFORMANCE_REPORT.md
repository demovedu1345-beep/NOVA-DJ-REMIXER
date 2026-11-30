# Audify AI DJ — Performance Report

## 1. Measured Mobile Web Vitals (`390x844`, Mobile Emulation, Chromium Headless)
- **LCP (Largest Contentful Paint):** `1556 ms` (Target: `<= 2500 ms` — **PASS**)
- **CLS (Cumulative Layout Shift):** `0.0033` (Target: `<= 0.1` — **PASS**)
- **Main-Thread Long Tasks (>50ms) during cold boot + splash transition:** `104` (driven primarily by initial Next.js hydration + YouTube IFrame API bootstrap + WebGL Aurora initialization).

## 2. Optimizations Implemented
1. **Removed Blocking Document-Level Touch Listener:** Eliminated `{ passive: false, capture: true }` `touchend` listener in `public/js/ui/eq-modal.js`, unblocking compositor-thread fast scrolling.
2. **Reduced Spectrum Canvas Allocations & Background CPU:**
   - Cached `CanvasGradient` outside the 60fps `renderMiniSpectrum()` loop in `public/js/ui/aurora-and-mix-engine.js`.
   - Paused `renderMiniSpectrum()` and background watchdogs when `document.hidden === true` or `prefers-reduced-motion: reduce` is active.
   - Throttled spectrum updates on coarse-pointer mobile devices to ~30fps (`32ms` frame gate).
3. **Reduced Volume Guard Polling:** Reduced `launchMobileVolumeGuard` from 60 intervals (`50ms` for `3000ms`) to 4 intervals (`250ms` for `1000ms`), skipping ticks when hidden.
4. **Network Timeout & Bounded Backoff:** Added 10s `AbortController` timeouts and max 2 retries with exponential backoff (`700ms`, `1400ms`) to `/api/set` fetches in `public/naux/static/immutable/chunks/2yak1xb5ht175.js`.
