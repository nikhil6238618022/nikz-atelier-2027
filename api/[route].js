import { dispatchApiRoute } from '../server/store.mjs';

const MAX_BODY_BYTES = 16 * 1024;

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > MAX_BODY_BYTES) {
      const err = new Error('Payload too large');
      err.status = 413;
      throw err;
    }
    return JSON.parse(req.body || '{}');
  }
  const chunks = [];
  let bytes = 0;
  for await (const chunk of req) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk) : chunk;
    bytes += buf.length;
    if (bytes > MAX_BODY_BYTES) {
      const err = new Error('Payload too large');
      err.status = 413;
      throw err;
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  try {
    const route = String(req.query?.route || '').toLowerCase();
    const body = req.method === 'POST' || req.method === 'PUT' ? await parseJsonBody(req) : {};
    const forwarded = String(req.headers?.['x-forwarded-for'] || '');
    const clientIp = forwarded.split(',')[0].trim() || req.socket?.remoteAddress || 'anon';
    const out = dispatchApiRoute({
      method: req.method,
      route,
      body,
      clientId: req.query?.clientId,
      clientIp,
      origin: String(req.headers?.origin || ''),
      host: String(req.headers?.host || ''),
      contentType: String(req.headers?.['content-type'] || ''),
    });

    if (out.headers) {
      Object.entries(out.headers).forEach(([k, v]) => res.setHeader(k, v));
    }
    return res.status(out.status).json(out.body);
  } catch (err) {
    return res.status(err?.status || 400).json({ ok: false, error: err?.message || 'Malformed request' });
  }
}
