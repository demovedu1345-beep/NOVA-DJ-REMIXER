# Audify AI DJ — Build & Deployment Guide

## 1. Web & PWA (Vercel)
```bash
npm run check
npm run build
npx vercel --prod --yes
```

## 2. Android Native Build (Windows / macOS / Linux)
Requires JDK 17+, Android SDK 34 (`platforms;android-34`, `build-tools;34.0.0`, `platform-tools`), and Gradle 8.2.1.
```bash
cd native
npm install
npx cap sync android
cd android
.\gradlew.bat assembleDebug --no-daemon
```
- **Generated Debug APK:** `native/android/app/build/outputs/apk/debug/app-debug.apk` (`15,381,464` bytes / `14.67 MB`)
- **Install on Physical Device:** `adb install -r native/android/app/build/outputs/apk/debug/app-debug.apk`

## 3. iOS Native Build (macOS + Xcode 15+ Required)
Capacitor project (`native/ios/App/App.xcworkspace`), `AudifyAudioPlugin.swift`, `App.xcodeproj/project.pbxproj`, and `Info.plist` (`UIBackgroundModes -> audio`) are pre-configured. A reusable `macos-15` GitHub Actions workflow template is included at `docs/ci/ios-build.yml` (copy to `.github/workflows/ios-build.yml` via a token with `workflow` scope or GitHub UI).
```bash
cd native
npm install
npx cap sync ios
cd ios/App
pod install
open App.xcworkspace
```
In Xcode: select your Apple Developer Team under **Signing & Capabilities**, verify **Background Modes -> Audio, AirPlay, and Picture in Picture** is enabled, and run on a physical iPhone.

## 4. Rollback
```bash
git checkout 0c89b97
```
