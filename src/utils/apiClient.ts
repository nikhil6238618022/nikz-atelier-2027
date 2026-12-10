import { BrandName } from '../data/flagships';

export interface ConciergeStateResponse {
  ok: boolean;
  votes: Record<BrandName, number>;
  totalVotes: number;
  invitationsCount: number;
}

export interface InvitationIssueResponse {
  ok: boolean;
  code: string;
  guestName: string;
  preferredHouse: BrandName;
  issuedAt: string;
  invitationsCount: number;
}

const CLIENT_ID_KEY = 'nikz-atelier-client-id-v1';

export function getOrCreateClientId(): string {
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const generated = `nikz_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    window.localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return 'nikz_guest_session';
  }
}

export async function fetchConciergeState(): Promise<ConciergeStateResponse | null> {
  try {
    const res = await fetch('/api/concierge', { headers: { Accept: 'application/json' } });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function submitHouseVote(brand: BrandName): Promise<{ votes: Record<BrandName, number>; totalVotes: number } | null> {
  try {
    const res = await fetch('/api/votes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ brand }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function issuePrivateInvitation(
  guestName: string,
  preferredHouse: BrandName
): Promise<InvitationIssueResponse | null> {
  try {
    const res = await fetch('/api/invitations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ guestName, preferredHouse }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function fetchRemoteShortlist(): Promise<string[] | null> {
  try {
    const clientId = getOrCreateClientId();
    const res = await fetch(`/api/shortlist?clientId=${encodeURIComponent(clientId)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.ok && Array.isArray(data.savedIds) ? data.savedIds : null;
  } catch {
    return null;
  }
}

export async function syncRemoteShortlist(savedIds: string[]): Promise<boolean> {
  try {
    const clientId = getOrCreateClientId();
    const res = await fetch('/api/shortlist', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ clientId, savedIds }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
