# VoyageGen — AI-Powered B2B Travel Quote Management Platform

> A 360° technical X-ray of the codebase, written so the developer who built it can answer **any** interview question — from "walk me through your architecture" to "why `$facet` instead of multiple aggregations" to "what happens if a JWT expires mid-request."

---

# SECTION 1 — PROJECT IDENTITY

## 1.1 Project Name & One-Line Description

**VoyageGen** — a full-stack, multi-role travel platform that automates the entire B2B travel-quotation lifecycle, from requirement intake to AI-generated itineraries and branded PDF delivery.

## 1.2 Elevator Pitch (30 seconds)

VoyageGen is a TypeScript MERN application that digitizes how travel agencies turn a customer's trip request into a sellable, costed quotation. A traveler submits a requirement, an agent discovers matching hotel/DMC partners using **Gemini vector-embedding semantic search**, auto-generates an itemized quote with a deterministic pricing engine, enriches it with a **Groq Llama-4 day-by-day itinerary**, and ships a tracked public link to the traveler — who can compare multiple quotes side-by-side, accept one (which auto-declines the rest), and download a luxury multi-page PDF. It is built for boutique travel agents who today do this manually across spreadsheets, email, and phone calls.

## 1.3 Problem Statement

**The pain point:** Building a custom travel quotation is labor-intensive. An agent manually contacts hotels, calculates per-head costs with margins, writes an itinerary by hand, formats a document, emails it, then chases the customer for a decision — with zero visibility into whether the customer even opened it.

**How VoyageGen solves it:**
- **Requirement intake** is a structured form (public, no login needed) writing to a typed Mongoose schema.
- **Partner discovery** combines hard filters (city, type, star, budget) with **AI semantic ranking** (cosine similarity over Gemini embeddings) so a query like *"romantic overwater villa with private pool"* surfaces the right resorts.
- **Quote generation** runs a single deterministic pricing formula (`roomPrice × nights × person-weight + activities + sightseeing + flight`, then a margin) — reproducible and auditable.
- **Itinerary generation** uses Groq's Llama-4-Scout with a strict JSON schema (`response_format: json_object`) for structured, parseable output.
- **Engagement tracking** records every public view (count, first-view timestamp, duration, hashed IP, per-section dwell) and streams views live to the agent via **Server-Sent Events**.
- **Decision capture** lets the traveler accept/decline publicly; acceptance is **transactional in spirit** — it accepts one quote and bulk-declines siblings via `updateMany`.
- **Delivery** is a branded HTML email (Nodemailer/SMTP) plus a premium client-side **jsPDF** itinerary with Pexels imagery and AI-written prose.

## 1.4 Core Features (complete)

1. Multi-role auth (USER/Traveler, AGENT, PARTNER, ADMIN) — JWT, 30-day expiry.
2. Public requirement submission (no auth) with optional auth attribution (`optionalProtect`).
3. Authenticated traveler portal (dashboard, my-quotes, plan-journey).
4. Agent dashboard: requirements list, status badges.
5. **AI semantic partner search** — Gemini `gemini-embedding-001` + in-memory cosine similarity ranking.
6. Traditional partner filtering — city/country regex, type, star ≥ N, room-price budget filter.
7. Deterministic quote generation from partner room types, activities, sightseeing, optional flight.
8. **Room-based pricing engine** (`pricingUtils.ts`) with person-weighting (children = 0.5 adult) and configurable margin.
9. **Flight search** via SerpAPI (Google Flights), with city→IATA mapping and class codes.
10. Quote editor (sections, costs, status transitions DRAFT→READY→SENT_TO_USER→ACCEPTED/DECLINED).
11. **AI itinerary generation** via Groq Llama-4-Scout (strict JSON schema).
12. **Per-day itinerary enrichment** (`/api/enrich/day`) with prose/food/culture, idempotency cache + exponential-backoff retry + graceful fallback.
13. Premium multi-page **PDF export** (jsPDF) — cover, overview, per-day pages, closing; Pexels images cover-cropped on canvas; parallel image + enrichment fetch.
14. Public quote view by `shareToken` (crypto UUID) with **view analytics**.
15. **Real-time view streaming** to agents via SSE (`/api/quotes/stream/views`).
16. **Multi-quote comparison** by `compareToken` (crypto 32-byte hex, 7-day expiry) with computed insights (cheapest, highest-rated, most activities, best value, price range).
17. Public accept-with-auto-decline-siblings flow + double-acceptance guard (409).
18. Branded transactional email (Nodemailer SMTP) with console-mock fallback.
19. Partner profile CRUD with **automatic embedding regeneration** on every update.
20. Partner image upload to **Cloudinary** (base64 → secure URL) for hotel + sightseeing galleries.
21. **Partner analytics dashboard** — `$facet` aggregation (totals, status breakdown, 6-month trend, recent activity, most-viewed, top destination) + heuristic suggestions.
22. **Agent analytics** — conversion funnel, revenue/profit (`final − net`), top destinations via `$lookup`, 30-day trend, avg response time (`viewedAt − createdAt`).
23. Paginated partner quotes feed with engagement levels (High/Medium/Low by view count).
24. Landing page: Vanta.js Three.js clouds, GSAP ScrollTrigger, Lenis smooth scroll, Framer Motion page transitions.
25. Recharts-powered analytics charts on dashboards.
26. Seed scripts for 40+ luxury partners (Indian + international) with batch embeddings.
27. Shared DTO contract (`shared/types.ts`) imported by both frontend and backend.

## 1.5 What Makes It Technically Interesting

1. **Semantic search without a vector DB** — embeddings stored as `[Number]` arrays; cosine similarity computed in Node. Honest, pragmatic, and a perfect springboard to discuss `$vectorSearch`/Atlas scaling.
2. **Two AI providers chosen by task shape** — Gemini for *deterministic structural* embeddings, Groq Llama-4 for *creative* generation. Plus production patterns around the LLM: strict JSON mode, idempotency cache keyed by SHA-1, exponential-backoff retry, and graceful degradation to empty strings so the PDF never breaks.
3. **Real-time engagement analytics** — non-blocking view recording (`setImmediate`), atomic `$inc`/`$set` view counters, SHA-256 IP hashing for privacy, and SSE fan-out to a live `Set<Response>` of agent connections.
4. **Aggregation-pipeline mastery** — `$facet` to compute six dashboards in one round-trip, `$lookup`+`$unwind` to join requirements, `$switch`/`$cond` for derived fields, `$dateToString` for time-series.
5. **A genuinely premium PDF generator** — hand-laid-out jsPDF with design tokens, canvas cover-crop to kill aspect-ratio stretch, `Promise.allSettled` parallelism for images + AI enrichment, and a live progress overlay.

---

# SECTION 2 — SYSTEM ARCHITECTURE

## 2.1 High-Level Architecture Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                          CLIENT (Browser SPA — Vite + React 19)                │
│                                                                                │
│  Public            Traveler         Agent Portal        Partner Portal         │
│  ─────────         ──────────       ──────────────      ───────────────        │
│  LandingPage       Dashboard        Dashboard           Dashboard              │
│  Login/Signup      MyQuotes         RequirementDetails  Inventory              │
│  PlanJourney       PlanJourney      QuoteEditor (+PDF)  Profile                │
│  PublicQuoteView   ─────────        QuotesList          Quotes (paginated)     │
│  QuoteComparePage                   Analytics (Recharts) ───────────           │
│  QuoteAccepted                      ◄═══ SSE live views                        │
│                                                                                │
│  AuthContext (JWT in localStorage)  ·  ProtectedRoute (role gate)              │
└───────────────┬────────────────────────────────────────────────────┬─────────┘
                │ Axios / fetch  (JSON + Authorization: Bearer <JWT>)  │ SSE stream
                ▼                                                      ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                       SERVER (Express 5 + TypeScript, tsx)                      │
│                                                                                │
│  Global middleware:   cors()  →  express.json()                                │
│                                                                                │
│  Route layer            Auth middleware             Controller layer           │
│  ───────────            ───────────────             ────────────────           │
│  /api/auth              protect                      authController             │
│  /api/requirements      optionalProtect             requirementController      │
│  /api/partners          authorize(...roles)         partnerController          │
│  /api/quotes                                         quoteController            │
│  /api/analytics                                      analyticsController        │
│  /api/flights                                        flightController           │
│  /api/enrich                                         (inline) → groqUtils       │
│                                                                                │
│  Utility / service layer                                                       │
│  ───────────────────────                                                       │
│  geminiUtils (embeddings)   groqUtils (LLM + enrich cache/retry)               │
│  vectorUtils (cosine sim)   pricingUtils (cost engine)                         │
│  emailUtils (Nodemailer)    cloudinary (image upload)  errorHandler            │
└──────┬──────────────────────────────┬─────────────────────────┬───────────────┘
       │ Mongoose ODM                  │ HTTPS (axios/SDK)        │ SMTP
       ▼                               ▼                          ▼
┌────────────────────┐   ┌──────────────────────────────┐   ┌──────────────────┐
│   MongoDB Atlas    │   │  External APIs               │   │  SMTP (Gmail)    │
│  users             │   │  Google Gemini (embeddings)  │   │  Nodemailer      │
│  requirements      │   │  Groq Llama-4 (itinerary)    │   └──────────────────┘
│  quotes            │   │  SerpAPI (Google Flights)    │
│  quoteviews        │   │  Cloudinary (image CDN)      │
│  partnerprofiles   │   │  Pexels (frontend images)    │
└────────────────────┘   └──────────────────────────────┘
```

Arrows: client→server carries JSON + `Authorization: Bearer <JWT>`; server→Mongo carries Mongoose queries/aggregations; server→external carries HTTPS API calls; server→client SSE carries `text/event-stream` `quote_viewed` events.

## 2.2 Architectural Pattern Analysis

- **Pattern:** Classic **layered MVC** on the backend — `routes/` (URL→handler map) → `middleware/` (cross-cutting auth) → `controllers/` (orchestration + business logic) → `models/` (Mongoose schemas) → `utils/` (pure-ish services). There is **no separate repository/service class layer**; controllers talk to Mongoose directly, with reusable logic factored into `utils/` (pricing, vector, email, AI).
- **Consistency:** Highly consistent across all seven route groups. Every controller function follows `(req, res) => { try { …; res.json() } catch { handleError() } }`.
- **Where it bends:** `quoteController.ts` is a "fat controller" (~1000 lines) holding comparison transforms and insight math inline; the `/api/enrich/day` route puts logic in the route file rather than a controller. Both are pragmatic, not principled.
- **Layer boundaries:** Routes know *nothing* about Mongoose (only which controller + which roles). Controllers know about models + utils but not about HTTP transport details beyond `req`/`res`. Utils are transport-agnostic and reusable (e.g., `pricingUtils` is pure functions; `errorHandler` is the one util that touches `res`).

## 2.3 Request Lifecycle (general)

1. Browser issues an Axios/fetch call to `${VITE_API_URL}/api/...` with `Authorization: Bearer <JWT>` (for protected calls).
2. Express applies global middleware: `cors()` (permissive) then `express.json()` (parses body → `req.body`).
3. Router matches the path; **route ordering matters** (e.g., `/public/...` and `/compare/...` are declared before `/:id` so static segments aren't captured as IDs).
4. `protect` (or `optionalProtect`) runs: extracts the Bearer token (or `?token=` query for SSE/links), `jwt.verify()`s it, loads the user `select('-password')`, attaches `req.user`.
5. `authorize(...roles)` checks `req.user.role` against the whitelist; 403 if not allowed.
6. Controller destructures `req.body`/`req.params`/`req.query`, validates required fields manually, calls Mongoose models and `utils/`.
7. Mongoose executes the query/aggregation against Atlas; `.populate()` hydrates refs.
8. Controller shapes the response (transforms, computed fields) and `res.json()`s it (`201` for creates, `200` default, `202` for partial success like "sent but email failed").
9. Any thrown error lands in the controller's `catch` → `handleError(res, error, msg)` → `console.error` + `500 { message }`. (There is no global Express error middleware.)

## 2.4 Design Patterns Identified

| Pattern | Where | Why | How |
|---|---|---|---|
| **Middleware chain** | `server.ts`, every route | Cross-cutting auth/parsing without repetition | `app.use(cors())`, `app.use(express.json())`, per-route `protect, authorize(...)` |
| **Strategy-ish auth guards** | `authMiddleware.ts` | Public vs optional-auth vs strict vs role-gated | `protect`, `optionalProtect`, `authorize(...roles)` factory (closure over roles) |
| **Factory (closure)** | `authorize`, `generateToken` | Parameterized middleware/util | `authorize` returns a middleware bound to the role list |
| **Singleton clients** | `geminiUtils`, `groqUtils`, `cloudinary` | One configured client per process, null-guarded if key missing | `const groq = GROQ_API_KEY ? new Groq(...) : null` |
| **Repository-via-model** | all controllers | Simplicity over ceremony | controllers call `Quote.find()` etc. directly |
| **Pure utility module** | `pricingUtils`, `vectorUtils` | Testable, side-effect-free math | exported pure functions |
| **Idempotency cache + retry** | `groqUtils.enrichDaySummary` | LLM calls are slow/flaky/$$ | `Map` keyed by SHA-1, 1h TTL, exponential backoff |
| **Observer / pub-sub (SSE)** | `quoteController` | Push live view events to agents | `Set<Response>` of connections, `connection.write('data: …')` |
| **Graceful degradation** | gemini/groq/email/flights/pexels | Missing key ≠ crash | return `[]`/empty/console-mock |
| **Context Provider + Route Guard** | `AuthContext`, `ProtectedRoute` | Global auth state + declarative access control | React Context + conditional render |
| **Layout composition** | `AgentLayout`/`PartnerLayout`/`TravelerLayout` | Shared shell + nested routing | React Router `<Outlet/>` |
| **Shared DTO contract** | `shared/types.ts` | One source of truth for both ends | relative imports; `tsconfig rootDir: "../"` |

---

# SECTION 3 — TECH STACK DEEP DIVE

| Technology | Version | Role | Why over alternatives | Trade-offs |
|---|---|---|---|---|
| Express | 5.1.0 | REST framework | Ubiquitous, minimal; Express 5 adds async error propagation | No built-in validation/structure; you wire everything |
| TypeScript | 5.9.3 | Type safety both ends | Shared DTOs, compile-time safety vs JS | Build step; many `any` escapes remain |
| tsx | 4.20.6 | TS execution + watch | Zero-config run of `.ts`; faster DX than `ts-node` | Dev tool; prod still needs `tsc` build |
| Mongoose | 9.0.0 | MongoDB ODM | Schemas, hooks, populate, aggregation helpers vs raw driver/Prisma | Heavier than driver; schema drift risk with `any` casts |
| jsonwebtoken | 9.0.2 | Auth tokens | Stateless auth vs sessions/OAuth | No revocation; long 30-day expiry |
| bcryptjs | 3.0.3 | Password hashing | Pure-JS bcrypt (no native build) vs argon2/bcrypt | Slower than native; cost 10 is fine for now |
| @google/generative-ai | 0.24.1 | Gemini embeddings | First-class embedding API vs OpenAI/Cohere | Vendor lock; dimension fixed by model |
| groq-sdk | 1.1.2 | Llama-4 LLM | Very fast inference + JSON mode vs OpenAI | Newer ecosystem; model availability |
| axios | 1.15.0 (BE) / 1.13.2 (FE) | HTTP client | Interceptors, defaults vs fetch | Extra dep where fetch suffices |
| cloudinary | 2.9.0 | Image CDN/upload | Managed transforms/hosting vs S3+self | Vendor; base64 upload payload size |
| nodemailer | 8.0.5 | SMTP email | Standard transactional email vs Resend/SES | SMTP creds management; deliverability |
| resend | 6.10.0 | (installed) email API | Alternative to SMTP | Currently unused in code path |
| cors | 2.8.5 | CORS | Standard | Configured wide-open (`cors()`) |
| dotenv | 17.2.3 | Env loading | Standard 12-factor config | Secrets must stay out of git |
| React | 19.2.0 | UI | Latest concurrent features | Bleeding edge |
| Vite | 7.2.4 | Build/dev server | Fast HMR vs CRA/webpack | — |
| TailwindCSS | 4.x | Styling | Utility-first speed | Verbose class strings |
| Framer Motion | 12.x | Page transitions | `AnimatePresence` declarative anims | Bundle size |
| GSAP | 3.13 | Scroll animations | ScrollTrigger power | Imperative; cleanup needed |
| Three.js + Vanta | 0.134 / 0.5.24 | 3D cloud hero | Turnkey animated bg | Heavy; pinned old three for Vanta compat |
| Lenis | 1.3.15 | Smooth scroll | Lightweight inertia scroll | Disabled in portals to avoid conflicts |
| recharts | 3.8.1 | Charts | React-native charts for analytics | — |
| react-router-dom | 7.9.6 | Routing | Nested routes + layouts | — |
| react-hot-toast | 2.6 | Toasts | Tiny, ergonomic | — |
| jsPDF | 4.2.1 | PDF generation | Pure-client PDF, immediate download | Manual layout math |
| html2canvas | 1.4.1 | (installed) | DOM→canvas | **Unused** — dead dep |

### Major libraries — how they're used *here*

- **Express 5:** mounted in `server.ts`; only two global middlewares (`cors`, `json`). Express 5's promise-rejection handling is *not* leaned on — controllers self-catch. At 10×: add `helmet`, `express-rate-limit`, compression, a global error handler, and structured request logging.
- **Mongoose:** five models, all extending shared DTOs via `interface IX extends Omit<SharedX, ...>, Document`. Uses `pre('save')` hashing, instance methods (`matchPassword`), `unique`+`sparse` indexes (tokens), compound indexes (`quoteviews`), and heavy aggregation (`$facet`, `$lookup`). At 10×: introduce `lean()` everywhere read-only (already partially done), Atlas Vector Search, and pagination on all list endpoints.
- **jsonwebtoken:** `generateToken(id)` signs `{ id }` with HS256 (default) and `expiresIn: '30d'`. `protect` verifies and re-loads the user each request (so deleted users are rejected). No refresh token.
- **Gemini vs Groq:** deliberately split — embeddings need determinism and a fixed vector space (Gemini `gemini-embedding-001`); itineraries need creativity + structure (Groq `meta-llama/llama-4-scout-17b-16e-instruct`, `temperature 0.8`, `response_format json_object`).
- **bcryptjs:** salt rounds 10 in the User `pre('save')` hook; comparison in `matchPassword`. Hashing centralized in the model so no controller can accidentally store plaintext.

---

# SECTION 4 — PROJECT STRUCTURE

## 4.1 Root-level files

| File | What / why | If deleted |
|---|---|---|
| `README.md` | This document | Lose onboarding/interview prep |
| `SUGGESTIONS.md` | Improvement notes | Lose backlog notes |
| `.gitignore` | Ignore rules (note: **does not** exclude `.env` at root) | Risk committing artifacts |
| `shared/types.ts` | **Single source of truth DTOs** imported by both ends | Type contract breaks on both sides; build fails |
| `backend/` | Express API | No server |
| `frontend/` | React SPA | No UI |

## 4.2 Folder breakdown

### `shared/`
- **Owns:** cross-cutting TypeScript interfaces (`User`, `Requirement`, `Quote`, `QuoteSection`, `QuoteCosts`, `ItineraryDay`, `Flight`, `PartnerProfile`, landing-page types, `ApiError`).
- **Does NOT own:** Mongoose-specific types (those live in models and `Omit` the shared `_id`).
- **Why separate:** one definition consumed by both ends → no contract drift. Wired via `backend/tsconfig.json rootDir: "../"` and `frontend/src/types/index.ts` re-export.

### `backend/config/`
- `env.ts` — centralizes `process.env` reads behind named exports with defaults; calls `dotenv.config()` with an explicit path. Importing this anywhere guarantees env is loaded.

### `backend/constants/`
- `partners.ts` — 40+ hardcoded luxury partner seed objects (rooms, activities, sightseeing, contacts, images). Consumed by seeders.

### `backend/controllers/`
- Orchestration + business logic for auth, requirements, quotes, partners, analytics, flights. Imports models + utils; never imports routes.

### `backend/middleware/`
- `authMiddleware.ts` — `protect`, `optionalProtect`, `authorize`. The security spine.

### `backend/models/`
- Mongoose schemas: `User`, `Requirement`, `Quote`, `QuoteView`, `PartnerProfile`. (Note: `PartnerInventory` referenced in old README/comments is **commented out**; inventory now lives embedded in `PartnerProfile.roomTypes/activities/sightSeeings`.)

### `backend/routes/`
- One router per domain; mounts middleware + maps to controllers. Imported by `server.ts`.

### `backend/seeders/` & `backend/scripts/`
- `seedIndianPartners.ts`, `seedPartners.ts` — create partner users + profiles with batch embeddings. `migratePartnerProfile.ts` — schema migration helper.

### `backend/types/`
- `express.d.ts` — augments `Express.Request` with `user?: IUser`.

### `backend/utils/`
- Stateless-ish services: `geminiUtils`, `groqUtils`, `vectorUtils`, `pricingUtils`, `emailUtils`, `cloudinary`, `errorHandler`.

### `frontend/src/`
- `context/` (AuthContext), `components/` (40+ landing + portal + agent sub-components), `pages/` (public/agent/partner/traveler), `layouts/` (portal shells), `utils/` (PDF, Pexels, visuals, quote PDF), `data/` (static destinations), `types/`.

---

# SECTION 5 — FILE-BY-FILE AUDIT (BACKEND, COMPLETE)

> Backend is the interview gold, so every backend file gets a full block. Frontend is summarized in Section 5B.

### `backend/server.ts`
**Purpose:** Express app bootstrap — middleware, DB connect, route mounting, listen.
**Why separate:** single composition root.
**Imports:** express, mongoose, cors, `PORT`/`MONGO_URI` from config, all seven routers.
**Logic:** `app.use(cors())` (wide open) → `app.use(express.json())` → `mongoose.connect(MONGO_URI)` (logs success/failure, **does not exit on failure** — server still listens) → mounts `/api/auth|requirements|partners|quotes|analytics|flights|enrich` → `app.listen(PORT)`.
**Interview insight:** Mongo connection failure only logs; the process keeps running and every DB call will then reject — a deliberate talking point (you'd add `process.exit(1)` or retry/backoff in prod).

### `backend/config/env.ts`
**Purpose:** Centralized, typed env access with defaults.
**Logic:** `dotenv.config({ path: path.resolve(__dirname, '../.env') })` then `export const X = process.env.X || default`. `JWT_SECRET` has **no default** (intentionally — signing must fail loudly if unset).
**Interview insight:** Explicit path resolution means it works regardless of CWD when run via tsx.

### `backend/utils/errorHandler.ts`
**Purpose:** Uniform 500 responses.
**Signature:** `handleError(res: Response, error: unknown, message = 'Server Error')`.
**Logic:** `console.error(message, error)`; narrows `error instanceof Error ? error.message : 'Unknown error occurred'`; `res.status(500).json({ message })`.
**Interview insight:** It always returns 500 — domain errors (404/400/409) are handled inline in controllers *before* the catch. A real improvement: a custom `AppError` with `statusCode` + a global error middleware.

### `backend/utils/vectorUtils.ts`
**Purpose:** Cosine similarity for semantic ranking.
**Signature:** `cosineSimilarity(vecA: number[], vecB: number[]): number`.
**Logic:** guards mismatched/empty vectors → 0; single pass computing dot product + both norms; returns `dot / (‖A‖‖B‖)`; guards zero-norm → 0.
**Interview insight:** O(n) per comparison, O(n·m) for m partners. Fine for hundreds; replace with Atlas `$vectorSearch` (HNSW index) at scale.

### `backend/utils/geminiUtils.ts`
**Purpose:** Generate text embeddings (single + batch).
**Functions:**
- `generateEmbedding(text): Promise<number[]>` — null-guards missing key (warns, returns `[]`); uses `gemini-embedding-001`; returns `result.embedding.values`; on error returns `[]`.
- `generateEmbeddingsBatch(texts): Promise<number[][]>` — `batchEmbedContents` for seeding; maps to `[]` per item on failure.
**Side effects:** network I/O.
**Interview insight:** Returning `[]` instead of throwing is the graceful-degradation choice — search still works, it just won't semantically rank. `cosineSimilarity` returns 0 for empty vectors, so partners without embeddings sink to the bottom.

### `backend/utils/groqUtils.ts`
**Purpose:** LLM itinerary generation + per-day enrichment with production hardening.
**Functions:**
- `generateItinerary(destination, duration, tripType, adults, children, hotelName, sightseeing[], activities[], description): Promise<ItineraryDay[]>` — strict system prompt forcing exact JSON schema; `response_format: json_object`, `temperature 0.8`, `max_tokens 4096`; parses `parsed.days`. Throws if `GROQ_API_KEY` missing.
- `enrichDaySummary(destination, dayTitle, activities[], highlight): Promise<{prose,foodNote,culturalTip}>` — **idempotency cache** (`Map` keyed by SHA-1 of `destination::title::first-2-activities`, 1h TTL) + `groqCallWithRetry` (max 2 retries, `baseDelay·2^attempt` backoff) + **graceful fallback** to empty strings.
- `groqCallWithRetry<T>(fn, maxRetries, baseDelayMs)` — generic exponential-backoff wrapper.
**Interview insight:** Three production patterns in one file — *idempotency* (don't re-pay for the same day), *resilience* (retry transient 5xx/429), *degradation* (PDF still renders if Groq is down).

### `backend/utils/pricingUtils.ts`
**Purpose:** The deterministic cost engine. Pure functions, no side effects.
**Key function — `calculateFinalCost(params): FinalCostResult`:**
```
totalPersons = adults + 0.5 * children
baseCost     = roomPrice * totalDays * totalPersons
activitiesCost = Σ(activity.price * totalPersons)
sightseeingCost = Σ(sight.entryFee * totalPersons)
netCost  = base + activities + sightseeing
finalCost = netCost * (1 + margin/100)
perHead  = finalCost / adults
```
**Helpers:** `getMinRoomPrice` (budget filter), `getRoomPriceByName` (with first-room fallback), `findActivitiesByNames`/`findSightseeingsByNames` (resolve selected names → priced objects), `calculateBaseCost`/`calculateActivityCost`.
**Interview insight:** Children weighted at 0.5 is a domain rule. `perHead` divides by *adults only* — intentional pricing convention. Pure functions = trivially unit-testable (and a great "what would you test first?" answer).

### `backend/utils/emailUtils.ts`
**Purpose:** Send the branded quote email via Nodemailer SMTP.
**Signature:** `sendQuoteEmail(toEmail, toName, quoteUrl, destination): Promise<boolean>`.
**Logic:** if `SMTP_USER/PASS` missing → console-mock + return `true`; else create transporter (`secure` = port 465), send a full inline-styled dark-theme HTML email; return `true`/`false` on success/failure.
**Interview insight:** Returns a boolean rather than throwing, so the send-quote controller can respond `202` ("marked sent, email failed") instead of `500` — decoupling business state from delivery state.

### `backend/utils/cloudinary.ts`
**Purpose:** Upload base64 images to Cloudinary.
**Signature:** `uploadBase64Image(base64Str): Promise<string>` → `secure_url`. Configures the SDK at import with cloud name/key/secret. Throws on failure (caller catches).
**Interview insight:** This one *throws* (unlike email/AI) because an image upload that silently fails would corrupt the gallery state.

### `backend/models/User.ts`
**Purpose:** Auth identity.
**Fields:** `name*`, `email*` (unique), `password*` (hashed), `role` (enum AGENT/PARTNER/ADMIN/USER, default AGENT), `companyName?`, `destinations?[]`, timestamps.
**Hooks:** `pre('save')` — bcrypt hash *only if* `isModified('password')` (so profile updates don't re-hash).
**Methods:** `matchPassword(entered)` → `bcrypt.compare`.
**Interview insight:** `default: 'AGENT'` means a signup without an explicit role becomes an agent — a subtle authorization footgun worth flagging.

### `backend/models/Requirement.ts`
**Purpose:** Traveler trip request.
**Fields:** `userId?` (ref User, optional — supports anonymous submission), `destination*`, `tripType*`, `budget*`, `startDate?`, `duration?`, `pax{adults=1, children=0}`, `hotelStar(1–5)`, `description?`, `preferences[]`, `contactInfo{name*,email*,phone*,whatsapp?}`, `transport{required=false, from=''}`, `status` (enum NEW→…→COMPLETED), `compareToken` (unique+sparse), `compareTokenGenerated`, timestamps.
**Interview insight:** `compareToken` is `unique, sparse` — sparse lets many docs have no token while still enforcing uniqueness on those that do.

### `backend/models/Quote.ts`
**Purpose:** A partner's costed offer for a requirement.
**Fields:** `requirementId*`/`partnerId*`/`agentId*` (refs), `title`, `sections{hotels[], transport[], activities[], flights[]}`, `costs{net,margin,final,perHead}`, `shareToken` (unique+sparse), `status` (DRAFT/READY/SENT_TO_USER/ACCEPTED/DECLINED), `itinerary[]` (embedded ItineraryDay), `viewedAt`, `viewCount=0`, `lastViewedAt`, timestamps.
**Interview insight:** Itinerary is **embedded** (read together with the quote, never queried independently) — correct embed-vs-reference call. `viewCount`/`viewedAt` denormalized onto the quote for cheap dashboard reads, while `quoteviews` keeps the granular log.

### `backend/models/QuoteView.ts`
**Purpose:** Granular per-view analytics log.
**Fields:** `quoteId*` (indexed), `timestamp` (indexed, default now), `userAgent`, `ipHash*` (SHA-256, indexed), `duration?`, `sectionEngagement[]{section,duration}`. `timestamps:false`. Compound index `{quoteId:1, timestamp:-1}`.
**Interview insight:** IP is hashed, not stored raw — privacy by design. The compound index serves "latest views for this quote" (`findOne().sort({timestamp:-1})`).

### `backend/models/PartnerProfile.ts`
**Purpose:** Partner business profile + embedded inventory + embedding.
**Fields:** `userId*` (ref), `companyName*`, `type` (DMC/Hotel/Mixed), `specializations[]`, `rating=4.5`, `tripsHandled=0`, `description*`, `images[]`, `amenities[]`, `reviews=0`, `description_embedding[Number] default [] index:false`, `address{street,city,pinCode,country}*`, `starRating(1–5)*`, `roomTypes[{name,price}]`, `contactInfo{phone*,website,email,socials}`, `activities[{name,category,duration,price,description}]`, `checkIn*`/`checkOut*`, `sightSeeings[{name,images,description,entryFee=0}]`. Indexes on `address.city` and `type`.
**Interview insight:** Inventory is **embedded** (rooms/activities/sightseeing) — they're always loaded with the profile and bounded in size. Embedding stored as a plain array with `index:false` (no Atlas vector index) → in-memory cosine.

### `backend/middleware/authMiddleware.ts`
**Purpose:** Authentication + authorization.
**`protect`:** reads `Authorization: Bearer` *or* `?token=` (the query path enables SSE/`<img>`/link auth); `jwt.verify`; loads user `select('-password')`; 401 if user missing/token bad/no token; else `next()`.
**`optionalProtect`:** same extraction but **never blocks** — attaches user if valid, otherwise proceeds anonymously. Used by public requirement creation to attribute `userId` when logged in.
**`authorize(...roles)`:** factory returning a guard; 403 if `req.user.role` not in list.
**Interview insight:** Re-fetching the user every request (vs trusting the token payload) means **deleted/disabled users are rejected immediately** — a real security property, at the cost of one DB read per request (cache candidate).

### Routes (`backend/routes/*.ts`)
- **authRoutes:** `POST /signup`, `POST /login` (both public).
- **requirementRoutes:** `POST /` (`optionalProtect`), `GET /` (AGENT/ADMIN), `GET /user` (USER), `GET /:id` (USER/AGENT/ADMIN), `PUT /:id` (AGENT/ADMIN), `DELETE /:id` (AGENT/ADMIN).
- **partnerRoutes:** `GET /me`, `POST /profile`, `GET /dashboard`, `GET /quotes`, `POST /image`, `DELETE /image` (all PARTNER); `POST /filter` (AGENT/ADMIN).
- **quoteRoutes:** public `/public/:token`, `/public/:token/status`, `/public/:token/view-duration`; comparison `/compare/by-token`, `/compare/:requirementId`, `/compare/generate-token/:requirementId` (AGENT/ADMIN), `/:quoteId/accept`; user `/user` (USER); agent `/generate`, `/:id/itinerary`, `/`, `/requirement/:id`, `/:id/send`, `/:id`, `PUT /:id`, `DELETE /:id`; SSE `/stream/views`. **Ordering is load-bearing** — static segments before `/:id`.
- **analyticsRoutes:** `GET /agent` (AGENT/ADMIN).
- **flightRoutes:** `POST /search` (protect), `GET /airports` (public).
- **enrichRoutes:** `POST /day` (public, logic inline → `enrichDaySummary`).

### Controllers — full audit

**`authController.ts`**
- `generateToken(id)` → HS256 JWT `{ id }`, 30d.
- `registerUser` — validates name/email/password; rejects duplicate email (400); `User.create` (hook hashes); returns `{_id,name,email,role,token}` (201). Never returns the hash.
- `authUser` — `findOne({email})` + `matchPassword`; 401 on either failure with the *same* generic message (no user-enumeration leak).

**`requirementController.ts`**
- `createRequirement` — spreads `req.body`, attaches `userId` if `req.user` exists (via `optionalProtect`), creates (201).
- `getRequirements` — all requirements, newest first (AGENT).
- `getRequirementById`, `updateRequirementStatus`, `deleteRequirement` — standard CRUD with 404 guards.
- `getUserRequirements` — `$or` of `userId === me` OR (`userId` absent AND `contactInfo.email === my email`) — **links pre-account anonymous submissions to the account after signup**.

**`partnerController.ts`**
- `getMyProfile` — profiles for the partner.
- `updateProfile` — **regenerates `description_embedding`** from a concatenation of description+company+city+specializations+amenities+activity/sightseeing text on *every* update; updates-or-creates.
- `filterPartners` — builds Mongo query (`address.city/country` regex `$or`, `type`, `starRating $gte`), then **post-query budget filter** via `getMinRoomPrice`, then **optional semantic re-rank** (embed query → cosine vs each partner → sort desc).
- `getPartnerDashboard` — one `$facet` aggregation producing totalStats, statusBreakdown, monthlyTrend (6mo), recentActivity (`$switch` derived action), mostViewed, topDestination; plus heuristic `suggestions` (high-views-not-accepted, no-view quotes, <30% conversion, top performer).
- `getPartnerQuotes` — **paginated** (`page`/`limit`/`skip`), status filter, sorted by `lastViewedAt`→`costs.final`→`createdAt`, `.lean()`, engagement level mapping; returns `{quotes, pagination{total,page,limit,hasMore}}`.
- `addPartnerImage`/`removePartnerImage` — base64→Cloudinary or direct URL; targets profile gallery or a named sightseeing's images.

**`quoteController.ts`** (the big one)
- `generateQuote` — validates ids+roomTypeName; loads requirement + partner; computes `nights = max(1, duration-1)`; resolves room price, selected activities/sightseeings; computes flight cost (`price·(adults+0.5·children)`); `calculateFinalCost` for the rest; builds `sections` (hotels/flights/activities); creates DRAFT quote; flips requirement → QUOTES_READY; returns quote + breakdown. `generateQuotes` is a back-compat alias.
- `getUserQuotes` — same anonymous-linking `$or`; optional `requirementId` scoping; only SENT_TO_USER/ACCEPTED/DECLINED.
- `getQuotes` — ADMIN sees all, AGENT sees own (`agentId`).
- `getQuotesByRequirement`, `getQuoteById`, `updateQuote`, `deleteQuote` — CRUD with populate + 404 guards.
- `sendQuoteEmailController` — lazily mints `shareToken` (`crypto.randomUUID()`); emails link; sets status SENT_TO_USER; **`202`** if email failed/missing, `200` if sent.
- `getPublicQuote` — loads by token; computes `ipHash` (SHA-256); atomic `$inc viewCount` + `$set lastViewedAt` (+`viewedAt` on first view); **non-blocking** `setImmediate` to persist a `QuoteView` and SSE-broadcast; attaches `latestViewId` for duration tracking.
- `updateQuoteViewDuration` — updates a `QuoteView`'s `duration` + optional `sectionEngagement`.
- `updatePublicQuoteStatus` — validates ACCEPTED/DECLINED; sets status.
- `generateItinerary` — populates requirement+partner; builds the Groq prompt inputs; calls `groqGenerateItinerary`; persists `itinerary` onto the quote.
- `streamQuoteViews` — **SSE**: writes event-stream headers, sends `connected`, registers `res` in `activeConnections`, cleans up on `close`/`aborted`.
- `getQuotesForComparisonByToken` / `getQuotesForComparison` — validate `compareToken` (+7-day expiry → 410), fetch SENT_TO_USER quotes, transform to `QuoteComparison` (cost breakdown, hotels, activities), compute `insights`.
- `acceptQuote` — validates compareToken+expiry; **409 on double-accept**; sets quote ACCEPTED; `updateMany` siblings → DECLINED; requirement → COMPLETED.
- `generateCompareToken` — `crypto.randomBytes(32).hex`, stores token+timestamp, returns compare URL.
- `calculateInsights` — reduces quotes to cheapest/highest-rated/most-activities/best-value (rating ÷ price-in-thousands) + price range + avg rating.
- `broadcastQuoteView` — exported SSE fan-out helper.

**`analyticsController.ts`** — `getAgentAnalytics`: scope by role (ADMIN all / AGENT own via `ObjectId`); funnel (status `$group`); revenue/profit (`$sum final/net`, `$subtract` for profit, `$avg`); top destinations (`$lookup` requirements → `$unwind` → group by destination, sort by profit); 30-day trend (`$dateToString`); avg response time (`$subtract viewedAt − createdAt`); total views count.

**`flightController.ts`** — `searchFlights`: validates origin/dest/date/adults; **graceful no-key path** (returns empty); `getIATACode` (regex for 3-letter codes, else city map, else first-3-upper); class code map; SerpAPI `google_flights` call (INR, round/one-way `type`); transforms top 10 flights (airline, times, duration h/m, price, stops); never 500s on API error (returns `{flights:[], source:'error'}`). `getAirports`: keyword → curated Indian airport map with partial-match fallback.

## 5B. Frontend (grouped audit)

**Entry/Shell**
- `main.tsx` — React 19 `createRoot`.
- `App.tsx` — `<AuthProvider><Router><LenisWrapper><AnimatedRoutes/>`. `LenisWrapper` initializes Lenis smooth scroll *except* on portal/auth/quote routes (avoids fighting portal scroll containers) and `destroy()`s on route change.
- `AnimatedRoutes.tsx` — all routes wrapped in `<AnimatePresence mode="wait">` keyed by pathname; public, agent (`/agent/*`), partner (`/partner/*`), traveler (`/traveler/*`) trees, each portal gated by `ProtectedRoute` + a `Layout` with `<Outlet/>`.
- `ProtectedRoute.tsx` — `if (loading) return null; if (!user || role mismatch) render <Login/>` (renders login in place rather than redirecting — preserves URL).

**Context/Types**
- `AuthContext.tsx` — `user` from `localStorage('userInfo')`; `login`/`register` POST to auth endpoints, persist, set state; `logout` clears; throws the server message string on failure. `loading` prevents auth-flash.
- `types/index.ts` — re-exports shared types + `User extends SharedUser { token? }`.

**Layouts:** `AgentLayout`, `PartnerLayout`, `TravelerLayout` — portal chrome (headers) + `<Outlet/>`.

**Public pages:** `LandingPage` (composed of Hero/BentoGrid/Services/FeaturedDestinations/DestinationGallery/Testimonials/Footer etc.), `Login`, `Signup` (role select), `PlanJourney` / `RequirementForm` (trip form), `ThankYou`, `PublicQuoteView` (token fetch + accept/decline + view-duration beacon), `public/QuoteComparePage` (side-by-side compare + insights), `public/QuoteAccepted`.

**Agent pages:** `AgentDashboard` (requirements + statuses), `RequirementDetails` (partner search/filter + quote generation + flight search), `QuoteEditor` (edit sections/costs/status + generate itinerary + **PDF export**), `QuotesList`, `AgentAnalytics` (Recharts over `/api/analytics/agent`).

**Partner pages:** `PartnerDashboard` (`$facet` stats + suggestions), `Inventory` (rooms/activities/sightseeing), `PartnerProfile`, `PartnerQuotes` (paginated feed + engagement).

**Traveler pages:** `TravelerDashboard`, `TravelerQuotes`.

**Agent sub-components:** `QuotationBuilderModal`, `HotelSelectionModal`, `QuoteCard`, `QuoteFilters`, `EmptyState`, `LoadingState`.

**Landing components (visual):** `Hero` (Vanta clouds + GSAP), `Header`, `BentoGrid`/`FeatureBento`, `Services`, `FeaturedDestinations`, `DestinationGallery`/`Strip`/`Showcase`/`Feedback`, `TestimonialMarquee`/`Wall`, `ComparisonTable`, `Statistics`, `TrustBar`, `HowItWorks`, `ScrollJourney`, `AIShowcase`, `CTASection`, `ItineraryTimeline`, `Footer`, role headers.

**Frontend utils:**
- `generatePDF.ts` — the premium jsPDF generator (cover/overview/per-day/closing), design tokens, canvas cover-crop, **parallel** Pexels + `/api/enrich/day` fetch via `Promise.allSettled`, live progress overlay, graceful image/enrich fallbacks.
- `pexelsService.ts` — smart per-day query builder, session cache (`Map`), landscape fetch with destination-only fallback, `fetchAndCropImage` (canvas cover-crop → base64 JPEG 0.88).
- `destinationVisuals.ts`, `quotePdfUtils.ts`, `apiTest.ts`, `data/destinations.ts`.

---

# SECTION 6 — DATABASE DESIGN

## 6.1 Overview
- **MongoDB Atlas** via Mongoose 9. Connection in `server.ts` (`mongoose.connect(MONGO_URI)`), single shared pool. Connection string in `MONGO_URI` env (defaults to local `mongodb://localhost:27017/voyagegen`).
- **Why Mongo:** schema is document-shaped (quotes embed sections/itinerary; partners embed rooms/activities/sightseeing), evolving rapidly, and embeddings/analytics fit document storage + aggregation well. SQL would force many join tables for naturally-nested data.
- **On failure:** currently only logged — server still listens (a deliberate weakness to call out).

## 6.2 Schemas
See the per-model blocks in Section 5 for full field tables. Summary of relationships:

```
User(USER) ─1:N─ Requirement ─1:N─ Quote ─1:N─ QuoteView
                                   │  │
User(PARTNER) ─1:1─ PartnerProfile │  └─partnerId→ User(PARTNER)
                    (embeds rooms/   │
                     activities/     └─agentId→ User(AGENT)
                     sightseeing/
                     embedding)
```

## 6.3 Notable queries & aggregations
- **Semantic filter** (`filterPartners`): hard query → in-memory cosine sort. Alt: Atlas `$vectorSearch`.
- **Partner dashboard** (`getPartnerDashboard`): single `$facet` → 6 sub-pipelines in one round-trip (vs 6 queries). Uses `$cond`, `$switch`, `$year/$month`, `$sort/$limit`.
- **Agent analytics**: `$lookup`+`$unwind` to join requirements; `$subtract` for profit; `$dateToString` time series.
- **Atomic view counter**: `findByIdAndUpdate($inc viewCount, $set lastViewedAt/viewedAt)` — race-safe increment.
- **Accept flow**: `updateMany(siblings → DECLINED)` — one statement bulk transition.
- **Anonymous linking**: `$or [{userId}, {userId:$exists:false, contactInfo.email}]`.

---

# SECTION 7 — API REFERENCE

Base: `${VITE_API_URL}/api`. Auth: `Authorization: Bearer <JWT>` (or `?token=` for SSE/links). Content-Type: `application/json`.

### Auth
| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/auth/signup` | Public | 400 missing fields / dup email; 201 `{_id,name,email,role,token}` |
| POST | `/auth/login` | Public | 401 generic on bad creds |

### Requirements
| Method | Path | Auth |
|---|---|---|
| POST | `/requirements` | optional (anon ok) |
| GET | `/requirements` | AGENT/ADMIN |
| GET | `/requirements/user` | USER |
| GET | `/requirements/:id` | USER/AGENT/ADMIN |
| PUT | `/requirements/:id` | AGENT/ADMIN |
| DELETE | `/requirements/:id` | AGENT/ADMIN |

### Quotes
| Method | Path | Auth |
|---|---|---|
| POST | `/quotes/generate` | AGENT/ADMIN |
| GET | `/quotes` | AGENT/ADMIN |
| GET | `/quotes/user` | USER |
| GET | `/quotes/requirement/:id` | AGENT/ADMIN |
| GET | `/quotes/:id` | AGENT/ADMIN |
| PUT | `/quotes/:id` | AGENT/ADMIN |
| DELETE | `/quotes/:id` | AGENT/ADMIN |
| POST | `/quotes/:id/send` | AGENT/ADMIN |
| POST | `/quotes/:id/itinerary` | AGENT/ADMIN |
| GET | `/quotes/stream/views` | AGENT/ADMIN (SSE) |
| GET | `/quotes/public/:token` | Public |
| POST | `/quotes/public/:token/status` | Public |
| POST | `/quotes/public/:token/view-duration` | Public |
| GET | `/quotes/compare/by-token` | Public (compareToken) |
| GET | `/quotes/compare/:requirementId` | Public (compareToken) |
| POST | `/quotes/compare/generate-token/:requirementId` | AGENT/ADMIN |
| POST | `/quotes/:quoteId/accept` | Public (compareToken) |

### Partners / Analytics / Flights / Enrich
| Method | Path | Auth |
|---|---|---|
| GET | `/partners/me` | PARTNER |
| POST | `/partners/profile` | PARTNER |
| GET | `/partners/dashboard` | PARTNER |
| GET | `/partners/quotes` | PARTNER |
| POST/DELETE | `/partners/image` | PARTNER |
| POST | `/partners/filter` | AGENT/ADMIN |
| GET | `/analytics/agent` | AGENT/ADMIN |
| POST | `/flights/search` | protect |
| GET | `/flights/airports` | Public |
| POST | `/enrich/day` | Public |

### Traced: `POST /api/quotes/generate`
1. `cors` → `express.json()` → `protect` (JWT→`req.user`) → `authorize('AGENT','ADMIN')`.
2. Validate `requirementId/partnerId/roomTypeName` (400 if missing).
3. `Requirement.findById` (404) + `PartnerProfile.findOne({userId}).populate('userId')` (404).
4. Derive `nights`, `adults`, `children`; `getRoomPriceByName` (400 if none).
5. Resolve activities/sightseeing; compute flight cost; `calculateFinalCost`; add flight + 10% on total.
6. Build `sections`; `Quote.create({…status:'DRAFT'})`; requirement → QUOTES_READY.
7. `201 { message, quote, breakdown }`. Errors → `handleError` → 500.

---

# SECTION 8 — AUTHENTICATION & AUTHORIZATION

## 8.1 Strategy
Stateless **JWT** (HS256), 30-day expiry, returned in the response body on signup/login, stored in `localStorage('userInfo')`, sent as `Authorization: Bearer`. Chosen over sessions (no server store → horizontally scalable) and OAuth (no third-party identity needed).

**Registration:** validate → dup check → `User.create` → `pre('save')` bcrypt hash (cost 10) → sign token → return profile+token.
**Login:** `findOne(email)` → `matchPassword` (`bcrypt.compare`) → sign token. Generic 401 (no enumeration).
**Verification (`protect`):** extract token → `jwt.verify` → `User.findById(decoded.id).select('-password')` → attach `req.user` → `next()`.

## 8.2 JWT details
- Library: `jsonwebtoken`. Payload: `{ id }` (+ auto `iat`/`exp`). Algorithm: HS256 (default). Secret: `JWT_SECRET` (no default — fails loud). Expiry: 30 days. **No refresh token.** Tampering → signature mismatch → `verify` throws → 401.

## 8.3 Password security
bcryptjs, salt rounds 10, hashed in the User `pre('save')` hook only when password changed; compared in `matchPassword`. Hash never serialized (controllers select explicit fields; `protect` uses `select('-password')`).

## 8.4 Authorization
RBAC via `authorize(...roles)` per route. Four roles; ADMIN generally shares AGENT routes (and widens scope inside controllers — e.g., sees all quotes). Frontend mirrors with `ProtectedRoute role="…"`.

## 8.5 Edge cases
- **Expired token:** `verify` throws → 401 "token failed"; frontend should logout/redirect.
- **User deleted after issue:** `findById` returns null → 401 "user not found" (the reason we re-fetch every request).
- **Concurrent same-token requests:** stateless → both succeed independently (no lock needed).
- **Wrong method on auth route:** Express returns 404 (no matching route).
- **Token in query (`?token=`):** supported for SSE and emailed links where headers aren't settable.

---

# SECTION 9 — MIDDLEWARE CHAIN

Registration order in `server.ts` and per route:
1. **`cors()`** (npm) — sets `Access-Control-*`; currently **wildcard** (any origin). First so preflight/headers apply to everything. No options passed.
2. **`express.json()`** (built-in) — parses JSON bodies → `req.body`. After cors, before handlers (handlers need the body).
3. **`protect` / `optionalProtect`** (custom) — per route. Attaches `req.user`. `protect` short-circuits 401; `optionalProtect` always continues.
4. **`authorize(...roles)`** (custom) — after `protect` (needs `req.user`); 403 if role not allowed.
5. **Controller** — terminal handler.

(No helmet, no rate limiter, no logger, no global error middleware — all called out as gaps.)

---

# SECTION 10 — DATA FLOW (TRACED)

### Feature A — Agent generates a quote
Already traced in §7. Race point: two agents generating for the same requirement both flip it to QUOTES_READY (idempotent, harmless).

### Feature B — Traveler views a public quote (analytics)
1. `GET /quotes/public/:token` (no auth).
2. `findOne({shareToken}).populate(...)` (404 if gone).
3. Compute `ipHash = sha256(ip)`; `isFirstView = !viewedAt`.
4. Atomic `findByIdAndUpdate($inc viewCount, $set lastViewedAt[, viewedAt])`.
5. `setImmediate(async ...)` persists a `QuoteView` and **SSE-broadcasts** `quote_viewed` to every agent connection (non-blocking — the traveler's response isn't delayed by logging).
6. Attach `latestViewId`; respond. Frontend later POSTs `view-duration` with dwell + section engagement.

### Feature C — Traveler compares & accepts
1. `GET /quotes/compare/by-token?token=…` → validate compareToken + 7-day expiry (410) → transform SENT_TO_USER quotes → `calculateInsights`.
2. `POST /quotes/:quoteId/accept {token}` → validate token+expiry → **409 if already accepted** → quote ACCEPTED → `updateMany` siblings DECLINED → requirement COMPLETED.
**"Two travelers accept different quotes simultaneously?"** — last write wins on the requirement; the 409 guard + bulk-decline keeps quotes consistent, though a true transaction (`session.withTransaction`) would close the tiny window.

### Feature D — Premium PDF
1. `generateItineraryPDF(opts)` → `Promise.allSettled` fetches hero + per-day Pexels images (canvas cover-crop) **and** per-day `/api/enrich/day` Groq prose in parallel.
2. jsPDF builds cover→overview→day pages→closing with design tokens; progress overlay updates per step.
3. Any failed image/enrichment degrades to a tinted placeholder / empty prose — PDF always saves.

### Feature E — Semantic partner search
1. `POST /partners/filter` → hard Mongo filter → budget post-filter → embed `searchQuery` (Gemini) → cosine vs each partner's `description_embedding` → sort desc.
**"Two users search the last seat?"** — N/A (search is read-only); the analogous concurrency concern is quote acceptance (Feature C).

---

# SECTION 11 — ERROR HANDLING

## 11.1 Architecture
No custom error class; no global error middleware. Each controller `try/catch`es and either returns a *domain* status inline (400/401/403/404/409/410/202) or delegates unexpected errors to `handleError` (always 500). Errors propagate by `throw`+local `catch`, not `next(err)`.

## 11.2 Validation
Manual, controller-level (required-field checks, enum whitelists like ACCEPTED/DECLINED). Mongoose schema validation (`required`, `enum`, `min/max`, `unique`) is the second line. No Zod/Joi/express-validator. Failure → `400 { message }` (manual) or a Mongoose ValidationError → 500 via `handleError`.

## 11.3 Async handling
`async` controllers with explicit `try/catch` (no `asyncHandler` wrapper). Express 5 *would* forward rejections, but the code doesn't rely on it.

## 11.4 Status codes used
200, 201 (create), 202 (sent-but-email-failed), 400, 401, 403, 404, 409 (double-accept), 410 (expired compare link), 500. Semantically correct and notably granular (409/410/202 are nice-to-have signals).

---

# SECTION 12 — SECURITY

- **Headers:** none (no helmet) — gap.
- **CORS:** `cors()` wide open — should be locked to the frontend origin in prod.
- **Rate limiting:** none — public endpoints (requirements, public quote, enrich) are abusable; add `express-rate-limit`.
- **Injection:** Mongoose casts by schema type, mitigating most NoSQL operator injection; but raw `req.body` is spread into `create()` in places (requirement/quote update) — add explicit field allow-lists. Regex filters use unescaped user input (`new RegExp(destination, 'i')`) — ReDoS/regex-injection risk; escape it.
- **XSS:** React escapes by default; the email HTML interpolates `toName`/`destination` unescaped (low risk, internal data) — sanitize before prod.
- **Sensitive data:** password hashed, never serialized (`select('-password')`); IPs SHA-256 hashed; secrets in `.env`.
- **Token storage:** JWT in `localStorage` → XSS-exfiltratable; HttpOnly cookies + CSRF protection would be stronger.
- **Gaps to state in an interview:** no helmet/rate-limit/global-error-handler, wildcard CORS, 30-day non-revocable JWT, regex injection, `.env` not excluded by the root `.gitignore`.

---

# SECTION 13 — CONFIGURATION & ENVIRONMENT

### Backend env (read in `config/env.ts`)
| Var | Purpose | Required | Default |
|---|---|---|---|
| `PORT` | server port | no | 5000 |
| `MONGO_URI` | Atlas connection | yes | local fallback |
| `JWT_SECRET` | JWT signing | **yes** | none (fails loud) |
| `GEMINI_API_KEY` | embeddings | degrade | `''` |
| `GROQ_API_KEY` | itinerary/enrich | degrade/throw | `''` |
| `SERP_API_KEY` | flight search | degrade | `''` |
| `AMADEUS_API_KEY/SECRET` | (declared, unused now) | no | `''` |
| `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` | image upload | for images | `''` |
| `SMTP_HOST/PORT/USER/PASS` | email | degrade to mock | gmail/587 |
| `EMAIL_FROM` | sender | no | `''` |
| `FRONTEND_URL` | link building | no | `localhost:5173` |

### Frontend env
| Var | Purpose | Required |
|---|---|---|
| `VITE_API_URL` | API base | yes |
| `VITE_PEXELS_API_KEY` | PDF/itinerary images | degrade |

Config is centralized in `env.ts` (backend) and `import.meta.env` (frontend). First failure on a missing required var: signing/verifying JWT (since `JWT_SECRET` has no default).

---

# SECTION 14 — DEPENDENCIES

See the Section 3 table for the full list with rationale. Notables: `html2canvas` is **installed but unused** (dead dep); `resend` and `@types/dotenv`/`@types/mongoose` (v5 types against Mongoose 9) are present but the active path uses `nodemailer` and Mongoose's bundled types; `axios` is used both ends though `fetch` is also used in the frontend PDF/Pexels paths.

---

# SECTION 15 — PERFORMANCE

## 15.1 Caching
- Groq enrichment: in-memory `Map`, 1h TTL, SHA-1 key (skips repeat LLM cost).
- Pexels: per-session `Map` cache.
- No HTTP cache headers / Redis.

## 15.2 Database
- Indexes: User.email (unique), Quote/Requirement tokens (unique+sparse), PartnerProfile `address.city`+`type`, QuoteView `quoteId`/`timestamp`/`ipHash` + compound.
- Expensive: `filterPartners` loads all matching partners into Node for cosine (won't scale to thousands); list endpoints without pagination (`getRequirements`, `getQuotes`) use `find({})`.
- N+1: comparison transforms do `User.findById` + `PartnerProfile.findOne` **per quote** inside `Promise.all` — parallel but still N+1; a `$lookup` or `populate` would collapse it.

## 15.3 Payload
- `.lean()` + `.select()` used on hot reads (partner quotes feed, protect). Pagination only on `getPartnerQuotes`.

## 15.4 Bottlenecks (first to break at 10×)
1. In-memory cosine over all partners → Atlas `$vectorSearch`.
2. Unpaginated list endpoints → `skip/limit` + cursor.
3. Comparison N+1 → aggregation `$lookup`.
4. Per-request user re-fetch in `protect` → short-TTL cache.
5. Synchronous LLM/flight calls block the request → queue + webhook/poll.

---

# SECTION 16 — TECHNICAL DEBT & IMPROVEMENTS

## 16.1 Architecture
Introduce a service layer (controllers are fat, esp. `quoteController` ~1000 lines with duplicated compare logic across two functions). Add a global error middleware + `AppError(statusCode)`. Replace `any` casts (`as any` on populated docs) with discriminated types.

## 16.2 Production gaps
- Tests: **none** (test script just errors). Add Vitest (unit: `pricingUtils`, `vectorUtils`, `calculateInsights`) + Supertest (routes) + Playwright (E2E quote flow).
- Logging: console only → Pino/Winston + request IDs.
- Security: helmet, rate-limit, CORS allow-list, escape regex, HttpOnly cookies.
- Infra: no Docker, no CI/CD, no monitoring/alerting, no backups strategy stated.

## 16.3 Code quality
- Duplicated compare transform in two controller functions.
- `RequirementForm` vs `PlanJourney` form duplication.
- `html2canvas` dead dep; `App.css` mostly default template.
- `optionalProtect`/`protect` share extraction logic (extract once).

## 16.4 Scalability ceiling
Single-node Express + in-memory cosine + in-memory SSE `Set` + in-memory caches. SSE breaks across multiple instances (needs Redis pub/sub). Realistically fine to low-thousands of partners and modest concurrent agents; beyond that: vector DB, paginate everything, externalize caches/SSE, and offload AI/flight calls to a queue.

---

# SECTION 17 — INTERVIEW Q&A

## 17.1 Overview
**Q: Walk me through VoyageGen.**
"It's a TypeScript MERN B2B travel platform that automates how agencies turn a customer's trip request into a sellable quotation. There are four roles — traveler, agent, partner, admin — behind JWT auth with role-based route guards. A traveler submits a requirement (a public, optionally-authenticated endpoint). An agent then discovers partners using two layers: hard Mongo filters on city/type/star/budget, and an AI semantic re-rank where I embed the agent's natural-language query with Gemini and cosine-sort partners by their stored description embeddings. The agent picks a room type, activities, sightseeing, optionally a flight from SerpAPI, and I run a deterministic pricing engine — room price × nights × person-weight, plus activities and sightseeing, plus a margin — to build an itemized DRAFT quote. The agent generates a day-by-day itinerary with Groq's Llama-4 in strict JSON mode, then sends the quote, which mints a crypto share token and emails a branded link. On the public side I track engagement: atomic view counters, a hashed-IP view log written non-blocking via setImmediate, and live Server-Sent Events pushing view notifications to the agent dashboard. Travelers can compare multiple quotes side-by-side via a separate 7-day compare token with computed insights, and accept one — which transactionally accepts that quote and bulk-declines the siblings. Finally there's a premium client-side jsPDF itinerary that fetches Pexels imagery and AI-written prose in parallel. The backend is layered MVC; analytics dashboards lean heavily on Mongo aggregation — `$facet`, `$lookup`, `$switch`. Biggest honest limitation is the in-memory cosine search, which I'd move to Atlas Vector Search to scale."

**Q: Hardest part?** The engagement+analytics system — making view tracking non-blocking (`setImmediate`), atomic (`$inc/$set`), privacy-preserving (SHA-256 IP), and real-time (SSE fan-out), then turning the raw `quoteviews` + denormalized counters into six dashboards in a single `$facet` round-trip.

**Q: Start over differently?** Add a service layer + global error handler + Zod validation from day one, use Atlas Vector Search instead of in-memory cosine, and write tests alongside the pricing engine.

**Q: How big is it?** ~7 route groups, ~35+ endpoints, 5 Mongo collections, 4 roles, 3 external AI/data APIs (Gemini, Groq, SerpAPI) + Cloudinary + Pexels + SMTP, and a 50+ component React front end.

## 17.2 Architecture
- **Why layered MVC?** Clear separation, fast to build, easy to reason about; utils hold reusable pure logic. I'd add a service layer as it grows.
- **Scale to 10k concurrent?** Stateless JWT means horizontal scaling behind a load balancer; externalize SSE to Redis pub/sub, move cosine to a vector index, paginate all lists, cache the per-request user lookup, and queue AI/flight calls.
- **Microservices version?** Split AI (embeddings/itinerary), quoting/pricing, and analytics into services; events over a broker for view tracking.
- **FE/BE communication?** REST/JSON over Axios+fetch with Bearer JWT; SSE for live view events.

## 17.3 Database
- **Why Mongo?** Nested, evolving documents (quotes embed sections+itinerary; partners embed inventory) and aggregation-friendly analytics.
- **Indexes?** Unique email, sparse-unique tokens, city/type, and quoteview compound `{quoteId, timestamp:-1}` for "latest views."
- **Embed vs reference?** Embed itinerary and partner inventory (always read together, bounded); reference users/requirements/quotes (independently queried, unbounded growth). QuoteView is referenced because it's an append-only high-volume log.
- **Transactions?** Accept-quote is the candidate; today it's sequential saves + `updateMany` with a 409 guard; I'd wrap it in `session.withTransaction` to close the race window.
- **Complex query?** The `$facet` partner dashboard — six pipelines in one query, with `$switch` deriving an "action" label and `$cond` for conditional sums.

## 17.4 Auth
- JWT HS256, `{id}` payload, 30d, localStorage, Bearer header (or `?token=` for SSE/links). Re-fetch user per request so deletions take effect. No refresh token — I'd add a short access token + rotating refresh in HttpOnly cookies.
- **Stolen JWT?** Valid until expiry — the weakness of long-lived tokens; mitigations: shorten expiry, refresh tokens, token version/`jti` denylist.

## 17.5 REST
- Mostly RESTful; deviations: action-ish routes (`/:id/send`, `/:id/itinerary`, `/:quoteId/accept`) for operations that aren't pure CRUD. No versioning yet (`/api/v1` would be the next step). Validation is manual; status codes are granular (202/409/410).

## 17.6 Security
helmet/rate-limit/CORS-allowlist are the top three I'd add; passwords bcrypt cost 10; Mongoose typing mitigates most injection but I'd escape regex inputs and allow-list bodies; IPs hashed.

## 17.7 Performance
Caches for LLM (1h, SHA-1 key) and Pexels (session); `.lean()`/`.select()` on hot reads; one paginated feed. N+1 in comparison transforms is the known wart → aggregation.

## 17.8 Code quality
No tests yet — I'd start with the pure pricing/vector/insight functions. Async via `try/catch`; `Promise.allSettled` for independent parallel work (PDF images+enrichment) so one failure doesn't sink the batch, vs sequential `await` for dependent steps. Patterns: middleware chain, guard factory, singleton clients, idempotency cache+retry, SSE observer.

## 17.9 Deployment
Render (per commit history). Needs `MONGO_URI`, `JWT_SECRET`, AI keys, SMTP, `FRONTEND_URL`; frontend needs `VITE_API_URL`. Secrets via platform env, never committed. The API is stateless (JWT) → easy to scale, except SSE/in-memory caches which need externalizing.

## 17.10 Scenarios
- **DB down mid-request?** Mongoose query rejects → caught → 500. (I'd add connection retry + a `/health` check + fail-fast on boot.)
- **Race on last item?** Analogue is double-accept — guarded by a 409 check + bulk-decline; a transaction would make it airtight.
- **App slow?** Check Atlas slow-query log, add indexes, paginate, look at the cosine loop and N+1 comparison, profile AI call latency.
- **JWT secret leaked?** Rotate `JWT_SECRET` (invalidates all tokens), force re-login, add token versioning.
- **DDoS?** Add rate limiting, a WAF/CDN, lock CORS, and cache public reads.

---

# SECTION 18 — RESUME BULLET POINTS

⭐ **1.** Architected a full-stack TypeScript MERN travel-quote platform with 4 RBAC roles and 35+ REST endpoints across 7 domains.
⭐ **2.** Engineered AI semantic partner search using Google Gemini embeddings + in-memory cosine similarity over 40+ partner profiles.
⭐ **3.** Integrated Groq Llama-4 for structured JSON itinerary generation with idempotency caching, exponential-backoff retry, and graceful fallback.
⭐ **4.** Built real-time quote-view analytics via Server-Sent Events, atomic Mongo `$inc` counters, and SHA-256 hashed-IP logging.
⭐ **5.** Designed 6-metric partner dashboards in a single MongoDB `$facet` aggregation, cutting 6 round-trips to 1.
**6.** Developed a deterministic pricing engine (person-weighted, margin-based) powering quote generation across 3 cost categories.
**7.** Implemented secure JWT auth (bcrypt cost-10, 30-day HS256) with role-gated middleware and per-request user revocation.
**8.** Created a premium multi-page jsPDF itinerary generator with parallel Pexels image + AI-prose fetching via `Promise.allSettled`.
**9.** Built multi-quote comparison with crypto compare-tokens (7-day expiry) and transactional accept-with-auto-decline of siblings.
**10.** Integrated SerpAPI Google Flights search with city→IATA mapping and Cloudinary base64 image uploads.

---

# SECTION 19 — CHEAT SHEET

**Files map (backend):** `server.ts`→bootstrap · `config/env.ts`→env · `middleware/authMiddleware.ts`→protect/authorize · `models/*`→User/Requirement/Quote/QuoteView/PartnerProfile · `controllers/*`→auth/requirement/quote/partner/analytics/flight · `utils/`→gemini(embeddings)/groq(LLM)/vector(cosine)/pricing(cost)/email/cloudinary/errorHandler.

**Routes:** auth(signup/login) · requirements(CRUD+user) · quotes(generate/itinerary/send/public/compare/accept/stream) · partners(profile/dashboard/quotes/image/filter) · analytics(agent) · flights(search/airports) · enrich(day).

**Collections:** users(email-unique) · requirements(compareToken) · quotes(shareToken, sections, itinerary, viewCount) · quoteviews(ipHash, duration) · partnerprofiles(roomTypes, activities, sightSeeings, description_embedding).

**Env:** MONGO_URI · JWT_SECRET · GEMINI/GROQ/SERP keys · CLOUDINARY_* · SMTP_* · FRONTEND_URL · VITE_API_URL · VITE_PEXELS_API_KEY.

**Top 5 decisions:** (1) Gemini for embeddings + Groq for generation; (2) in-memory cosine (no vector DB yet); (3) embed inventory/itinerary, reference users/quotes; (4) SSE + non-blocking `setImmediate` view logging; (5) `$facet` for one-query dashboards.

**3 impressive things:** real-time hashed-IP engagement analytics with SSE; production-grade LLM wrapper (cache+retry+JSON+degrade); aggregation-pipeline dashboards (`$facet`/`$lookup`/`$switch`).

**3 weaknesses + answers:** (a) in-memory cosine → "move to Atlas `$vectorSearch`"; (b) no tests → "start with pure pricing/vector/insight functions, then Supertest/Playwright"; (c) wide-open CORS + JWT in localStorage + no rate-limit → "helmet, CORS allow-list, rate limiter, HttpOnly-cookie refresh tokens."

---

<p align="center"><em>Every claim above is grounded in the actual source. Where something is a gap or a "would add," it's labeled as such — so you can speak to it honestly in an interview.</em></p>
