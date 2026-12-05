# Write & Read

A reading and writing platform: writers publish works chapter by chapter (free or paid), readers browse, follow,
like, comment and buy chapters. Final degree project (TFG) - Development of Web Applications. Ronny Medina.

**Stack:** TypeScript everywhere · React + Tailwind (Vite) · Node.js 22 + Express 5 · PostgreSQL 16 · JWT · Stripe Checkout (test mode) · Docker · GitHub Actions

## What works (Phases 2 and 3)
- Database schema (11 tables) with migrations and 12 seeded genres
- Register, login, session restore, protected routes (JWT)
- Public catalogue: search, genre/tag filters, sorting by likes/followers/recent, pagination
- **Writer area (Phase 3):** create, list, edit and delete works; create, edit, publish and delete chapters (free or paid, price in cents); author-only rules
- **The paywall:** a paid chapter's text is only sent to its author or to a reader with a completed purchase; everybody else gets `403` with the price
- The remaining endpoints (payments, likes, comments, follows, notifications, library) are in `docs/api-contract.md` and answer `501 Not Implemented` until their phase
- Every screen from the wireframes has a route (`frontend/src/App.jsx`); only Home, Login and Register are built
- 56 backend tests (real Postgres) + 3 frontend tests, CI on every push

## Run it - option A: Docker (everything at once)
```bash
docker compose up --build
docker compose exec backend node dist/db/seed-dev.js   # optional demo data
```
Open http://localhost:5173 · API http://localhost:4000/api/health

## Run it - option B: without Docker
Needs Node 22 and a PostgreSQL 16 database.
```bash
# 1. Backend
cd backend
cp .env.example .env            # edit DATABASE_URL if needed
npm install
npm run db:seed                 # runs migrations + demo data (optional)
npm run dev                     # http://localhost:4000 (tsx, restarts on save)

# 2. Frontend (another terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173 (proxies /api to :4000)
```
Demo accounts (after seeding): `ana@example.com`, `marco@example.com`, `lucia@example.com` - password `password123`.

## Backend API demo
With the API running (Docker or `npm run dev`), this walks through the whole writer/reader flow and checks every step:
```bash
docker compose exec backend node scripts/demo.mjs     # with Docker
cd backend && npm run demo                             # without Docker
```

## Tests
```bash
createdb write_and_read_test                       # once; the name MUST end in _test
cd backend && npm test                             # uses TEST_DATABASE_URL (see .env.example)
cd frontend && npm test
npm run typecheck                                  # in either folder: TypeScript check without building
```

## TypeScript
Both projects use `strict` mode. Backend: `npm run dev` runs the `.ts` files directly with `tsx`; `npm run build` compiles to `dist/` (what Docker and Render run with `node dist/server.js`).
Frontend: `npm run build` type-checks first, then bundles. API response types live in `frontend/src/api/types.ts` and `backend/src/types/domain.ts`.

## Folder map
```
backend/src/            (all .ts)
  routes/        URL -> controller (the API contract)
  controllers/   HTTP in/out only
  services/      business rules (auth, works, chapters + the paywall, payments)
  repositories/  SQL only
  validation/    zod schemas      middleware/  auth, validation, errors, rate limit
  db/            pool, migrate, migrations/*.sql, seed-dev
  types/         shared domain types, Express request extensions
backend/tests/   integration tests
frontend/src/    api/ context/ components/ pages/
docs/api-contract.md
```
Add a database change = add a new `backend/src/db/migrations/00N_name.sql`; it is applied on the next start.

## Deployment (free tiers)
Frontend on Vercel/Netlify (`VITE_API_URL` = backend URL), backend on Render (Docker, `backend/`, builds the TypeScript automatically), database on Neon or Supabase.
Backend variables: `DATABASE_URL`, `JWT_SECRET` (required), `CORS_ORIGIN`, `STRIPE_*`. Render's free tier sleeps after inactivity, so the first request can take ~30 s.

## Testing payments (optional)

The app runs without Stripe. Only the "Unlock chapter" button needs it. Payments use
Stripe **test mode**: no real money is involved.

1. Create a free account at https://stripe.com and stay in **Test mode**.
   In Developers > API keys, copy the **Secret key** (starts with `sk_test_`).
2. Copy `backend/.env.example` to `backend/.env` and set `STRIPE_SECRET_KEY` to that key.
   Never commit this file.
3. Install the Stripe CLI (`brew install stripe/stripe-cli/stripe`) and run `stripe login`.
4. In a separate terminal, leave this running while you test payments:

       stripe listen --events checkout.session.completed,checkout.session.expired --forward-to localhost:4000/api/payments/webhook

   Copy the `whsec_...` it prints into `STRIPE_WEBHOOK_SECRET` in `backend/.env`.
5. Restart the backend: `docker compose up -d --force-recreate backend`.
6. Log in as `lucia@example.com` / `password123`, open a locked (paid) chapter and press
   **Unlock chapter**. Pay with card `4242 4242 4242 4242`, any future date and any CVC.
   After paying, the chapter opens.

Why the CLI is needed: Stripe cannot reach `localhost`, so the CLI forwards its events to
the backend. The webhook is the only place where a purchase is marked as paid.

The automated tests (`npm test` in `backend`) do not need Stripe: they use a fake Stripe client
and signed test events.