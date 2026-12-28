# Execution Plan: FileSure CIN & LLPIN Checker (Scaled Architecture)

## 1. Tech Stack Decision
- **Frontend:** **React + Vite + TypeScript + Tailwind CSS**
  - Best fit for an interactive, data-heavy single-page utility (live filters, inline error spans, virtualized 10k-row tables, mobile cards, and fast live edits during the 30-min interview).
- **Backend:** **ElysiaJS (TypeScript / Bun-compatible Web Standard Fetch)** deployed as a **Vercel Serverless Function**
  - Shares the exact same `src/core/` TypeScript parser as the frontend (zero validation drift between client and server).
- **Caching & Rate Limiting:** **Upstash Redis** (`@upstash/redis` + `@upstash/ratelimit`)
  - HTTP/REST-based Redis built for serverless—no TCP connection pool exhaustion under concurrent bursts.
- **Testing:** **Vitest** (unit tests for `core/` + edge-case matrix).
- **Hosting:** **Vercel** (single project serving Vite SPA + `/api/*` ElysiaJS serverless functions).

---

## 2. Scaled System Architecture

```text
User Browser (React + Vite + Web Worker)
  ├── Phase 1 (Instant, 0ms server load):
  │     Local `src/core/` parser validates 10,000+ lines in a Web Worker.
  │     Renders virtualized table (desktop) or cards (mobile).
  │
  └── Phase 2 (Optional On-Demand Enrichment):
        POST /api/v1/enrich (chunks of max 50 unique valid IDs)
              │
              ▼
Vercel Serverless Function (ElysiaJS)
  ├── 1. Per-IP Rate Limiter (Upstash Sliding Window: 30 req/min)
  ├── 2. TypeBox Schema Validation + Deduplication
  ├── 3. Batch Redis Lookup: `MGET cin:v1:{id1} cin:v1:{id2} ...` (1 round-trip)
  │        ├── Cache Hits   ──► Return immediately
  │        └── Cache Misses ──► Check Global Daily Quota (`quota:upstream:YYYY-MM-DD`)
  │                              ├── Under Quota ──► Acquire Stampede Lock (`SET NX EX 10`)
  │                              │                   ──► Fetch Upstream (max 5 concurrent)
  │                              │                   ──► Pipelined `SETEX` (7d hit / 6h miss)
  │                              └── Over Quota  ──► Graceful Fallback (`QUOTA_EXCEEDED`)
  └── 4. Response + Observability Headers (`X-Cache-Hits`, `X-Cache-Misses`, `X-RateLimit-Remaining`)
```

### Key Redis Scaling Patterns
1. **Batch `MGET` + Pipelined `SETEX`:** Avoids N+1 Redis round-trips when enriching batches.
2. **Positive + Negative Caching:** 7-day TTL for found records; 6-hour TTL for `NOT_FOUND` to prevent cache penetration from typo-heavy pastes.
3. **Two-Tier Rate Limiting:** Per-IP sliding window + global daily upstream quota guard so free-tier APIs never break the app.
4. **Stampede Protection:** Short-lived `SET lock:fetch:{ID} 1 NX EX 10` prevents concurrent duplicate upstream calls for the same uncached CIN.
5. **Fail-Open Design:** If Redis or upstream APIs are down, deterministic local parsing continues at 100% availability.

---

## 3. Project Folder Structure

```text
filesure-cin-checker/
├── ai-chats/                    # Mandatory: unedited .md exports of all AI chats
├── api/
│   └── [[...route]].ts          # Vercel Serverless entry exporting ElysiaJS app
├── src/
│   ├── core/                    # Pure TS (zero DOM/Node deps; shared by UI & API)
│   │   ├── types.ts             # ParseResult, ValidationIssue, span offsets
│   │   ├── registries/
│   │   │   ├── rocCodes.ts      # All 36 states/UTs + PN, TZ, LH, legacy + Feb 2026 codes
│   │   │   ├── companyTypes.ts  # PTC, PLC, OPC, NPL, GOI, SGC, FTC, etc.
│   │   │   └── nicDivisions.ts  # Optional 2-digit NIC sector descriptions
│   │   ├── normalizer.ts        # BOM, NBSP, Unicode dashes, prefixes, whitespace
│   │   ├── classifier.ts        # Shape heuristics -> CIN | LLPIN | FCRN | UNKNOWN
│   │   ├── cinParser.ts         # Positional + anchor-based off-by-one + OCR hints
│   │   ├── llpinParser.ts       # Segment-level LLPIN diagnostics
│   │   ├── semanticValidator.ts # OPC<2013 error, L+OPC error, L+PTC warning
│   │   ├── index.ts             # parseBatch(rawText) -> BatchResult
│   │   └── __tests__/
│   │       └── parser.test.ts   # 25+ tricky edge-case unit tests
│   ├── server/                  # ElysiaJS backend modules
│   │   ├── app.ts               # /api/v1/health, /api/v1/validate, /api/v1/enrich
│   │   ├── redis.ts             # Upstash Redis client + MGET/pipeline helpers
│   │   ├── rateLimit.ts         # Per-IP sliding window + daily upstream quota guard
│   │   └── enricher.ts          # QorpIQ / data.gov.in adapter with timeout & fallback
│   ├── workers/
│   │   └── parser.worker.ts     # Web Worker for >1,000-line pastes
│   ├── components/
│   │   ├── InputPanel.tsx       # Textarea, sample batch, clear, paste, line counter
│   │   ├── SummaryBar.tsx       # Total / Valid / Warnings / Invalid / Duplicates
│   │   ├── ResultsTable.tsx     # Virtualized table (desktop) + Cards (mobile)
│   │   └── HighlightedCode.tsx  # Inline red underlines using ValidationIssue.span
│   └── utils/
│       └── exportCsv.ts         # Formula-injection-safe CSV & JSON export
├── vercel.json                  # Routes /api/* -> ElysiaJS, /* -> Vite SPA
└── README.md
```

---

## 4. 3-Hour Timeboxed Execution Plan

| Time | Phase | Concrete Tasks |
| :--- | :--- | :--- |
| **0:00 – 0:25** | **1. Setup & Edge-Case Tests** | Scaffold Vite + React + TS + Tailwind + Vitest + ElysiaJS + `@upstash/redis` + `@upstash/ratelimit`. Build `rocCodes.ts` (including `PN`, `TZ`, `LH`, and Feb 2026 `DC`, `UW`, `MR`, `ME`, `WR`) and `companyTypes.ts`. Write 25+ failing Vitest tests covering all edge cases first. |
| **0:25 – 1:05** | **2. Shared `core/` Engine** | Implement `normalizer.ts`, `classifier.ts`, `cinParser.ts` (with anchor recovery for 19–23 char CINs + OCR homoglyph hints), `llpinParser.ts`, and `semanticValidator.ts`. Run `vitest` until 100% green. |
| **1:05 – 1:40** | **3. ElysiaJS + Upstash Redis** | Build `src/server/` and `api/[[...route]].ts`. Implement `/api/v1/validate` and `/api/v1/enrich` with `MGET` batch cache, positive/negative TTLs, per-IP rate limiting, daily quota guard, and fail-open fallback. |
| **1:40 – 2:20** | **4. CA-Grade React UI** | Build the workspace with FileSure-inspired trust palette (crisp white, deep slate `#0F172A`, royal blue `#1D4ED8`, emerald/amber/rose status pills). Add Sample Batch button, filter tabs, `HighlightedCode` error spans, optional "Verify Live Registry" trigger with cache-hit badges, mobile card view, and formula-safe CSV export. |
| **2:20 – 2:40** | **5. Scale, Test & Deploy** | Add Web Worker + `@tanstack/react-virtual` for 10,000-line pastes. Test empty state, messy pastes, 10k lines, and 375px mobile width. Deploy to Vercel with Upstash Redis env vars and verify `X-Cache-Hits` / `429` headers. |
| **2:40 – 3:00** | **6. AI Chats & Video** | Export all unedited AI chats as `.md` into `ai-chats/`, verify your prompts are intact, write `README.md`, and record a 6–7 min unscripted walkthrough video. |

---

## 5. Free API Strategy (Enrichment Layer)
- **Primary Engine:** 100% local deterministic parsing (instant, offline-capable, handles 10,000 lines).
- **Optional Enrichment Adapter:**
  - **QorpIQ Public MCA REST API** (`GET https://mcp.qorpiq.com/v1/company/{id}`): Free, no API key required, covers 3.9M+ companies & LLPs, rate-limited to 100 calls/day per IP. Protected by our Upstash Redis 7-day cache + daily quota guard.
  - **`data.gov.in` (OGD MCA Master Data):** Free with instant API key; monthly refresh cadence—useful as a secondary fallback or bulk seed.

---

## 6. Walkthrough Video Outline (6–7 Min, Unscripted)
1. **Live Demo (1.5 min):** Empty state → Sample Batch → messy paste (valid CIN, LLPIN with en-dash, 20-char typo, `OPC` from 2010, Feb 2026 `MR` code) → filter Invalid → inline red highlights → optional Redis-cached live lookup → mobile view → CSV export.
2. **Architecture & Scaling (1.5 min):** Trace one CIN through `core/` + Web Worker; explain why ElysiaJS shares `core/` and how Upstash Redis (`MGET`, positive/negative TTL, rate limiting, fail-open) scales multi-user enrichment on Vercel.
3. **Key Decisions (1 min):** Deterministic core vs. MCA scraping; ROC codes vs. ISO states; LLPIN honesty.
4. **AI Steering & Real Fixes (2 min):** Show how you prompted in phases (LLD → tests → code) and walk through a real mistake the AI made (e.g., naive regex, missing ROC codes, or hard-failing `L+PTC`) and how you caught and fixed it.

---

## 7. Pre-Submission Checklist
- [ ] Live Vercel URL opens in Incognito with zero login required.
- [ ] Public GitHub repo contains all code, `README.md`, `prd.md`, `plan.md`, and `ai-chats/*.md`.
- [ ] Every `.md` file in `ai-chats/` verified to contain your full, unedited prompts (no PDFs, no screenshots, no AI summaries).
- [ ] Video is under 10 minutes, camera on, screen shared, conversational (no script reading).
- [ ] Submitted before **Tuesday, 29 December at 11:59 PM IST**.