import { CURATED_CATEGORIES_DB } from '../api/_lib/curated-songs-db.js';
import { resolveTrackCapabilities, fetchAuthorizedBackgroundSet } from '../api/_lib/capability-resolver.js';

let total = 0;
let foregroundOnly = 0;
let directBackground = 0;
let unavailable = 0;
let timestampCompatible = 0;

for (const cat of Object.values(CURATED_CATEGORIES_DB)) {
  for (const s of cat.songs || []) {
    total += 1;
    const caps = resolveTrackCapabilities(s);
    if (!caps.foreground) unavailable += 1;
    else if (caps.background) directBackground += 1;
    else foregroundOnly += 1;

    if (Number.isFinite(s.entrySec) && Number.isFinite(s.exitSec) && s.exitSec > s.entrySec && s.exitSec <= s.durationSec) {
      timestampCompatible += 1;
    }
  }
}

const audiusVerified = await fetchAuthorizedBackgroundSet({ limit: 25 });

console.log(JSON.stringify({
  curatedTotal: total,
  curatedForegroundOnlyYouTube: foregroundOnly,
  curatedDirectBackgroundAudio: directBackground,
  curatedUnavailable: unavailable,
  curatedTimestampCompatible: timestampCompatible,
  audiusAuthorizedStreamSample: audiusVerified.length,
}, null, 2));
