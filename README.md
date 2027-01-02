# Khanaval

**Aaj ka menu, 10 km ke andar.**

Khanaval is a full-stack local mess, tiffin, and homestyle kitchen discovery web application built with React, TypeScript, Tailwind CSS, MapLibre GL / Google Maps, a Node.js REST API, PostgreSQL + PostGIS schema, and an importable n8n WhatsApp (`1–5`) workflow.

## Key Features

- **Session-Gated Splash & 2-Column Glass Location Gate**: Frosted glass splash animation (`10 km` ring choreography) transitioning into neighborhood GPS detection (`Allow Location Access`) or demo selection (`Kalamboli, Navi Mumbai`) without exposing raw coordinates.
- **Dish-Level Search & Strict `<= 10 km` Discovery**: Semantic search across daily Lunch & Dinner menus (`chicken thali`, `veg thali`, `biryani`, `roti bhaji`, `dal tadka`, etc.), Haversine radius filters (`1`, `3`, `5`, `10 km`), and standard **Veg / Egg / Non-Veg** dietary marks.
- **7-Day Menus & Weekly Hours ("Kab Chalu, Kab Band")**: `Mon–Sun` Lunch & Dinner menus, expandable weekly open/close hours, WhatsApp ordering dock, and live route preview.
- **Lazy Satellite Price-Pin Map & Turn-by-Turn Routing**: Section-gated lazy map loading, satellite/hybrid price-pin markers, `Car | Bike | Walking` route previews, and Google Maps deep links.
- **Mess Owner Portal (`/owner`) & Role-Aware Copilot**:
  - Strict role separation (`user` / `guest` vs. `owner`) with `/owner` route guard.
  - Full 7-day menu CRUD, compressed dish image upload (`POST /api/v1/uploads/dish-image`), quick dish presets, 3-way `Veg / Egg / Non-Veg` tags, and weekly schedule management.
  - **Owner Copilot** for natural-language dish, price, copy-day/copy-mess, and schedule staging before applying changes.
- **n8n WhatsApp (`1–5`) Integration**: REST endpoints + importable workflow (`n8n/khanaval-whatsapp-workflow.json`).

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, MapLibre GL
- **Backend**: Node.js HTTP & Vite API Middleware (`server/api.mjs`, `server/index.mjs`)
- **Database Schema**: PostgreSQL + PostGIS (`server/schema.sql`)
- **Automation**: n8n Webhook Workflow (`n8n/khanaval-whatsapp-workflow.json`)

## Getting Started

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment** (optional for Google Maps Hybrid/Directions and n8n chat; satellite fallback works out of the box):
   ```bash
   cp .env.example .env
   ```
   Set `VITE_GOOGLE_MAPS_API_KEY=` and, to enable n8n chat, `VITE_N8N_CHAT_WEBHOOK_URL=` in `.env`. The chat URL is exposed to browser clients, so use an endpoint intended for public access and protect it against abuse.

3. **Run development server** (starts Vite + API middleware):
   ```bash
   npm run dev
   ```

4. **Typecheck & production build**:
   ```bash
   npm run typecheck
   npm run build
   ```

## Cloudflare Workers Deployment

The repository is pre-configured for **Cloudflare Workers** (`wrangler.jsonc` + `worker/index.mjs`) with static SPA assets served from `./dist` (`not_found_handling: "single-page-application"`) and `/api/*` routed to the Worker entrypoint (`run_worker_first: ["/api/*"]`).

- **Root directory**: `/`
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`
- **Local dry-run verification**:
  ```bash
  npm ci && npm run build && npx wrangler deploy --dry-run
  ```

## API Endpoints

- `GET /api/v1/messes/nearby?lat=&lng=&radiusKm=10`
- `GET /api/v1/messes/search?query=chicken+thali&lat=&lng=&radiusKm=10`
- `PUT /api/v1/messes/:id/menu`
- `PUT /api/v1/messes/:id/schedule`
- `POST /api/v1/uploads/dish-image`
- `POST /api/v1/whatsapp/session`
- `POST /api/v1/n8n/sync`

## Project Structure

```text
├── n8n/
│   └── khanaval-whatsapp-workflow.json
├── public/
│   ├── favicon.svg
│   └── khanaval-logo.jpg
├── server/
│   ├── api.mjs
│   ├── index.mjs
│   └── schema.sql
├── src/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── pages/
│   ├── services/
│   └── types/
├── .env.example
├── package.json
└── vite.config.ts
```
