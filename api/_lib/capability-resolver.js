// ============================================================================
// Audify Provider Capability Resolver & Strict Recording-Identity Matcher
// Distinguishes YouTube foreground-only cues from authorized direct-audio tracks
// ============================================================================

const REMIX_OR_COVER_RE = /\b(remix|cover|reverb|slowed|lofi|lo-fi|karaoke|instrumental|tribute|live|unplugged|mashup|nightcore|8d)\b/i;

const audiusSearchCache = new Map(); // key -> { ts, data }
const CACHE_TTL_MS = 60 * 60 * 1000;

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\([^)]*\)|\[[^\]]*\]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isVariantMismatch(expectedTitle, candidateTitle) {
  const expIsVar = REMIX_OR_COVER_RE.test(String(expectedTitle || ''));
  const candIsVar = REMIX_OR_COVER_RE.test(String(candidateTitle || ''));
  return expIsVar !== candIsVar;
}

export function isStrictRecordingMatch(track, candidate) {
  if (!track || !candidate) return { match: false, reason: 'missing_input' };
  const expTitle = normalizeText(track.title);
  const candTitle = normalizeText(candidate.title);
  if (!expTitle || !candTitle) return { match: false, reason: 'empty_title' };

  if (isVariantMismatch(track.title, candidate.title)) {
    return { match: false, reason: 'remix_or_cover_mismatch' };
  }

  const titleMatch = expTitle === candTitle || (expTitle.length >= 5 && candTitle.includes(expTitle) && candTitle.length <= expTitle.length + 10);
  if (!titleMatch) return { match: false, reason: 'title_mismatch' };

  const expArtist = normalizeText(String(track.artist || '').split(/[,&·ft]/i)[0]);
  const candArtist = normalizeText(candidate.user?.name || candidate.artist || '');
  if (!expArtist || !candArtist || (!candArtist.includes(expArtist) && !expArtist.includes(candArtist))) {
    return { match: false, reason: 'artist_mismatch' };
  }

  const expDur = Number(track.durationSec || track.duration_sec || 0);
  const candDur = Number(candidate.duration || 0);
  if (expDur > 0 && candDur > 0 && Math.abs(expDur - candDur) > 10) {
    return { match: false, reason: 'duration_mismatch' };
  }

  return { match: true, timestampCompatible: expDur > 0 && candDur > 0 && Math.abs(expDur - candDur) <= 3 };
}

export function resolveTrackCapabilities(track) {
  const hasDirectAudio = Boolean(track && typeof track.audioUrl === 'string' && /^(https?:\/\/|\/|\.\/)/i.test(track.audioUrl));
  const hasYouTube = Boolean(track && ((Array.isArray(track.youtube_ids) && track.youtube_ids.length > 0) || track.videoId));

  if (hasDirectAudio) {
    return {
      provider: track.provider || 'audius',
      foreground: true,
      background: true,
      seeking: true,
      timestampCompatible: true,
    };
  }
  return {
    provider: hasYouTube ? 'youtube-iframe' : 'unavailable',
    foreground: hasYouTube,
    background: false,
    seeking: hasYouTube,
    timestampCompatible: hasYouTube,
  };
}

export async function fetchAuthorizedBackgroundSet({ limit = 25, genre = '', vibe = '' } = {}) {
  const cleanGenre = String(genre || '').trim();
  const cleanVibe = String(vibe || '').trim();
  const cacheKey = `bg:${cleanGenre}:${cleanVibe}:${limit}`;
  const cached = audiusSearchCache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  const candidateUrls = [];
  if (cleanGenre) {
    candidateUrls.push(`https://discoveryprovider.audius.co/v1/tracks/trending?genre=${encodeURIComponent(cleanGenre)}&app_name=AudifyDJ&limit=${limit}`);
    candidateUrls.push(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(cleanGenre)}&app_name=AudifyDJ&limit=${limit}`);
  } else if (cleanVibe) {
    candidateUrls.push(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(cleanVibe)}&app_name=AudifyDJ&limit=${limit}`);
    candidateUrls.push(`https://discoveryprovider.audius.co/v1/tracks/trending?app_name=AudifyDJ&limit=${limit}`);
  } else {
    candidateUrls.push(`https://discoveryprovider.audius.co/v1/tracks/trending?app_name=AudifyDJ&limit=${limit}`);
  }

  let tracks = [];
  for (const url of candidateUrls) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 6000);
    try {
      const res = await fetch(url, { signal: ac.signal });
      clearTimeout(timer);
      if (!res.ok) continue;
      const json = await res.json();
      tracks = (json?.data || [])
        .filter((t) => t?.id && t?.is_streamable !== false && Number(t.duration) > 30)
        .map((t, idx) => ({
          song_id: `audius-${t.id}`,
          title: String(t.title || 'Audius Track').slice(0, 120),
          artist: String(t.user?.name || 'Audius Artist').slice(0, 100),
          audioUrl: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=AudifyDJ`,
          artworkUrl: t.artwork?.['480x480'] || t.artwork?.['150x150'] || null,
          youtube_ids: [],
          duration_sec: Number(t.duration) || 180,
          entry_sec: 0,
          exit_sec: Number(t.duration) || 180,
          play_full: true,
          language: 'audius',
          subtype: cleanGenre || cleanVibe || 'background-ready',
          energy: 8,
          style: 'background-ready',
          capabilities: {
            provider: 'audius',
            foreground: true,
            background: true,
            seeking: true,
            timestampCompatible: true,
          },
          heat: Array.from({ length: 100 }, (_, i) => +(0.5 + 0.4 * Math.sin((i + idx) / 10)).toFixed(3)),
        }));
      if (tracks.length > 0) break;
    } catch {
      clearTimeout(timer);
    }
  }
  audiusSearchCache.set(cacheKey, { ts: Date.now(), data: tracks });
  return tracks;
}
