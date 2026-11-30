# Audify AI DJ — Playback & Provider Architecture

## 1. Layered Separation
- **`PlaybackController` (`public/js/engine/playback-controller.js`):** Single authoritative state machine (`IDLE → LOADING → READY → PLAYING → PAUSED → BUFFERING → ENDED | ERROR`) with serialized queue operations (`_pendingOp`).
- **Providers:**
  - `NativeCapacitorProvider` (`public/js/engine/native-bridge.js` -> `AudifyAudioPlugin.swift` / `AudifyAudioPlugin.kt`): Authoritative native background queue with segment timestamp enforcement (`entry_sec` / `exit_sec`) for authorized direct audio URLs (`audioUrl`).
  - `HtmlAudioProvider`: Single `<audio>` element with bounded exponential-backoff retry (3 attempts), HTTP range seeking, and MediaSession API integration.
  - `YouTubeProvider`: Compliant YouTube IFrame Player API playback (`foregroundPlayback: true`, `backgroundPlayback: false` on mobile browsers).

## 2. Provider Capability Matrix

| Capability | YouTube (Mobile Web) | HtmlAudioProvider (Direct/HLS) | Native iOS (`AVPlayer`) | Native Android (`Media3`) |
| :--- | :---: | :---: | :---: | :---: |
| Foreground Playback | PASS | PASS | PASS | PASS |
| Background / Screen-Off | NOT SUPPORTED (WebKit/YT ToS) | PARTIAL (OS battery limits) | PASS | PASS |
| Timestamp Segment (`entry_sec`/`exit_sec`) | PASS (Foreground) | PASS (Foreground) | PASS (`addBoundaryTimeObserver`) | PASS (`ClippingConfiguration`) |
| Lockscreen / Bluetooth Controls | Foreground only | PASS | PASS (`MPRemoteCommandCenter`) | PASS (`MediaSessionService`) |
