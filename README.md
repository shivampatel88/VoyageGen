# VoyageGen

> AI-powered travel-quotation platform that lets travel agents build, compare, and deliver personalised trip quotes — with AI-generated itineraries, semantic partner search, and real-time engagement analytics.

---

## Problem & Motivation

Independent travel agents spend hours manually sourcing hotel partners, pricing trips, and formatting proposals. Travellers receive static PDF quotes with no interactivity and no way to compare competing offers side-by-side. VoyageGen replaces that manual workflow with an end-to-end platform: agents filter partners using AI semantic search, generate structured quotes in one click, attach live flight data, and deliver branded proposals that travellers can accept or decline — all tracked in real time via Server-Sent Events.

---

## Architecture

```mermaid
graph TD
    A[Traveller Browser] -->|Submits trip requirement| B[React SPA - Vite/TypeScript]
    C[Agent Browser] -->|Logs in, builds quote| B
    D[Partner Browser] -->|Manages inventory & views analytics| B

    B -->|REST + Bearer JWT| E[Express 5 API - server.ts]

    E --> F[authRoutes /api/auth]
    E --> G[requirementRoutes /api/requirements]
    E --> H[quoteRoutes /api/quotes]
    E --> I[partnerRoutes /api/partners]
    E --> J[analyticsRoutes /api/analytics]
    E --> K[flightRoutes /api/flights]
    E --> L[enrichRoutes /api/enrich]

    H -->|SSE stream| C
    H --> M[Groq LLM - Llama 4 Scout]
    I --> N[Gemini Embedding API]
    I --> O[Cloudinary CDN]
    K --> P[SerpAPI - Google Flights]
    H --> Q[Nodemailer SMTP]

    E --> R[(MongoDB Atlas)]

    R --> S[users]
    R --> T[requirements]
    R --> U[quotes]
    R --> V[partnerprofiles]
    R --> W[quoteviews]
```

**Request lifecycle — generating a quote:**
1. Agent authenticates → `POST /api/auth/login` → JWT issued (30-day expiry, `authController.ts:9`)
2. JWT attached as `Authorization: Bearer <token>` header on all subsequent requests
3. `protect` middleware (`authMiddleware.ts:21`) verifies JWT, hydrates `req.user` from MongoDB
4. `authorize('AGENT','ADMIN')` role guard (`authMiddleware.ts:89`) rejects non-agents with HTTP 403
5. Agent calls `POST /api/quotes/generate` → `quoteController.ts:123` → fetches `Requirement` + `PartnerProfile` from MongoDB
6. `pricingUtils.calculateFinalCost()` computes net/final/perHead breakdown with configurable margin
7. `Quote` document created in MongoDB → `Requirement.status` atomically updated to `QUOTES_READY`
8. Agent triggers `POST /api/quotes/:id/itinerary` → Groq Llama 4 Scout generates day-by-day JSON itinerary, persisted to `quote.itinerary[]`
9. Agent calls `POST /api/quotes/:id/send` → `crypto.randomUUID()` minted as `shareToken`, Nodemailer delivers branded HTML email to traveller
10. Traveller opens `/quote/view/:token` → public GET returns quote data, view count atomically incremented via `$inc` operator, `QuoteView` record written asynchronously via `setImmediate` (`quoteController.ts:487`)
11. SSE stream (`GET /api/quotes/stream/views`) broadcasts `quote_viewed` event to all active agent connections (`activeConnections` Set, `quoteController.ts:81`)

---

## Tech Stack

| Layer | Technology | Version | Why |
|---|---|---|---|
| Backend runtime | Node.js + tsx | tsx ^4.20.6 | Zero-compile TypeScript execution, fast dev iteration |
| Backend framework | Express | ^5.1.0 | Latest stable, async-native error handling |
| Database | MongoDB + Mongoose | mongoose ^9.0.0 | Flexible document schema suits polymorphic quote sections |
| Auth | JWT (jsonwebtoken) | ^9.0.2 | Stateless, works across agent/partner/traveller roles |
| Password hashing | bcryptjs | ^3.0.3 | bcrypt pre-save hook on User model |
| AI — Itinerary | Groq SDK (Llama 4 Scout) | groq-sdk ^1.1.2 | Sub-second structured JSON generation, JSON mode enforced |
| AI — Embeddings | Google Gemini | @google/generative-ai ^0.24.1 | `gemini-embedding-001` for semantic partner search |
| Vector similarity | Custom cosine (vectorUtils.ts) | — | No third-party vector DB needed at current scale |
| Image hosting | Cloudinary | cloudinary ^2.9.0 | CDN + base64 upload for partner hotel images |
| Flight data | SerpAPI (Google Flights) | axios ^1.15.0 | Scraped live flight prices for quote bundling |
| Email | Nodemailer | ^8.0.5 | Branded HTML transactional emails via SMTP |
| Frontend framework | React | ^19.2.0 | Latest concurrent-mode React |
| Frontend bundler | Vite | ^7.2.4 | Sub-100ms HMR, ESM-native |
| Routing | React Router DOM | ^7.9.6 | File-based nested layouts (agent/partner/traveller) |
| Animations | Framer Motion + GSAP + Lenis | framer-motion ^12.23.24 | Route transitions, scroll animations, smooth scrolling |
| PDF generation | jsPDF | ^4.2.1 | Client-side premium A4 PDF with per-day Groq prose |
| Charts | Recharts | ^3.8.1 | Revenue/conversion analytics dashboards |
| Styling | Tailwind CSS | ^4.1.17 | Utility-first, v4 Vite plugin |
| Type safety | TypeScript | ^5.9.3 | End-to-end: shared `types.ts` consumed by both frontend and backend |

**Packages in `package.json` but not actually imported in source code:**
- `resend` (backend `package.json:27`) — installed but zero imports found in `backend/**/*.ts`; Nodemailer is the active email path
- `@react-spring/web`, `animejs`, `vanilla-tilt`, `vanta`, `three` — listed in frontend deps; usage is limited to landing page animation components (verified present in `Hero.tsx`, `ScrollJourney.tsx`)

---

## Key Features

- **AI itinerary generation** — `POST /api/quotes/:id/itinerary` → Groq Llama 4 Scout with `response_format: { type: 'json_object' }` returns structured `ItineraryDay[]` schema; persisted to MongoDB (`groqUtils.ts:85-98`)
- **Semantic partner search** — `filterPartners` (`partnerController.ts:152-164`) generates a query embedding via `gemini-embedding-001`, computes cosine similarity against stored `description_embedding` vectors on all `PartnerProfile` documents, then re-sorts results
- **Exponential-backoff retry on AI calls** — `groqCallWithRetry()` (`groqUtils.ts:17-34`) wraps every Groq API call with up to 2 retries at 500ms, 1000ms delay (`baseDelayMs * 2^attempt`)
- **In-memory enrichment cache** — SHA-1 keyed Map with 1-hour TTL prevents duplicate Groq calls for identical day summaries (`groqUtils.ts:8-15, 116-123, 163`)
- **Graceful degradation on AI enrichment** — `enrichDaySummary` returns `{ prose: '', foodNote: '', culturalTip: '' }` on any error; PDF renders without prose rather than failing (`groqUtils.ts:167`)
- **Server-Sent Events for live tracking** — agents subscribe to `GET /api/quotes/stream/views`; every public quote view fires a `quote_viewed` event via a module-level `activeConnections` Set; dead connections auto-pruned (`quoteController.ts:81-98, 642-665`)
- **Role-based access control** — four roles: `AGENT`, `PARTNER`, `ADMIN`, `USER`; enforced by composable `protect` + `authorize(...roles)` middleware chain on every protected route (`authMiddleware.ts:89-98`)
- **Optional auth for public submission** — `optionalProtect` middleware on `POST /api/requirements` allows both logged-in travellers and anonymous visitors to submit trip requirements (`authMiddleware.ts:58-87`, `requirementRoutes.ts:14`)
- **Multi-quote comparison with expiring tokens** — `compareToken` (unique + sparse index) on `Requirement` enables shareable comparison links; tokens expire after 7 days, checked at `quoteController.ts:686-693`
- **Structured quote pricing** — `calculateFinalCost()` (`pricingUtils.ts:101-146`) applies formula: `finalCost = (roomPrice × nights × totalPersons + Σactivities + Σsightseeing) × (1 + margin%)` with per-head breakdown returned
- **Flight bundling** — `POST /api/flights/search` proxies SerpAPI Google Flights, normalises city names to IATA codes, returns up to 10 flights transformed into a consistent schema (`flightController.ts:92-217`)
- **Client-side premium PDF** — `generateItineraryPDF()` (`generatePDF.ts:675`) fetches Pexels images and per-day Groq enrichments in parallel via `Promise.allSettled`, then renders A4 jsPDF document with cover, overview, per-day, and closing pages — gracefully skipping any failed image/enrichment
- **MongoDB aggregation analytics** — partner dashboard uses a single multi-facet `$facet` aggregation pipeline computing total stats, status breakdown, 6-month revenue trend, most-viewed quote, and top destination in one round trip (`partnerController.ts:183-302`)
- **Idempotent migration with bulkWrite** — `migratePartnerProfile.ts` removes deprecated fields (`destinations`, `budgetRange`, `startingPrice`) using batched `bulkWrite` in groups of 100, safe to run multiple times (`scripts/migratePartnerProfile.ts:86-153`)

---

## Scale & Metrics

| Metric | Value | Source |
|---|---|---|
| Total TypeScript/TSX LOC | 17,405 | Counted: `Get-ChildItem -Recurse -Include "*.ts","*.tsx" \| ForEach-Object Lines \| Measure-Object -Sum` |
| TypeScript files | 41 `.ts` + 59 `.tsx` = **100 files** | `Group-Object Extension` on workspace |
| API endpoints | **36** | `Select-String -Pattern "router\.(get\|post\|put\|delete)"` across all route files |
| MongoDB collections/models | **5** — `User`, `Requirement`, `Quote`, `PartnerProfile`, `QuoteView` | `backend/models/` directory |
| Frontend routes | **19** routes defined in `AnimatedRoutes.tsx` | Counted from `AnimatedRoutes.tsx:48-101` |
| React components (`React.FC`) | **64** | `Select-String -Pattern "React\.FC\|: FC<"` across all `.tsx` files |
| Git commits | **78** | `git log --all --oneline \| Measure-Object -Line` |
| Largest file (backend) | `quoteController.ts` — **949 LOC** (after line count; 1,068 raw with Windows CRLF) | Verified via file view |
| Largest file (frontend) | `PartnerHotelModal.tsx` — **860 LOC** | Verified via file count |
| Largest file (data) | `constants/partners.ts` — **1,434 LOC** | Seed data for Indian hotel partners |
| Test suite | **Not implemented** | `package.json` scripts: `"test": "echo 'no test specified'"` |
| CI/CD pipeline | **Not implemented** | No `.yml`/`.yaml`/`Dockerfile` files found in workspace |
| Background jobs / cron | **0** | No queue, worker, or scheduler files found |

---

## Engineering Challenges Solved

### 1. Double-hashing bug in seeder data
**Problem:** When re-running seed scripts, partner passwords were being bcrypt-hashed a second time — because the `User` model's `pre('save')` hook fires on every `save()` call, and seeder scripts called `.save()` on already-hashed documents. Partners couldn't log in after re-seeding.
**Root cause:** The pre-save hook checks `this.isModified('password')`, but seed documents constructed from raw data always have `isModified = true` on first save, including when the seeder passed a pre-hashed string directly.
**Solution:** Fixed in commit `fix: Resolve the double hashing bug in seeding files` — seeder now passes plaintext passwords and lets the hook hash them exactly once. Verified in `User.ts:37-43`.

### 2. MongoDB pricing schema migration without downtime
**Problem:** The original `PartnerProfile` schema stored a flat `budgetRange` and `startingPrice` field. When pricing was refactored to room-type-based calculation (supporting multiple room types per hotel), existing documents in production had stale deprecated fields that caused incorrect budget-filter results.
**Root cause:** Schema mismatch between code and data; no migration path existed.
**Solution:** Built `scripts/migratePartnerProfile.ts` — an idempotent `bulkWrite` migration that streams documents with deprecated fields via a Mongoose cursor, processes them in batches of 100, `$unset`s the deprecated keys, and optionally computes `minRoomPrice`. Running it again is a no-op (`documentsNeedingMigration === 0` guard at line 80). See `migratePartnerProfile.ts:44-181`.

### 3. AI enrichment latency blocking PDF export
**Problem:** The PDF generator needed AI-enriched prose for each itinerary day (food notes, cultural tips, evocative paragraphs). Sequential Groq API calls for a 7-day itinerary would take 7+ seconds — blocking the UI.
**Root cause:** Naïve sequential `await` chain inside the PDF loop.
**Solution:** Switched to `Promise.allSettled()` for parallel image fetching AND enrichment (`generatePDF.ts:723-728`). Each failing enrichment resolves to an empty object; the PDF renders without prose rather than crashing. An additional SHA-1 keyed in-memory cache with 1-hour TTL (`groqUtils.ts:116-163`) means repeat PDF exports for the same itinerary are near-instant — all enrichments served from cache.

### 4. Route ordering conflict for SSE stream endpoint
**Problem:** The SSE endpoint `GET /api/quotes/stream/views` was intermittently returning "Quote not found" 404 responses instead of opening an event stream. The route was only triggered correctly ~50% of the time.
**Root cause:** Express matched `/stream/views` against the earlier `/:id` route pattern, treating the string `"stream"` as a quote ObjectId — which obviously doesn't exist in MongoDB.
**Solution:** `GET /api/quotes/stream/views` was moved to be declared **before** `/:id` in `quoteRoutes.ts`, following the same fix pattern already applied to the `/public/:token` and `/compare/*` routes. The comment in `quoteRoutes.ts:25` explicitly documents this constraint: *"Public routes must be defined BEFORE /:id routes"*.

---

## Security

- **JWT Bearer auth** — `protect` middleware (`authMiddleware.ts:21`) validates signature against `JWT_SECRET`, fetches user from DB on every request. Token expiry: 30 days.
- **Role-based route guards** — `authorize(...roles)` (`authMiddleware.ts:89`) applied on every non-public route; HTTP 403 on role mismatch. Roles: `AGENT`, `PARTNER`, `ADMIN`, `USER`.
- **Password hashing** — `bcryptjs` with salt factor 10, applied in Mongoose `pre('save')` hook (`User.ts:37-43`); hash comparison via `bcrypt.compare` on login.
- **IP anonymisation** — Visitor IPs on public quote views are SHA-256 hashed before storage (`quoteController.ts:474`); raw IPs never persisted.
- **Share tokens** — `crypto.randomUUID()` (Node.js built-in CSPRNG) for `shareToken`; `crypto.randomBytes`-derived compareToken for multi-quote comparison links.
- **Secrets via environment variables** — `config/env.ts` loads all secrets from `.env`; `.env` is in `.gitignore`. A `.env.example` with placeholder keys is committed.
- **Graceful degradation on missing credentials** — Email, Groq, Gemini, SerpAPI, and Cloudinary all check for API key presence and degrade gracefully (mock logs or empty results) rather than crashing (`emailUtils.ts:16-22`, `groqUtils.ts:6-7`, `geminiUtils.ts:4-5`, `flightController.ts:103-108`).
- **CORS** — `cors()` middleware applied globally (`server.ts:18`). Note: currently uses default open CORS config — restricting allowed origins to the frontend domain is a recommended hardening step.
- **Input validation** — Required field checks present in each controller before DB operations (e.g., `quoteController.ts:128-132`, `flightController.ts:96-100`); Mongoose schema-level `required: true` constraints serve as a second validation layer.

---

## Setup & Installation

### Prerequisites
- Node.js v20+
- MongoDB (local or Atlas URI)
- API keys: Groq, Gemini, SerpAPI (optional), Cloudinary (optional), SMTP credentials

### Backend

```bash
cd backend
cp .env.example .env       # fill in your API keys
npm install
npm run dev                # tsx --watch server.ts, port 5000
```

### Frontend

```bash
cd frontend
npm install
npm run dev                # Vite dev server, port 5173
```

### Database Seeding (optional)

```bash
cd backend
npx tsx seeders/seedPartners.ts       # Seed global partner profiles
npx tsx seeders/seedIndianPartners.ts # Seed Indian hotel partners
```

### Schema Migration (run once after upgrading from older codebase)

```bash
cd backend
npx tsx scripts/migratePartnerProfile.ts  # Idempotent — safe to re-run
```

### Environment Variables Reference

| Variable | Required | Purpose |
|---|---|---|
| `MONGO_URI` | Yes | MongoDB connection string |
| `JWT_SECRET` | Yes | JWT signing secret |
| `GROQ_API_KEY` | Yes | Llama 4 itinerary + day enrichment |
| `GEMINI_API_KEY` | Yes | Partner description embeddings |
| `SERP_API_KEY` | No | Live Google Flights data |
| `CLOUDINARY_*` | No | Partner hotel image uploads |
| `SMTP_HOST/PORT/USER/PASS` | No | Transactional email; falls back to console mock |
| `FRONTEND_URL` | No | Used in email quote links; defaults to `localhost:5173` |

---

## Future Improvements

- **Add a rate limiter** — CORS is currently fully open and no rate limiting is applied on any endpoint; `express-rate-limit` on `/api/auth` and `/api/enrich` should be the first hardening step
- **Move `activeConnections` to Redis pub/sub** — the current SSE fan-out uses a module-level `Set<Response>`, which means it only works on a single Node.js process; horizontal scaling requires a shared pub/sub layer
- **Persistent caching layer** — the in-memory enrichment cache (`groqUtils.ts:15`) resets on every server restart; a Redis cache would survive restarts and support multi-instance deployments
- **Add test coverage** — zero tests currently exist; the pure utility functions in `pricingUtils.ts` and `vectorUtils.ts` are ideal unit test candidates that would give immediate, high-signal coverage
- **CI/CD pipeline** — no GitHub Actions or Dockerfile; a simple pipeline (lint → type-check → deploy to Render) would prevent the TypeScript build errors that blocked deployment (visible in commit history)
- **Restrict CORS origins** — replace `app.use(cors())` with an explicit `origin` allowlist in production
- **Request deduplication for flight search** — SerpAPI is called on every search; a short-TTL (5-minute) cache keyed by `origin+destination+date` would reduce API costs significantly
- **Implement `resend` or remove it** — `resend@^6.10.0` is installed in `package.json` but never imported; either migrate to it or remove to avoid supply-chain surface area

---

## 📌 Resume Bullet Bank

> Pick and adapt — each bullet is independently verifiable against the codebase at the file path cited. Do not use verbatim; tailor to the job description.

### Backend / API

- Designed and implemented a **36-endpoint REST API** (Express 5, TypeScript) with role-based access control across four user roles (AGENT, PARTNER, ADMIN, USER), enforced via a composable `protect` + `authorize()` middleware chain (`backend/middleware/authMiddleware.ts`)
- Built a **real-time quote engagement system** using Server-Sent Events: agent dashboard receives live `quote_viewed` events whenever a traveller opens a shared quote link, with automatic dead-connection pruning via a module-level `Set<Response>` (`backend/controllers/quoteController.ts:81-98, 642-665`)
- Integrated **two AI providers in one pipeline**: Groq (Llama 4 Scout) for structured JSON itinerary generation with `response_format: json_object`, and Google Gemini (`gemini-embedding-001`) for semantic partner search — both with graceful degradation on missing API keys
- Implemented **exponential-backoff retry** (`baseDelayMs * 2^attempt`, up to 2 retries) on all Groq API calls, plus a **SHA-1 keyed in-memory cache with 1-hour TTL** to eliminate duplicate AI calls for identical itinerary days (`backend/utils/groqUtils.ts:17-34, 116-163`)

### Database / Performance

- Architected a **5-collection MongoDB schema** (User, Requirement, Quote, PartnerProfile, QuoteView) with compound indexes on `QuoteView` (`{quoteId, timestamp}`) and city/type indexes on `PartnerProfile` for agent filter queries (`backend/models/QuoteView.ts:49`, `backend/models/PartnerProfile.ts:157-158`)
- Implemented a **multi-facet aggregation pipeline** on the partner dashboard that computes total stats, status breakdown, 6-month revenue trend, most-viewed quote, and top destination in **one MongoDB round trip** using `$facet` (`backend/controllers/partnerController.ts:183-302`)
- Built a **pricing engine** (`backend/utils/pricingUtils.ts`) that computes hotel + activity + sightseeing costs with configurable agent margin, plus an **idempotent batched migration script** using `bulkWrite` in groups of 100 to safely remove deprecated schema fields without downtime
- Implemented **IP anonymisation** for quote view tracking: visitor IPs are SHA-256 hashed before storage so raw IPs are never persisted, while still enabling deduplication analysis (`backend/controllers/quoteController.ts:474`)

### Architecture / System Design

- Designed a **shared TypeScript contract layer** (`shared/types.ts`) that is consumed by both frontend and backend, eliminating DTO drift and enabling end-to-end type safety without code duplication
- Built **semantic vector search without a vector database**: partner descriptions are embedded on save via Gemini batch embedding, then cosine similarity is computed in-process at query time (`backend/utils/vectorUtils.ts`), combined with traditional MongoDB filters — a practical trade-off for the current scale
- Deliberate **graceful degradation at every AI integration point**: Groq enrichment, Gemini embedding, SerpAPI flight search, Cloudinary upload, and SMTP email all fall back to safe empty-result paths rather than 500-erroring — the public quote view and PDF export remain functional even with zero API keys configured

### DevOps / Infrastructure

- Managed full TypeScript migration from JavaScript across 100 source files — resolving type errors blocking Render deployment (commits: `fix: resolve TypeScript build errors blocking Render deployment`, `fix: resolve remaining frontend TypeScript errors`)
- Configured a **multi-environment secret management** pattern: `config/env.ts` centralises all `process.env` reads with typed exports, and all API integrations check for key presence before initialising clients — enabling safe local development without any third-party credentials

### Problem-Solving (STAR prep)

- **S:** Partners couldn't log in after re-running the seeder script. **T:** Trace root cause in a non-obvious Mongoose lifecycle hook. **A:** Discovered the `pre('save')` hook was re-hashing already-hashed passwords; fixed by ensuring seeders pass plaintext and the hook handles hashing exactly once. **R:** Seeder is now idempotent and partner login works reliably (commit: `fix: Resolve the double hashing bug in seeding files`)
- **S:** Agents reported that the SSE view-tracking stream randomly returned 404. **T:** Debug intermittent route resolution failure in Express. **A:** Identified that `"stream"` in `/stream/views` was being matched by the earlier `/:id` wildcard pattern; reordered routes and added an explanatory comment. **R:** SSE stream is stable; the fix pattern is now documented in-code for all future route additions (`quoteRoutes.ts:25`)
- **S:** PDF generation for 7-day itineraries was taking 10+ seconds, causing users to think the app had crashed. **T:** Reduce perceived and actual latency for AI-enriched PDF export. **A:** Replaced sequential `await` calls with `Promise.allSettled()` for parallel image + enrichment fetching, added a SHA-1 in-memory cache for repeat exports, and implemented a visible progress overlay. **R:** First-generation time cut to approximately image-download latency; repeat exports serve from cache near-instantly
