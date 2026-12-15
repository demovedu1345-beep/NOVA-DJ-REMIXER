import { handlePreflight, readJsonBody, sendJson } from './_lib/http.js';

const recentRequests = [];

export default async function handler(req, res) {
  if (handlePreflight(req, res)) return;

  if (req.method === 'POST') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err?.message || 'Invalid JSON body' });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendJson(res, 400, { ok: false, error: 'JSON object body required' });
    }
    const entry = {
      id: `req-${Date.now().toString(36)}`,
      title: String(body.title || body.song || body.query || '').trim().slice(0, 140),
      artist: String(body.artist || '').trim().slice(0, 140),
      notes: String(body.notes || body.message || '').trim().slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    recentRequests.unshift(entry);
    if (recentRequests.length > 100) recentRequests.length = 100;
    console.log('[requests] Stored song request:', entry);
    return sendJson(res, 200, { ok: true, id: entry.id, stored: true });
  }

  res.setHeader('Allow', 'POST');
  return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
}
