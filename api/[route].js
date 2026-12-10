import { dispatchApiRoute } from '../server/store.mjs';

async function parseJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body || '{}');
    } catch {
      return {};
    }
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export default async function handler(req, res) {
  const route = String(req.query?.route || '').toLowerCase();
  const body = req.method === 'POST' || req.method === 'PUT' ? await parseJsonBody(req) : {};
  const out = dispatchApiRoute({
    method: req.method,
    route,
    body,
    clientId: req.query?.clientId,
  });

  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(out.status).json(out.body);
}
