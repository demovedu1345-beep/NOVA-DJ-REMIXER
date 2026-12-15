import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateStudioDrumPack } from './generate-drum-pack.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vendorDir = path.join(root, 'public', 'vendor');

fs.mkdirSync(vendorDir, { recursive: true });

const copies = [
  {
    src: path.join(root, 'node_modules', 'signalsmith-stretch', 'SignalsmithStretch.mjs'),
    dest: path.join(vendorDir, 'signalsmith-stretch.mjs'),
  },
  {
    src: path.join(root, 'node_modules', 'essentia.js', 'dist', 'essentia.js-core.es.min.js'),
    dest: path.join(vendorDir, 'essentia.js-core.es.min.js'),
  },
  {
    src: path.join(root, 'node_modules', 'essentia.js', 'dist', 'essentia-wasm.es.js'),
    dest: path.join(vendorDir, 'essentia-wasm.es.js'),
  },
];

for (const item of copies) {
  if (!fs.existsSync(item.src)) {
    throw new Error(`Missing dependency file: ${item.src}. Run npm install first.`);
  }
  fs.copyFileSync(item.src, item.dest);
  const sizeKb = (fs.statSync(item.dest).size / 1024).toFixed(1);
  console.log(`Synced ${path.relative(root, item.dest)} (${sizeKb} KB)`);
}

const indexHtml = path.join(root, 'public', 'index.html');
if (!fs.existsSync(indexHtml)) {
  throw new Error('Missing public/index.html');
}

const apiCurated = path.join(root, 'api', '_lib', 'curated-songs-db.js');
const pubCurated = path.join(root, 'public', 'js', 'engine', 'curated-songs-db.js');
if (!fs.existsSync(apiCurated) || !fs.existsSync(pubCurated)) {
  throw new Error('Missing curated-songs-db.js in api/_lib or public/js/engine');
}
if (!fs.readFileSync(apiCurated).equals(fs.readFileSync(pubCurated))) {
  throw new Error('Catalog out of sync: api/_lib/curated-songs-db.js !== public/js/engine/curated-songs-db.js');
}
const { ARTISTS_DB } = await import(new URL('../api/_lib/artists-db.js', import.meta.url));
if (!ARTISTS_DB?.hindi || !ARTISTS_DB?.english) {
  throw new Error('Invalid ARTISTS_DB structure in api/_lib/artists-db.js');
}
console.log('Verified curated-songs-db parity & artists-db integrity.');

const drumFiles = generateStudioDrumPack();
console.log(`Generated ${drumFiles.length} royalty-free studio percussion samples in public/samples/.`);
console.log('NOVA AI DJ v2 build completed successfully.');
