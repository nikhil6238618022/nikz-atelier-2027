# NIKZ 4K Flagship Atelier (2027 Edition)

Interactive 4K 3D smartphone flagship showcase and India market intelligence platform featuring **23 editions / 43 SKUs** across **Apple, Samsung, OnePlus, Vivo, and Motorola**, paired with a lightweight Node.js & Vercel Serverless Concierge API.

## Live Production
- **URL:** https://nikz-atelier-2027.vercel.app

## Architecture
- **Frontend (`src/`):** React 18, TypeScript, Vite, Tailwind CSS, GSAP ScrollTrigger, Three.js procedural 3D hardware modeling (`src/three/`), Recharts market analytics, and Web Audio SFX synthesis (`src/utils/soundEngine.ts`).
- **Backend (`server/` & `api/`):** Zero-dependency Node.js REST API (`server/index.mjs` + shared `server/store.mjs`) with Vercel Serverless adapter (`api/[route].js`) and Netlify adapter (`netlify/functions/api.mjs`).

## Scripts
```bash
npm install
npm run dev      # Vite dev server on :5173 (proxies /api -> :5174)
npm run server   # Local API & static production server on :5174
npm run build    # Type-check + optimized chunked Vite production build
```

## API Endpoints
- `GET /api/health` — Service health & 2027 launch countdown target
- `GET /api/concierge` — House vote totals and issued invitation count
- `POST /api/votes` — Cast a house preference vote
- `POST /api/invitations` — Issue a private 2027 viewing invitation code
- `GET /api/shortlist?clientId=...` & `PUT /api/shortlist` — Sync private shortlist
