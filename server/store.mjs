import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const VALID_BRANDS = ['Apple', 'Samsung', 'OnePlus', 'Vivo', 'Motorola'];

const DEFAULT_STATE = {
  votes: {
    Apple: 242,
    Samsung: 256,
    OnePlus: 218,
    Vivo: 229,
    Motorola: 198,
  },
  invitations: [],
  shortlists: {},
};

function resolveStorePath() {
  const localDir = path.resolve(process.cwd(), 'server', 'data');
  try {
    fs.mkdirSync(localDir, { recursive: true });
    fs.accessSync(localDir, fs.constants.W_OK);
    return path.join(localDir, 'atelier-store.json');
  } catch {
    const tmpDir = path.join(os.tmpdir(), 'nikz-atelier-data');
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.join(tmpDir, 'atelier-store.json');
  }
}

const STORE_PATH = resolveStorePath();

export function readStore() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf8'));
      return {
        votes: { ...DEFAULT_STATE.votes, ...(parsed.votes || {}) },
        invitations: Array.isArray(parsed.invitations) ? parsed.invitations : [],
        shortlists: parsed.shortlists && typeof parsed.shortlists === 'object' ? parsed.shortlists : {},
      };
    }
  } catch {
    // Fall back safely if store file is malformed
  }
  return structuredClone(DEFAULT_STATE);
}

export function writeStore(data) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export function sanitizeGuestName(input) {
  const clean = String(input ?? '')
    .replace(/[<>&"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return clean || 'Distinguished Guest';
}

export function sanitizeClientId(input) {
  const id = String(input ?? '').trim();
  return /^[a-zA-Z0-9_-]{8,64}$/.test(id) ? id : null;
}

export function handleConciergeGet() {
  const store = readStore();
  const totalVotes = Object.values(store.votes).reduce((acc, n) => acc + Number(n || 0), 0);
  return {
    status: 200,
    body: {
      ok: true,
      votes: store.votes,
      totalVotes,
      invitationsCount: store.invitations.length,
    },
  };
}

export function handleVotePost(payload) {
  const brand = payload?.brand;
  if (!VALID_BRANDS.includes(brand)) {
    return { status: 400, body: { ok: false, error: 'Unsupported house selection.' } };
  }
  const store = readStore();
  store.votes[brand] = Number(store.votes[brand] || 0) + 1;
  writeStore(store);
  const totalVotes = Object.values(store.votes).reduce((acc, n) => acc + Number(n || 0), 0);
  return {
    status: 200,
    body: {
      ok: true,
      votes: store.votes,
      totalVotes,
    },
  };
}

export function handleInvitationPost(payload) {
  const preferredHouse = payload?.preferredHouse;
  if (!VALID_BRANDS.includes(preferredHouse)) {
    return { status: 400, body: { ok: false, error: 'Unsupported house selection.' } };
  }
  const guestName = sanitizeGuestName(payload?.guestName);
  const store = readStore();
  const serial = String(store.invitations.length + 1).padStart(4, '0');
  const code = `NIKZ-2027-${preferredHouse.slice(0, 3).toUpperCase()}-${serial}`;
  const entry = {
    code,
    guestName,
    preferredHouse,
    issuedAt: new Date().toISOString(),
  };
  store.invitations.push(entry);
  writeStore(store);
  return {
    status: 201,
    body: {
      ok: true,
      ...entry,
      invitationsCount: store.invitations.length,
    },
  };
}

export function handleShortlistGet(clientIdRaw) {
  const clientId = sanitizeClientId(clientIdRaw);
  if (!clientId) {
    return { status: 400, body: { ok: false, error: 'Invalid client identifier.' } };
  }
  const store = readStore();
  const savedIds = Array.isArray(store.shortlists[clientId]) ? store.shortlists[clientId] : [];
  return { status: 200, body: { ok: true, savedIds } };
}

export function handleShortlistPut(payload) {
  const clientId = sanitizeClientId(payload?.clientId);
  if (!clientId) {
    return { status: 400, body: { ok: false, error: 'Invalid client identifier.' } };
  }
  const rawIds = Array.isArray(payload?.savedIds) ? payload.savedIds : [];
  const savedIds = [...new Set(rawIds.map((id) => String(id).trim()).filter((id) => /^[a-z0-9-]{2,48}$/.test(id)))].slice(0, 23);
  const store = readStore();
  store.shortlists[clientId] = savedIds;
  writeStore(store);
  return { status: 200, body: { ok: true, savedIds } };
}

/**
 * Shared route dispatcher used by Node local server, Vercel Function, and Netlify Function.
 */
export function dispatchApiRoute({ method, route, body = {}, clientId = null }) {
  const normMethod = String(method || '').toUpperCase();
  const normRoute = String(route || '').replace(/^\/+|\/+$/g, '').toLowerCase();

  if (normMethod === 'GET' && normRoute === 'health') {
    return {
      status: 200,
      body: {
        ok: true,
        service: 'nikz-atelier-api',
        launchTarget: '2027-01-01T00:00:00+05:30',
        timestamp: new Date().toISOString(),
      },
    };
  }
  if (normMethod === 'GET' && normRoute === 'concierge') return handleConciergeGet();
  if (normMethod === 'POST' && normRoute === 'votes') return handleVotePost(body);
  if (normMethod === 'POST' && normRoute === 'invitations') return handleInvitationPost(body);
  if (normMethod === 'GET' && normRoute === 'shortlist') return handleShortlistGet(clientId);
  if (normMethod === 'PUT' && normRoute === 'shortlist') return handleShortlistPut(body);

  return { status: 404, body: { ok: false, error: 'Endpoint not found' } };
}
