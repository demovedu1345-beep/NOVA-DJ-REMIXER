# iOS Background Audio Implementation (`native/ios/App/App/AudifyAudioPlugin.swift`)

## 1. Architecture
- Uses `AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, options: [.allowAirPlay, .allowBluetoothA2DP])` and `Info.plist` `UIBackgroundModes: ["audio"]`.
- Uses `AVPlayer` with `CMTime` seek to `entry_sec` and `addBoundaryTimeObserver` at `exit_sec` so Audify DJ segment transitions execute natively even when the WebView is suspended.
- Integrates `MPNowPlayingInfoCenter` and `MPRemoteCommandCenter` (play, pause, nextTrack, previousTrack, changePlaybackPosition) plus `interruptionNotification` and `routeChangeNotification` (pausing on headphone disconnect).

## 2. Browser vs Native Reality
- **Mobile Safari / Chrome on iOS / iOS PWA:** Apple WebKit suspends cross-origin YouTube `<iframe>` players when minimized or screen-locked. Audify does not bypass YouTube Terms or use silent audio hacks.
- **Native iOS Build Status:** **BLOCKED** for local compilation/signing in this Windows environment (requires macOS + Xcode + Apple Developer signing). Physical iPhone validation is **NOT TESTED**.
