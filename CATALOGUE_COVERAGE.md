# Audify AI DJ — Catalogue Capability Coverage Report

Generated from `scripts/audit-catalogue-capabilities.mjs` across all curated records in `api/_lib/curated-songs-db.js` and `api/_lib/capability-resolver.js`.

| Category | Count | Notes |
| :--- | :---: | :--- |
| **Total Curated Songs** | **5,386** | 0 duplicate `song_id`s |
| **Confirmed Background-Capable (Curated)** | **0** | All 5,386 curated songs reference YouTube Video IDs (`youtube-iframe`) |
| **Foreground-Only Recordings (YouTube)** | **5,386** | Compliant YouTube IFrame Player API playback |
| **Timestamp-Compatible Recordings** | **5,386** | All 5,386 have `0 <= entrySec < exitSec <= durationSec` |
| **Unavailable Recordings** | **0** | Verified non-empty `youtube_ids` |
| **Authorized Background-Ready Mode (`backgroundOnly: true`)** | **25+ / request** | Fetched on demand via `discoveryprovider.audius.co` (`HtmlAudioProvider` / native), `play_full: true` (no YouTube timestamp reuse) |

## Matching & Compliance Policy
- `api/_lib/capability-resolver.js` enforces strict identity matching (`isStrictRecordingMatch`: normalized title, primary artist, ±10s duration, remix/cover/live rejection) and **never** silently substitutes an unrelated Audius recording for a curated song.
