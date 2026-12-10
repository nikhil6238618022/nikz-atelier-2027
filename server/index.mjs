import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { dispatchApiRoute } from './store.mjs';

const PORT = Number(process.env.PORT || 5174);
const HOST = process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
const DIST_DIR = path.resolve(process.cwd(), 'dist');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 16 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqUrl, res) {
  if (!fs.existsSync(DIST_DIR)) {
    return sendJson(res, 404, { ok: false, error: 'Frontend build not found. Run npm run build first.' });
  }
  const cleanPath = decodeURIComponent(reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname);
  const candidate = path.resolve(DIST_DIR, `.${cleanPath}`);
  if (!candidate.startsWith(DIST_DIR)) {
    return sendJson(res, 403, { ok: false, error: 'Forbidden' });
  }
  const target = fs.existsSync(candidate) && fs.statSync(candidate).isFile()
    ? candidate
    : path.join(DIST_DIR, 'index.html');
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);

  if (reqUrl.pathname.startsWith('/api/')) {
    try {
      const route = reqUrl.pathname.slice('/api/'.length);
      const body = req.method === 'POST' || req.method === 'PUT' ? await readJsonBody(req) : {};
      const result = dispatchApiRoute({
        method: req.method,
        route,
        body,
        clientId: reqUrl.searchParams.get('clientId'),
      });
      return sendJson(res, result.status, result.body);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err?.message || 'Request failed' });
    }
  }

  return serveStatic(reqUrl, res);
});

server.listen(PORT, HOST, () => {
  console.log(`NIKZ Atelier Backend & Static Server running at http://${HOST}:${PORT}`);
});
