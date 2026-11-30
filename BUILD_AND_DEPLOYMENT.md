# Audify AI DJ — Build & Deployment Guide

## 1. Web & PWA (Vercel)
```bash
npm run check
npm run build
npx vercel --prod --yes
```

## 2. Native iOS & Android (Capacitor 6)
Isolated inside `native/` so Vercel web builds remain unaffected.
```bash
cd native
npm install
npx cap add android   # requires Android Studio + SDK 34+
npx cap add ios       # requires macOS + Xcode 15+
npx cap sync
```
- Copy `native/ios/App/App/AudifyAudioPlugin.swift` and merge `native/ios/Info.plist.snippet.xml` into `Info.plist`.
- Copy `native/android/app/src/main/java/party/audify/dj/AudifyAudioPlugin.kt` and merge `native/android/AndroidManifest.snippet.xml` into `AndroidManifest.xml`.

## 3. Rollback
```bash
git checkout main
```
