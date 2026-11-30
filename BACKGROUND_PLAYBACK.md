# Background Playback & Provider Capability Matrix

## 1. Provider Capability Matrix

| Capability | `YouTubeProvider` (Desktop Browser) | `YouTubeProvider` (Mobile Browser) | `HtmlAudioProvider` (Direct/HLS Authorized) | Native Capacitor (`Media3` / `AVPlayer`) |
| :--- | :---: | :---: | :---: | :---: |
| **Foreground Playback** | Supported | Supported | Supported | Supported |
| **Background / Screen-Off** | Usually supported (browser tab dependent) | **Not supported** (OS/browser suspends cross-origin YouTube video iframes per YouTube ToS) | **Supported** (with OS suspension caveats on aggressive battery savers) | **Supported** (Foreground `MediaSessionService` / `AVAudioSession`) |
| **Seeking & Segment Cues** | Supported | Supported | Supported (HTTP Range) | Supported |
| **Queue Advancement** | Supported | Foreground only | Foreground + active browser audio | **Supported (Native-owned queue)** |
| **Offline Playback** | **Prohibited** (YouTube ToS) | **Prohibited** (YouTube ToS) | Optional for licensed assets | Optional for licensed assets |
| **Media Session Controls** | Supported | Foreground / brief lockscreen | Supported | Full Lockscreen, Bluetooth, CarPlay/Android Auto |

## 2. Policy & Platform Boundaries
- **YouTube Developer Policies:** Audify strictly complies with YouTube Terms (`https://developers.google.com/youtube/terms/developer-policies`). It does **not** extract YouTube audio streams, use silent audio keep-alive loops, or hide players off-screen to bypass browser policies.
- **PWA vs Native:** Installing Audify as a PWA (`manifest.webmanifest` + `sw.js`) provides standalone launch and offline shell caching, **not** persistent OS background execution for YouTube iframes. For guaranteed 60-minute screen-off background playback of authorized audio streams, use the isolated Capacitor native shell in `native/`.
