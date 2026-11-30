import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURATED_CATEGORIES_DB } from '../api/_lib/curated-songs-db.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Verify required PWA, controller, virtualizer, and native files exist
const requiredFiles = [
  'public/manifest.webmanifest',
  'public/sw.js',
  'public/js/engine/playback-controller.js',
  'public/js/engine/native-bridge.js',
  'public/js/ui/virtual-list.js',
  'native/capacitor.config.json',
  'native/ios/App/App/AudifyAudioPlugin.swift',
  'native/android/app/src/main/java/party/audify/dj/AudifyAudioPlugin.kt',
];
for (const rel of requiredFiles) {
  assert.ok(fs.existsSync(path.join(root, rel)), `Missing required file: ${rel}`);
}

// 2. Verify all catalog tracks have unique IDs and valid DJ segment timestamps
const seenIds = new Set();
let totalSongs = 0;
for (const [slug, cat] of Object.entries(CURATED_CATEGORIES_DB)) {
  for (const s of cat.songs || []) {
    totalSongs += 1;
    assert.ok(s.id && !seenIds.has(s.id), `Duplicate or missing song_id in ${slug}: ${s.id}`);
    seenIds.add(s.id);
    assert.ok(Number.isFinite(s.durationSec) && s.durationSec > 0, `Invalid durationSec on ${s.id}`);
    assert.ok(Number.isFinite(s.entrySec) && s.entrySec >= 0 && s.entrySec < s.durationSec, `Out-of-bounds entrySec on ${s.id}`);
    assert.ok(Number.isFinite(s.exitSec) && s.exitSec > s.entrySec && s.exitSec <= s.durationSec, `Out-of-bounds exitSec on ${s.id}`);
  }
}

console.log(`PLAYBACK & CATALOG REGRESSION PASSED: ${totalSongs} unique songs, 0 timestamp/ID errors.`);
