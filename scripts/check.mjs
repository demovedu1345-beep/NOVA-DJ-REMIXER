import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dirs = ['api', 'scripts', 'public/js'];

function checkSyntax(filePath) {
  const res = spawnSync(process.execPath, ['--check', filePath], { encoding: 'utf8' });
  if (res.status !== 0) {
    console.error(`Syntax check failed for ${filePath}:\n${res.stderr}`);
    process.exit(1);
  }
  console.log(`OK: ${path.relative(root, filePath)}`);
}

for (const dir of dirs) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) continue;
  const walk = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (/\.(js|mjs)$/.test(entry.name)) {
        checkSyntax(p);
      }
    }
  };
  walk(full);
}

// Also syntax-check public/sw.js and native JS sources (excluding build/vendor/synced public)
const swPath = path.join(root, 'public', 'sw.js');
if (fs.existsSync(swPath)) {
  checkSyntax(swPath);
}

const nativeRoot = path.join(root, 'native');
if (fs.existsSync(nativeRoot)) {
  const walkNative = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) {
        if (['node_modules', '.gradle', 'build', 'public'].includes(entry.name)) continue;
        walkNative(p);
      } else if (/\.(js|mjs)$/.test(entry.name)) {
        checkSyntax(p);
      }
    }
  };
  walkNative(nativeRoot);
}

// Catalog parity & data integrity checks
{
  const apiCuratedPath = path.join(root, 'api/_lib/curated-songs-db.js');
  const pubCuratedPath = path.join(root, 'public/js/engine/curated-songs-db.js');
  assert.ok(fs.readFileSync(apiCuratedPath).equals(fs.readFileSync(pubCuratedPath)), 'curated-songs-db.js must be byte-identical between api/_lib and public/js/engine');

  const { CURATED_CATEGORIES_DB } = await import(pathToFileURL(apiCuratedPath).href);
  const { ARTISTS_DB } = await import(pathToFileURL(path.join(root, 'api/_lib/artists-db.js')).href);
  const { computeTrackHookOffsets, CATEGORY_ALIAS_MAP } = await import(pathToFileURL(path.join(root, 'public/js/engine/youtube-catalog-config.js')).href);

  assert.equal(CATEGORY_ALIAS_MAP.rock, 'english-rock');
  assert.equal(CATEGORY_ALIAS_MAP.rnb, 'english-rnb');
  assert.equal(CATEGORY_ALIAS_MAP.chill, 'english-chill');
  for (const dur of [5, 12, 20, 45, 210]) {
    const h = computeTrackHookOffsets({ videoId: 'BddP6PYo2gs', durationSec: dur });
    assert.ok(h.hookStartSec >= 0 && h.hookStartSec < h.hookEndSec && h.hookEndSec <= dur, `Hook bounds invalid for dur=${dur}`);
  }

  const BLACKLIST = new Set([
    '7PCkvCPvDXk', 'vX2cDW8LUWk', 'VAdGW7QDJUI', 'V7LwfY5U5WI',
    'CZt-rVn2BJs', 'Gr8G_ldltDE', 'GftlBD-Apu8', 'k_WdQe_6k4g'
  ]);
  const ytSource = fs.readFileSync(path.join(root, 'api/_lib/youtube.js'), 'utf8');
  for (const badId of BLACKLIST) {
    assert.ok(!ytSource.includes(badId), `Blacklisted videoId ${badId} found in api/_lib/youtube.js`);
  }

  for (const cat of Object.values(CURATED_CATEGORIES_DB)) {
    for (const s of cat.songs || []) {
      assert.ok(!BLACKLIST.has(s.videoId), `Blacklisted videoId ${s.videoId} in curated ${s.id}`);
      assert.ok(Array.isArray(s.youtube_ids) && s.youtube_ids.length > 0, `Missing youtube_ids on ${s.id}`);
      assert.ok(Array.isArray(s.heat) && s.heat.length === 100, `Heat must be 100 bins on ${s.id}`);
      assert.ok(Number.isFinite(s.hookStartSec) && Number.isFinite(s.hookEndSec) && s.hookStartSec >= 0 && s.hookStartSec < s.hookEndSec && s.hookEndSec <= s.durationSec, `Invalid hooks on ${s.id}`);
      assert.ok(s.durationSec >= 20 && s.durationSec <= 1800, `Outlier duration ${s.durationSec} on ${s.id}`);
    }
  }

  const seenArtistSongIds = new Set();
  for (const pool of Object.values(ARTISTS_DB)) {
    for (const art of Object.values(pool || {})) {
      for (const s of art.songs || []) {
        assert.ok(!seenArtistSongIds.has(s.id), `Duplicate artist song id ${s.id}`);
        seenArtistSongIds.add(s.id);
        assert.ok(!BLACKLIST.has(s.videoId), `Blacklisted videoId ${s.videoId} in artist ${art.id}`);
        assert.ok(Array.isArray(s.youtube_ids) && s.youtube_ids.length > 0, `Missing youtube_ids on artist song ${s.id}`);
        assert.ok(Array.isArray(s.heat) && s.heat.length === 100, `Heat must be 100 bins on artist song ${s.id}`);
        assert.ok(Number.isFinite(s.hookStartSec) && Number.isFinite(s.hookEndSec) && s.hookStartSec >= 0 && s.hookStartSec < s.hookEndSec && s.hookEndSec <= s.durationSec, `Invalid hooks on artist song ${s.id}`);
      }
    }
  }
  console.log('OK: Catalog integrity & parity verified.');
}

// HTML / Flight JSON validation
{
  const publicDir = path.join(root, 'public');
  const htmlFiles = [];
  const walkHtml = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, entry.name);
      if (entry.isDirectory()) walkHtml(p);
      else if (entry.name.endsWith('.html')) htmlFiles.push(p);
    }
  };
  if (fs.existsSync(publicDir)) walkHtml(publicDir);

  let jsonBlocks = 0;
  for (const f of htmlFiles) {
    const html = fs.readFileSync(f, 'utf8');
    const jsonScriptRe = /<script\b[^>]*(?:type=["']application\/json["']|id=["']__NEXT_DATA__["'])[^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    while ((m = jsonScriptRe.exec(html)) !== null) {
      const raw = m[1].trim();
      if (raw) {
        JSON.parse(raw);
        jsonBlocks++;
      }
    }
  }
  console.log(`OK: Validated ${htmlFiles.length} HTML files (${jsonBlocks} JSON script blocks).`);
}

// API route smoke tests
{
  const invoke = async (modPath, { method = 'GET', url = '/', headers = {}, body = undefined } = {}) => {
    const { default: handler } = await import(pathToFileURL(path.join(root, modPath)).href);
    const req = typeof body === 'string'
      ? Object.assign(Readable.from([Buffer.from(body)]), { method, url, headers })
      : Object.assign(Readable.from([]), { method, url, headers, ...(body !== undefined ? { body } : {}) });
    const resHeaders = {};
    let statusCode = 200;
    let rawOut = '';
    const res = {
      get statusCode() { return statusCode; },
      set statusCode(v) { statusCode = v; },
      setHeader(k, v) { resHeaders[String(k).toLowerCase()] = v; },
      getHeader(k) { return resHeaders[String(k).toLowerCase()]; },
      end(chunk) { if (chunk) rawOut += Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk); },
    };
    await handler(req, res);
    let json = null;
    try { json = JSON.parse(rawOut); } catch {}
    return { status: statusCode, headers: resHeaders, body: rawOut, json };
  };

  const healthRes = await invoke('api/health.js', { method: 'GET', headers: { origin: 'https://localhost' } });
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers['access-control-allow-origin'], 'https://localhost');
  assert.equal(healthRes.headers['access-control-allow-credentials'], 'true');
  assert.equal(healthRes.json?.database?.envKey, undefined);

  const health405 = await invoke('api/health.js', { method: 'POST' });
  assert.equal(health405.status, 405);

  const setGet = await invoke('api/set.js', { method: 'GET' });
  assert.equal(setGet.status, 200);
  assert.ok(setGet.json?.counts?.artists > 500, 'Dynamic artists count expected');

  const setMultiLang = await invoke('api/set.js', {
    method: 'POST',
    body: { answers: { languages: ['hindi', 'gujarati'] } },
  });
  assert.equal(setMultiLang.status, 200);
  assert.ok(setMultiLang.json?.cues?.some((c) => c.language === 'gujarati'), 'Companion language gujarati must be retained');

  const setBadJson = await invoke('api/set.js', { method: 'POST', body: '{bad-json' });
  assert.equal(setBadJson.status, 400);

  const artAll = await invoke('api/artists.js', { method: 'GET', url: '/api/artists?lang=all' });
  assert.equal(artAll.status, 200);
  assert.ok(artAll.json?.artists?.some((a) => a.lang === 'english') && artAll.json?.artists?.some((a) => a.lang === 'hindi'));
  const sampleTrack = artAll.json?.artists?.[0]?.popularTracks?.[0];
  assert.ok(sampleTrack?.id && Array.isArray(sampleTrack?.youtube_ids), 'popularTracks must include id and youtube_ids');

  const meBad = await invoke('api/me.js', { method: 'POST', body: { action: 'unknown_action' } });
  assert.equal(meBad.status, 400);

  const cuesBad = await invoke('api/cues.js', { method: 'POST', body: { trackId: 't1', entrySec: 90, exitSec: 40 } });
  assert.equal(cuesBad.status, 400);

  const reqBad = await invoke('api/requests.js', { method: 'POST', body: '{bad-json' });
  assert.equal(reqBad.status, 400);

  const cat405 = await invoke('api/catalogue.js', { method: 'POST' });
  assert.equal(cat405.status, 405);

  const analyze405 = await invoke('api/analyze.js', { method: 'DELETE' });
  assert.equal(analyze405.status, 405);

  console.log('OK: All API route smoke assertions passed.');
}

const unit = spawnSync(process.execPath, [path.join(root, 'scripts/test-v2-engine.mjs')], { stdio: 'inherit' });
if (unit.status !== 0) process.exit(unit.status ?? 1);

const ytUnit = spawnSync(process.execPath, [path.join(root, 'scripts/test-youtube-integration.mjs')], { stdio: 'inherit' });
if (ytUnit.status !== 0) process.exit(ytUnit.status ?? 1);

const pcUnit = spawnSync(process.execPath, [path.join(root, 'scripts/test-playback-controller.mjs')], { stdio: 'inherit' });
if (pcUnit.status !== 0) process.exit(pcUnit.status ?? 1);
