# Write & Read

A reading and writing platform: writers publish works chapter by chapter (free or paid), readers browse, read and buy chapters.
Final degree project (TFG) - Development of Web Applications. Ronny Medina.

**Stack:** TypeScript everywhere · React + Tailwind (Vite) · Node.js 22 + Express 5 · PostgreSQL 16 · JWT · Stripe Checkout (test mode) · Docker · GitHub Actions · Render

## Live demo

- Web app: https://write-and-read.onrender.com/
- API health check: https://write-and-read-api.onrender.com/api/health

The free Render backend sleeps after 15 minutes without traffic, so the **first request can take about a minute**. Wait and reload.
The free Render database expires 30 days after creation (around 10 January 2027); it will be moved before the final delivery.
The free Render database was recreated on 1 January 2027 and expires 30 days later (around 31 January 2027).

Demo accounts (password `password123` for all of them):

| Account | Role |
|---|---|
| `lucia@example.com` | reader (follows three writers, no avatar) |
| `ana@example.com` | writer (free works, comments from other users) |
| `liam@example.com` | writer (paid chapters, notifications) |
| `clara@example.com`, `noah@example.com`, `mateo@example.com`, `lucas@example.com`, `ethan@example.com`, `elena@example.com`, `maya@example.com`, `sofia@example.com` | writers |

The seed creates 11 users, 18 works (Fantasy and Science fiction) with covers and avatars, 15 comments, follows, likes, and notifications. Chapters 1–2 of each work are free, chapter 3 is paid (0.99 EUR) on some works, and chapter 4 is a draft.

To try a payment on the live site: log in as `lucia@example.com`, open a locked (paid) chapter, press **Unlock chapter** and pay with the
Stripe **test** card `4242 4242 4242 4242`, any future date and any CVC. No real money is involved.

## What works
- Database schema (11 tables) with migrations and 12 seeded genres
- Register, login, session restore, protected routes (JWT)
- Public catalogue: search, genre/tag filters, sorting, pagination
- **Writer area:** create, list, edit and delete works; create, edit, publish and delete chapters (free or paid, price in cents; minimum price 0.99 EUR); author-only rules; Markdown editor with live preview
- **The paywall:** a paid chapter's text is only sent to its author or to a reader with a completed purchase; everybody else gets `403` with the price
- **Payments:** Stripe Checkout in test mode; the purchase is marked as paid only by the signed webhook (idempotent)
- **Reader:** work page, chapter reader, library of purchased chapters
- **Writer dashboard** and work management page
- **Social features:** likes, follows, comments on chapters, public writer profiles with editing (display name, bio, avatar), and in-app notifications (new chapter from an author you follow, new comment on your work)
- **Library:** chapters you bought and works from authors you follow
- Tests: 126 backend integration tests (real PostgreSQL, signed Stripe webhooks, one end-to-end journey: publish → buy → read) + 15 frontend tests, run by GitHub Actions on every push and pull request

## Known limitations and future work
- Notifications are fetched every 60 seconds (no real-time push) and cover two events only; likes and follows do not notify.
- Comments cannot be edited or deleted yet.
- Few frontend tests; the end-to-end test runs at API level (no browser).
- The login token is stored in `localStorage`; httpOnly cookies with refresh tokens would be safer.
- Future: email verification, password reset, WebSockets, full-text search.

## Run it - option A: Docker (everything at once)
```bash
docker compose up --build
docker compose exec backend node dist/db/seed-dev.js   # demo data
```
Open http://localhost:5173 · API http://localhost:4000/api/health

If you change backend code, rebuild it: `docker compose up -d --build backend`.
`docker compose down -v` deletes the databases; after it, seed again and recreate the test database (see Tests).

## Run it - option B: without Docker
Needs Node 22 and a PostgreSQL 16 database.
```bash
# 1. Backend
cd backend
cp .env.example .env            # edit DATABASE_URL if needed
npm install
npm run db:seed                 # runs migrations + demo data
npm run dev                     # http://localhost:4000 (tsx, restarts on save)

# 2. Frontend (another terminal)
cd frontend
npm install
npm run dev                     # http://localhost:5173 (proxies /api to :4000)
```

## Backend API demo
With the API running (Docker or `npm run dev`), this walks through the whole writer/reader flow and checks every step:
```bash
docker compose exec backend node scripts/demo.mjs     # with Docker
cd backend && npm run demo                             # without Docker
```

## Tests
The test database name MUST end in `_test`. Create it once:
```bash
docker compose exec db psql -U postgres -c "CREATE DATABASE write_and_read_test;"   # with Docker
createdb write_and_read_test                                                         # without Docker
```
Then:
```bash
cd backend && npm test             # uses TEST_DATABASE_URL (see .env.example)
cd frontend && npm test
npm run typecheck                  # in either folder: TypeScript check without building
```
The tests do not need Stripe: they use a fake Stripe client and signed test events.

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
.github/workflows/ci.yml
```
Add a database change = add a new `backend/src/db/migrations/00N_name.sql`; it is applied on the next start.

## Deployment (Render, free tier)
Everything runs on Render:

| Piece | Type | Settings |
|---|---|---|
| Database | PostgreSQL (free) | internal URL used by the backend |
| `write-and-read-api` | Web Service, root `backend` | build `npm install --include=dev && npm run build`, start `npm start`, health check `/api/health` |
| Frontend | Static Site, root `frontend` | build `npm install --include=dev && npm run build`, publish `dist`, rewrite `/*` to `/index.html` |

Backend variables: `NODE_VERSION=22`, `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` (frontend URL), `FRONTEND_URL`,
`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`. Frontend variable: `VITE_API_URL` (backend URL).
Migrations run on start. To load the demo data into the online database, run `npm run db:seed` from your laptop with `DATABASE_URL` pointing to it.
In Stripe (test mode) a webhook destination points to `https://write-and-read-api.onrender.com/api/payments/webhook` with the events
`checkout.session.completed` and `checkout.session.expired`; its signing secret goes in `STRIPE_WEBHOOK_SECRET`.

Never commit real keys: `.env` is ignored by git and `.env.example` only contains fake values.

To reset the online demo data: empty the tables with `TRUNCATE` (see the seed header) and run `npm run db:seed` from your laptop with `DATABASE_URL` pointing to the online database.

## Testing payments locally (optional)

The app runs without Stripe. Only the "Unlock chapter" button needs it. Payments use Stripe
**test mode**: no real money is involved.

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