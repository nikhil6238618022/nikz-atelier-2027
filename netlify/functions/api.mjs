import { dispatchApiRoute } from '../../server/store.mjs';

export default async function handler(req) {
  const url = new URL(req.url);
  const route = url.pathname.replace(/^\/api\/?/, '').replace(/^\/\.netlify\/functions\/api\/?/, '').toLowerCase();
  const body = req.method === 'POST' || req.method === 'PUT' ? await req.json().catch(() => ({})) : {};
  const out = dispatchApiRoute({
    method: req.method,
    route,
    body,
    clientId: url.searchParams.get('clientId'),
  });

  return new Response(JSON.stringify(out.body), {
    status: out.status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export const config = {
  path: '/api/*',
};
