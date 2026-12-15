import { getQueryParams, handlePreflight, readJsonBody, sendJson, setCorsHeaders } from './_lib/http.js';
import { loadServerEnv } from './_lib/env.js';

function sanitizeStemPath(rawStemPath, workerUrl) {
  const raw = String(rawStemPath || '').trim();
  if (!raw || raw.length > 300) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (
    decoded.includes('..') ||
    decoded.includes('\\') ||
    decoded.includes(':') ||
    decoded.includes('@') ||
    decoded.includes('?') ||
    decoded.includes('#') ||
    /[\x00-\x1f\x7f]/.test(decoded)
  ) {
    return null;
  }
  const clean = decoded.replace(/^\/+/, '');
  if (!clean || !/^[a-zA-Z0-9._/-]+$/.test(clean)) return null;
  try {
    const base = new URL(`${workerUrl}/`);
    const resolved = new URL(clean, base);
    if (resolved.origin !== base.origin) return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  }
  loadServerEnv();

  const workerUrl = String(process.env.AUDIO_WORKER_URL || '').trim().replace(/\/+$/, '');
  if (!workerUrl) {
    return sendJson(res, 200, {
      ok: true,
      workerConfigured: false,
      mode: 'browser-wasm',
      message: 'Python GPU worker (AUDIO_WORKER_URL) is not attached; browser Essentia WASM + Mid-Side stems engine is handling Phase 1 analysis locally.',
    });
  }

  try {
    const q = getQueryParams(req);
    if (req.method === 'GET' && q.stemPath) {
      const target = sanitizeStemPath(q.stemPath, workerUrl);
      if (!target) {
        return sendJson(res, 400, { ok: false, error: 'Invalid stemPath' });
      }
      const upstream = await fetch(target, { signal: AbortSignal.timeout(12000) });
      if (!upstream.ok) return sendJson(res, upstream.status, { ok: false, error: 'Stem not found' });
      setCorsHeaders(res);
      res.setHeader('Content-Type', upstream.headers.get('content-type') || 'audio/wav');
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.statusCode = 200;
      res.end(buf);
      return;
    }

    if (req.method === 'GET') {
      const r = await fetch(`${workerUrl}/health`, { signal: AbortSignal.timeout(12000) });
      const data = await r.json().catch(() => ({}));
      return sendJson(res, 200, { ok: r.ok, workerConfigured: true, worker: data });
    }

    let body;
    try {
      body = await readJsonBody(req, 4.5 * 1024 * 1024);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err?.message || 'Invalid JSON body' });
    }
    const endpoint = body?.audioBase64 ? `${workerUrl}/analyze-b64` : `${workerUrl}/analyze-url`;
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(12000),
    });
    const data = await r.json().catch(() => ({ ok: false }));
    return sendJson(res, r.status, { ...data, workerConfigured: true });
  } catch (err) {
    return sendJson(res, 502, {
      ok: false,
      workerConfigured: true,
      error: err?.message || 'GPU analysis worker unreachable; falling back to browser WASM.',
    });
  }
}
