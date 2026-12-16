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

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

function sendJson(res, status, payload, extraHeaders = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...SECURITY_HEADERS,
    ...extraHeaders,
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let aborted = false;
    req.on('data', (chunk) => {
      if (aborted) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      totalBytes += buf.length;
      if (totalBytes > 16 * 1024) {
        aborted = true;
        const err = new Error('Payload too large');
        err.status = 413;
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      if (aborted) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Invalid JSON payload');
        err.status = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(reqUrl, res) {
  if (!fs.existsSync(DIST_DIR)) {
    return sendJson(res, 404, { ok: false, error: 'Frontend build not found. Run npm run build first.' });
  }
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Malformed request path' });
  }
  const candidate = path.resolve(DIST_DIR, `.${cleanPath}`);
  if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + path.sep)) {
    return sendJson(res, 403, { ok: false, error: 'Forbidden' });
  }
  const target = fs.existsSync(candidate) && fs.statSync(candidate).isFile()
    ? candidate
    : path.join(DIST_DIR, 'index.html');
  const ext = path.extname(target).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    ...SECURITY_HEADERS,
  });
  fs.createReadStream(target).pipe(res);
}

const server = http.createServer(async (req, res) => {
  let reqUrl;
  try {
    reqUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
  } catch {
    return sendJson(res, 400, { ok: false, error: 'Invalid request URL' });
  }

  if (reqUrl.pathname.startsWith('/api/')) {
    try {
      const route = reqUrl.pathname.slice('/api/'.length);
      const body = req.method === 'POST' || req.method === 'PUT' ? await readJsonBody(req) : {};
      const result = dispatchApiRoute({
        method: req.method,
        route,
        body,
        clientId: reqUrl.searchParams.get('clientId'),
        clientIp: req.socket?.remoteAddress || '127.0.0.1',
        origin: String(req.headers.origin || ''),
        host: String(req.headers.host || ''),
        contentType: String(req.headers['content-type'] || ''),
      });
      return sendJson(res, result.status, result.body, result.headers || {});
    } catch (err) {
      return sendJson(res, err?.status || 400, { ok: false, error: err?.message || 'Request failed' });
    }
  }

  return serveStatic(reqUrl, res);
});

server.listen(PORT, HOST, () => {
  console.log(`NIKZ Atelier Backend & Static Server running at http://${HOST}:${PORT}`);
});
