# Audify AI DJ — Deployment Guide (Web + Isolated Native Shell)

## 1. Web Deployment (Vercel)
1. Verify code & syntax:
   ```bash
   npm run check
   npm run build
   ```
2. Deploy to Vercel:
   ```bash
   npx vercel --prod --yes
   ```
3. Environment variables (configured in Vercel Dashboard):
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SESSION_SECRET` (optional; Guest mode works without them)
   - `DATABASE_URL` (optional Postgres persistence)
   - `YOUTUBE_API_KEY` (optional)

## 2. Native Android & iOS Shell (Isolated `native/` Directory)
The `native/` directory wraps `public/` using Capacitor 6 and `@mediagrid/capacitor-native-audio` (Android Media3 ExoPlayer + iOS AVFoundation) without affecting the Vercel web deployment.

### Prerequisites
- **Android:** Android Studio + Android SDK (API 34+), JDK 17+
- **iOS:** macOS + Xcode 15+, CocoaPods

### Build Steps
```bash
cd native
npm install
npx cap add android
npx cap add ios
npx cap sync
```
1. **Android:** Merge `native/android/AndroidManifest.snippet.xml` permissions (`FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `WAKE_LOCK`) and `MediaSessionService` into `native/android/app/src/main/AndroidManifest.xml`, then run `npx cap open android` to build the APK/AAB.
2. **iOS:** Merge `native/ios/Info.plist.snippet.xml` (`UIBackgroundModes` -> `audio`) into `native/ios/App/App/Info.plist`, then run `npx cap open ios` to archive/run on device.

## 3. Rollback Instructions
To revert all changes on this branch cleanly:
```bash
git checkout main
git branch -D audit-repair/mobile-playback-v1
```
