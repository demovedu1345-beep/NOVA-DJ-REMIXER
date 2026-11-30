# Android Background Audio Implementation (`native/android/app/src/main/java/party/audify/dj/AudifyAudioPlugin.kt`)

## 1. Architecture
- Uses Android `Media3 ExoPlayer` (`androidx.media3.exoplayer.ExoPlayer`) with `C.USAGE_MEDIA` / `C.AUDIO_CONTENT_TYPE_MUSIC` audio attributes and automatic audio focus + `setHandleAudioBecomingNoisy(true)` for headphone disconnect.
- Enforces Audify DJ `entry_sec` and `exit_sec` segment boundaries natively via `MediaItem.ClippingConfiguration.Builder().setStartPositionMs(...).setEndPositionMs(...)`.
- Manifest snippet (`native/android/AndroidManifest.snippet.xml`) declares `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `WAKE_LOCK`, and `MediaSessionService`.

## 2. Build Status
- **Native Android APK/AAB:** **NOT TESTED** in this environment (Android SDK / Gradle not executed locally). See `BUILD_AND_DEPLOYMENT.md`.
