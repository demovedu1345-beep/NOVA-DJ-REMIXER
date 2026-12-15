const resReqMap = new WeakMap();

function isAllowedCorsOrigin(origin) {
  if (!origin || typeof origin !== 'string') return false;
  const trimmed = origin.trim();
  if (process.env.APP_ORIGIN) {
    try {
      if (trimmed === new URL(process.env.APP_ORIGIN).origin) return true;
    } catch {}
  }
  return (
    /^https:\/\/localhost(?::\d{1,5})?$/i.test(trimmed) ||
    /^http:\/\/localhost(?::\d{1,5})?$/i.test(trimmed) ||
    /^http:\/\/127\.0\.0\.1(?::\d{1,5})?$/i.test(trimmed) ||
    /^capacitor:\/\/localhost$/i.test(trimmed) ||
    /^ionic:\/\/localhost$/i.test(trimmed) ||
    /^https:\/\/audify[a-z0-9-]*\.vercel\.app$/i.test(trimmed) ||
    /^https:\/\/(?:[a-z0-9-]+\.)*naux\.party$/i.test(trimmed)
  );
}

export function setCorsHeaders(res, req = null) {
  if (req) resReqMap.set(res, req);
  const effectiveReq = req || resReqMap.get(res) || null;
  const origin = String(effectiveReq?.headers?.origin || '').trim();
  if (isAllowedCorsOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, x-anthropic-key, x-gemini-key, x-openai-key, x-nova-session');
}

export function handlePreflight(req, res) {
  setCorsHeaders(res, req);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

export function sendJson(res, status, payload, cacheControl = 'no-store') {
  setCorsHeaders(res);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.end(JSON.stringify(payload));
}

export async function readJsonBody(req, maxBytes = 512 * 1024) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    const trimmed = req.body.trim();
    if (!trimmed) return {};
    return JSON.parse(trimmed);
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new Error('Request body too large');
    }
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

export function getQueryParams(req) {
  if (req.query && typeof req.query === 'object') return req.query;
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    const out = {};
    for (const [k, v] of url.searchParams.entries()) out[k] = v;
    return out;
  } catch {
    return {};
  }
}
