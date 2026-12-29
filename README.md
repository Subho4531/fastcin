# FastCIN — CIN & LLPIN Checker

A fast, deterministic batch validator for Indian **Corporate Identity Numbers (CIN)**, **LLPINs**, and **FCRNs**, with optional live-registry enrichment. Built for CAs, company secretaries, lawyers, and founders who paste messy lists out of Excel, PDFs, or emails and need to know *what* is wrong, *where* it is wrong, and *how* to fix it.

No login, no upload to a database, no server required for the core check — all deterministic decoding runs locally in your browser.

---

## 1. Quick start

```bash
npm install
npm run dev          # http://localhost:5173 — also serves /api/v1/* locally
npm run typecheck
npm test -- --run    # 119 tests (core matrix, utilities, server, routes)
npm run build        # typecheck + production bundle
npm run preview
```

**Environment (optional, for production cache/rate limits):**

```bash
cp .env.example .env.local
# UPSTASH_REDIS_REST_URL=...
# UPSTASH_REDIS_REST_TOKEN=...
```

Without Upstash credentials, the app still works: in `npm run dev` the API mounts an in-memory `RedisStore` so live enrichment can be exercised end-to-end; in production without Redis, enrichment degrades to `Registry check unavailable — showing structural decode` while structural decoding stays 100% functional.

---

## 2. The whole workflow, end to end

```
Paste / CSV / TXT upload
        │
        ▼
┌───────────────────────────────────────────────────────────────────────┐
│ Phase 1 — Deterministic (browser, zero network, ~65 ms / 10k lines)   │
│                                                                       │
│  normalizeLine  →  classify  →  parseCin / parseLlpin / parseFcrn     │
│       │                │              │                              │
│       │                │              └─ segment issues [start,end]   │
│       │                └─ CIN | LLPIN | FCRN | UNKNOWN                │
│       └─ BOM, invisibles, NBSP, dashes, prefixes, quotes, case, dupes │
│                                  │                                    │
│                                  ▼                                    │
│                       semanticValidator (cross-field)                │
│                                  │                                    │
│                                  ▼                                    │
│                    parseBatch() → BatchResult                        │
└───────────────────────────────────────────────────────────────────────┘
        │  (< 1,000 lines: main thread; ≥ 1,000 lines: Web Worker)
        ▼
Workspace: KPI summary · filter tabs · search · inline red spans ·
           virtualized desktop table / mobile cards · CSV + JSON export
        │
        │  user clicks "Verify live registry" (opt-in)
        ▼
┌───────────────────────────────────────────────────────────────────────┐
│ Phase 2 — Live enrichment (ElysiaJS on Vercel + Upstash Redis)        │
│   chunks of ≤ 50 unique valid IDs → POST /api/v1/enrich               │
│   MGET cache (7d FOUND / 6h NOT_FOUND) → stampede lock → ≤5 fetches   │
│   → records merged into row detail drawers                            │
└───────────────────────────────────────────────────────────────────────┘
```

### Step-by-step

1. **Input.** Paste one identifier per line, click **Load Sample Batch**, choose an example chip, or upload a `.csv` / `.txt` (≤ 5 MB). The CSV extractor performs minimal RFC-4180 parsing, drops header words (`CIN`, `LLPIN`, `Status`, …), and keeps identifier-looking cells.
2. **Normalization** (`src/core/normalizer.ts`). Per line, in order:
   - strip UTF-8 BOM, zero-width chars, word joiners; NBSP → space; Unicode dashes (`–`, `—`, `−`, full-width hyphen…) → `-`; uppercase.
   - drop internal whitespace when the compacted result consists only of `[A-Z0-9-]`.
   - repeatedly strip stacked list prefixes (`CIN:`, `LLPIN:`, `1.`, `2)`).
   - repeatedly strip surrounding quotes and trailing whitespace, commas, semicolons, periods, backticks.
   - every cleanup emits an `INFO` note (with the original line number); blanks are skipped; duplicates are flagged `Duplicate — first seen on line X` and **kept**, never dropped.
3. **Classification** (`src/core/classifier.ts`). `^F\d{5}$` → FCRN; any hyphen, or 5–10 chars, → `LlpinParser` (so `AA-1234` gets segment diagnostics instead of `Unknown`); 19–23 alphanumeric chars → `CinParser`; everything else → `Unknown`.
4. **Segment parsing with anchor recovery** (`src/core/cinParser.ts`, `llpinParser.ts`).
   - A valid CIN is 21 characters: `L` (listing) + 5-digit NIC + 2-char ROC + 4-digit year + 3-char type + 6-digit registration number.
   - For 19–23 character strings, anchor recovery locates the 4-digit year and the 3-letter company type around it, then compares the measured length of every other segment to its expected width. This pinpoints the single short/long `REG_NO` (or other segment) instead of cascading false errors down the whole string.
   - Every issue carries `{ segment, severity, span: [start, end], message }`; `HighlightedCode` underlines the exact characters and `RowDetail` shows decoded segment chips.
   - **Honesty rule:** an LLPIN encodes neither state/ROC nor incorporation year. Both display `Not encoded in LLPIN`; FCRNs display `Not encoded in FCRN`. No guessing.
5. **Cross-field semantics** (`src/core/semanticValidator.ts`). `OPC` before 2013 → error; `L` + `OPC` → error; `L` + `PTC` → warning (valid, usually debt-listed); year > current year → error. State/year mismatches are deliberately **not** hard failures (MCA re-coding and re-domiciliation are legitimate).
6. **Shared core, one implementation.** `src/core/` is pure TypeScript with zero DOM/Node dependencies. The exact same `parseBatch()` runs in the browser (main thread or `src/workers/parser.worker.ts` for ≥ 1,000 lines), in Vitest, and in `POST /api/v1/validate` — no forked validation logic anywhere.
7. **Workspace.** `CapabilityCards` gives live totals and quick filters; `FilterTabs` filters by All / Valid / Warnings / Invalid plus text search; `ResultsTable` is virtualized with `@tanstack/react-virtual` on desktop and `ResultCards` stacks on mobile. `exportCsv` prefixes cells starting with `=`, `+`, `-`, `@`, tab, or CR with `'` to prevent Excel formula injection, and includes a UTF-8 BOM.
8. **Optional live registry check.** `VerifyRegistryButton` collects unique non-invalid, non-unknown IDs and calls `/api/v1/enrich` in chunks of 50. Returned records are merged into `App` state and displayed in each row's detail drawer (registry status, registered name, status text, incorporation date, source, checked-at timestamp). The row pill is overridden by the registry outcome — `FOUND` → “Found in registry”, `NOT_FOUND` → “Not in registry” (red, even though the pattern matched), `UNAVAILABLE` → “Unconfirmed” — and the button reports found / not-found / unconfirmed counts. Before that check, a well-formed CIN is labelled **“Pattern valid”**, never merely “Valid”, because pattern matching alone cannot prove the company exists. Any failure leaves the structural decode intact and shows `Registry check unavailable — showing structural decode`.

---

## 3. How the verification works (Phase 2)

| Endpoint | Method | Input | Rate limit | Notes |
|---|---|---|---|---|
| `/api/v1/health` | GET | — | none | `{ ok, redis }` liveness + Redis check |
| `/api/v1/validate` | POST | `{ ids: string[] }` (1–10,000, each ≤ 32 chars) | 60 req/min per IP | stateless `parseBatch`, identical to browser output |
| `/api/v1/enrich` | POST | `{ ids: string[] }` (≤ 200 raw, ≤ 50 unique after uppercase dedupe) | 30 req/min per IP | cache + upstream lookup; `400 TOO_MANY_IDS`, `429 RATE_LIMITED` |

**Cache & resilience pipeline** (`src/server/redis.ts`, `rateLimit.ts`, `enricher.ts`):

- Upstash HTTP Redis (`@upstash/redis`) avoids serverless TCP connection exhaustion. `RedisStore` is a narrow interface (`mget`, `get`, `set`, `incr`, `expire`, `del`) with an in-memory implementation for dev/tests.
- One `MGET` per request fetches all cache keys (`cin:v1:{ID}`). Positive `FOUND` records live **7 days**; `NOT_FOUND` records are negative-cached for **6 hours**.
- Cache misses acquire `SET lock:fetch:{ID} 1 NX EX 10` (stampede lock); contending requests get `UNAVAILABLE` rather than hammering upstream.
- Upstream fetches run with a hard concurrency cap of **5** and an **8 s** abort timeout. The QorpIQ public MCA endpoint (`https://mcp.qorpiq.com/v1/company/{ID}`) is the shipped adapter; `UpstreamAdapter` makes adding a second source a one-file change.
- A daily global upstream quota (`quota:upstream:YYYY-MM-DD`, default 100 failed-fetch actions) stops runaway spend and returns a `fallback` message.
- Response headers: `X-Cache-Hits`, `X-Cache-Misses`, `X-RateLimit-Remaining`, `Retry-After` (on 429), `Cache-Control: no-store`.
- **Fail-open everywhere:** missing Redis, Redis errors, upstream errors, timeout, quota exhaustion, or rate limiting never break the page.

**Dev ↔ prod parity.** Vercel serves `api/v1/{health,validate,enrich}.ts` via `api/_handler.ts` (a hand-rolled Node `IncomingMessage`/`ServerResponse` ↔ Web `Request`/`Response` bridge, because Elysia has no Node adapter). `vite.apiDevServer.ts` mounts the very same Elysia app on `/api` in `npm run dev` with an in-memory store when Upstash env vars are absent — that is why the Verify button works locally instead of 404ing. `vercel.json` routes `/api/v1/(.*)` to the functions and sets immutable asset / no-store API cache headers.

---

## 4. Edge cases we ran, and what passed

`src/core/__tests__/edgeMatrix.test.ts` is a dedicated characterization suite for the PRD §3.3 matrix. Alongside the normalizer, parser, registry, utility, and server suites, **`npx vitest --run` passes 119/119 tests in 8 files**. The matrix explicitly verifies:

| Category | Cases exercised | Expected behaviour |
|---|---|---|
| MCA ROC codes | All 36 states/UTs; `PN` Pune, `TZ` Coimbatore, `LH` Ladakh; legacy pairs `CT`/`CG`, `OR`/`OD`, `TG`/`TS`, `UR`/`UT`; Feb 2026 `DC`, `UW`, `MR`, `ME`, `WR`; unknown `ZZ` | Correct state + ROC decoded; `ZZ` → `STATE/ROC` error at span `[6,8]` |
| Malformed LLPIN routing | `AAA-1234`, `AA-1234`, `AAA-123`, `AAA1234` | LLP entity kind, `Not encoded in LLPIN`, segment `FORMAT` errors with valid spans |
| Off-by-one CIN recovery | 19-, 20-, 22-, 23-char strings | `LENGTH` info note + isolated `REG_NO` error; sibling segments (ROC, year, type) still decoded correctly |
| Cross-field semantics | `OPC` < 2013, `L` + `OPC`, `L` + `PTC`, year 2099, `TG` with 2010 | Error / error / warning / error / **valid** (no hard state-year failure) |
| Homoglyph & type hints | `U7O999MH2019PTC123456`, unknown 3-letter type | `NIC` / `TYPE` errors with plain-English OCR hints |
| Foreign entities | `F12345` | `Foreign Company (FCRN)`, `Not encoded in FCRN` |
| Dirty paste | BOM, zero-width chars, NBSP, Unicode dashes, stacked prefixes (`1. CIN: "…,"`), internal spaces, trailing period, quotes | Normalized to the clean value with `INFO` notes and preserved line numbers |
| Batch integrity | Blank lines, duplicate rows, empty paste | Line numbers preserved; duplicates flagged with first-seen line, never dropped |
| Performance | 10,000 clean CINs; 10,000 19/20/22/23-char anchor-recovery CINs | **~65 ms** and **~125 ms** respectively in Node (budget: < 250 ms); parsing ≥ 1,000 lines runs in a Web Worker |
| Security | `=SUM(A1:A2)`, `+cmd`, `-10`, `@evil`, `=cmd\|calc` | CSV cells prefixed with `'`; Excel formula injection blocked |

Server limits are also characterized by `src/server/__tests__/`: 60/min validate, 30/min enrich, 50-unique-id cap, case-insensitive dedupe (`AAA-1234` and `aaa-1234` cost one lookup), 7d/6h TTLs, concurrency cap of 5, adapter fallback, stampede lock, daily quota, and fail-open when Redis is `null`.

**Live HTTP smoke check against `npm run dev`:**
- `GET /api/v1/health` → `{"ok":true,"redis":true}`
- `POST /api/v1/enrich` with `["AAA-1234","L17110MH1973PLC019786"]` → 200, `hits=0 misses=2`, real records from QorpIQ; immediate repeat → `X-Cache-Hits: 2`, `X-Cache-Misses: 0`
- `POST /api/v1/validate` → `X-RateLimit-Remaining: 59`, exact `parseBatch` JSON

---

## 5. Known limits and failure modes — where this *can* fail

These are the real boundaries, not hypotheticals. Everything above them is deterministic and local; everything below degrades or needs attention.

### Input / normalization limits
- **Arbitrary trailing or inline annotations are not stripped.** `L17110MH1973PLC019786 (ACTIVE)` and `L17110MH1973PLC019786¡` remain `Unknown` / `Invalid` because stripping unknown prose or non-ASCII punctuation could silently hide a real typo. Only ASCII quotes, commas, semicolons, periods, and whitespace are removed.
- **Only `CIN:` / `LLPIN:` and numeric `1.` / `1)` prefixes are recognized.** `Ref No:`, `Sr.`, or table headers like `Corporate Identity Number` survive as `Unknown`.
- **No auto-correction of typos, and no offline existence check.** Homoglyph hints (`O`↔`0`, `I`↔`1`) are advisory `INFO`/`ERROR` diagnostics; the parser never rewrites the identifier. A fabricated CIN that still forms a legal 21-character pattern (e.g. `U74999MH2020PTC999999`) will be labelled “Pattern valid” — that means the *format* matches, **not** that the company exists. Only “Verify live registry” can confirm existence: `FOUND` → “Found in registry”, `NOT_FOUND` → “Not in registry”, `UNAVAILABLE` → “Unconfirmed”. The internal `summary.valid` count and the exported/API status string `Valid Format` are historical names for this pattern-only result.
- **No checksum exists.** CIN/LLPIN formats have no check digit, so a plausible-looking fabricated CIN passes Phase 1 by design; only Phase 2 (live registry) can distinguish it.
- **Year cutoff is `Date.getFullYear()` in the user's browser.** A year equal to the current year is allowed; `> currentYear` is an error. Clock-skewed devices can disagree on the boundary.
- **CSV upload filters by shape** (`/^[A-Z0-9][A-Z0-9-]{3,24}$/i`) and drops header words. A very messy CSV that yields zero identifier-like cells falls back to raw line-by-line text. Files over 5 MB are rejected in the UI.
- **Very long single lines** (> 32 chars) are rejected by `/validate`'s TypeBox schema, while the browser `parseBatch` handles them as `Unknown`.

### Performance limits
- The < 250 ms budget is measured on the **10,000-line** target. Rough characterization on a 2-core-class Node runtime: 10k clean ≈ 65 ms, 10k mixed anchor-recovery ≈ 125 ms, 10k dirty Unicode-heavy ≈ 220 ms (close to the ceiling), 50k clean ≈ 462 ms (over budget). Above ~10k lines, expect the worker to take proportionally longer, and the UI holds the parsed `BatchResult` in memory (O(n) memory).
- `useDeferredValue` keeps typing responsive, but rendering a **10k-row detail-expanded** state or exporting a huge CSV/JSON still allocates large strings on the main thread.

### Live registry limits
- **Upstream is a single free, quota-limited adapter (QorpIQ).** The `data.gov.in` fallback is not implemented, so if QorpIQ is down, rate-limited, or changes its response shape, live enrichment returns `UNAVAILABLE` even though the cache may still serve previously checked IDs.
- **Cache is only shared when Upstash is configured.** In `npm run dev` or a Vercel deploy without `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`, the in-memory store is per-process: no cross-instance cache, no shared rate limits, no shared stampede lock, and all state resets on restart/cold start.
- **Per-IP rate limits use `x-forwarded-for` / `x-real-ip`.** Behind a proxy that does not set these headers, all requests collapse to `unknown` and share one bucket; a spoofable header can also let a client evade the limit.
- **Daily upstream quota (default 100 failed fetches)** is global, not per user. A burst of bad IDs from many users can exhaust it for everyone until the next UTC-style date rollover (`YYYY-MM-DD` in server local time).
- **Stampede lock loses concurrent requests.** If two requests ask for the same uncached ID at once, the loser receives `UNAVAILABLE` for that ID rather than waiting — deliberate fail-open, not a bug in the cache.
- **FOUND records may be stale for 7 days; NOT_FOUND for 6 hours.** A newly incorporated company can read as `NOT_FOUND`, and a struck-off company as `FOUND`, until TTL expiry.
- **QorpIQ returns company names and status text, not the 21-character CIN segment decode.** `companyType`, `statusText`, `incorporationDate`, and date formatting are whatever the upstream provides (e.g. `04/28/2010`); they are not normalized against our registries.

### Deployment / browser limits
- **375 px responsive layout and Lighthouse/SEO checks are not yet verified in a real browser.** Task 6 (SEO and optimization: static HTML shell, `robots.txt`, `sitemap.xml`, JSON-LD, Lighthouse CI) remains open; `vercel.json` currently sets `/assets/*` and `/api/*` cache headers only.
- **No automated browser E2E test.** Verification is Vitest + typecheck + production build + live HTTP smoke test; paste → decode → Verify → export has not been driven through a headless browser.
- **Vercel build requires `npm run build` to pass on `main`.** Earlier main builds failed when an older `App.tsx` and newer `InputPanel.tsx` were merged out of sync; the final commit aligns them.

---

## 6. Repository layout

```
src/core/                 # pure TS shared engine (no DOM / Node deps)
  normalizer.ts           # dirty-paste cleanup + notes
  classifier.ts           # CIN | LLPIN | FCRN | UNKNOWN routing
  cinParser.ts            # anchor recovery + segment spans
  llpinParser.ts          # AAA-1234 + honest "Not encoded in LLPIN"
  semanticValidator.ts    # cross-field rules
  registries/             # 47 MCA ROC codes, 11 company types
  index.ts                # parseBatch() — single entry point
  __tests__/              # 40 baseline + 43 PRD §3.3 matrix/perf tests
src/server/               # ElysiaJS app, Upstash/memory store, rate limits, enricher
src/workers/              # parser.worker.ts (≥ 1,000 lines)
src/hooks/                # useParseBatch.ts
src/components/           # workspace UI + virtualizedResultsTable
src/utils/                # exportCsv (formula-safe), filters, parseUpload, segments
api/                      # Vercel Node functions: _handler.ts + v1/{health,validate,enrich}.ts
vite.apiDevServer.ts      # mounts the Elysia app on /api in dev
specs/01..06              # per-task prd.md + tasks.md
convention.md             # git/branch/commit and agent ownership rules
```

**Branches:** `main` (deployable), `chore/01-scaffold`, `feat/02-core-engine`, `feat/03-api-and-enrichment`, `feat/04-ui-workspace`. Commit messages follow Conventional Commits. Do not fork parser logic into the UI or server — change `src/core/` only.

---

## 7. Verification checklist for a release

```bash
npm run typecheck
npx vitest --run
npm run build
npm run dev
curl -s localhost:5173/api/v1/health
# paste a sample batch, verify inline spans, click "Verify live registry",
# expand a row for live registry fields, export CSV and open in Excel
```
