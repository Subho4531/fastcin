# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Current state

Implemented and pushed to `https://github.com/Subho4531/fastcin`: Vite 7 + React 19 + TS 5.9 + Tailwind v4 SPA, pure-TS parsing core, Web Worker + virtualized results UI, ElysiaJS API with Upstash-backed enrichment, Vercel serverless wiring, and `README.md` documenting the full workflow, edge-case matrix, and known limits. `main` is deployable; `docs/prd.md`, `docs/plan.md`, and `specs/01..06` remain the source of truth for scope. Task 6 (SEO/optimization) and the `data.gov.in` fallback adapter are still open — see README §5.

## What this is

"FastCIN" / "FileSure CIN & LLPIN Checker": a web tool where CAs/lawyers/business owners paste a batch of Indian **CIN**s (Corporate Identity Numbers), **LLPIN**s, and **FCRN**s (one per line), and get deterministic structural validation, decoding (entity type, listing status, state/ROC, year), and exact per-segment error diagnostics. Optional on-demand "live registry" enrichment is layered on top.

## Commands

```bash
npm install
npm run dev                 # Vite dev server; also serves /api/v1/* locally
npm run build               # typecheck + production build
npm run preview             # serve production build locally
npm test                    # Vitest (watch)
npx vitest --run            # Vitest single pass (CI) — 119 tests
npx vitest --run src/core/__tests__/edgeMatrix.test.ts   # PRD §3.3 matrix
npx vitest --run -t "OPC before 2013"                    # single test by name
npm run typecheck           # tsc --noEmit
```

Vercel serves the Vite SPA at `/` and ElysiaJS at `/api/v1/*` from one project (`api/_handler.ts` + `api/v1/{health,validate,enrich}.ts` + `vercel.json`). `vite.apiDevServer.ts` mounts the same Elysia app in dev with an in-memory store when Upstash env vars are absent. Env vars for shared production cache/rate limits: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (see `.env.example`).

## Architecture (the parts that span multiple files)

**One parser, two consumers.** `src/core/` is pure TypeScript with zero DOM/Node/browser dependencies. It is imported unchanged by the React UI (run inside a Web Worker for large pastes), by the Vitest suite, and by the ElysiaJS server (`src/server/app.ts`). Any behavior change to parsing must be made in `core/` only — never fork validation logic into the UI or server. This shared-core rule is the core architectural constraint of the project.

**Parsing pipeline** (all in `src/core/`):
1. `normalizer.ts` — cleans dirty pastes: BOM, NBSP, zero-width chars, Unicode dashes → `-`, quotes, trailing commas, case → uppercase, strips list prefixes (`CIN: `, `1. `). Tracks what was cleaned per line and preserves original line numbers; duplicates are flagged, never dropped.
2. `classifier.ts` — routes by shape: `CIN | LLPIN | FCRN | UNKNOWN`. Anything 5–10 chars **or containing a hyphen** goes to `LlpinParser` so malformed LLPINs get segment diagnostics instead of `Unknown`. `^F\d{5}$` is a Foreign Company (FCRN).
3. `cinParser.ts` / `llpinParser.ts` — segment-level parsing with per-issue `[start, end]` character spans for inline UI underlining. CINs of 19–23 chars use **anchor recovery** (locate the 3-letter type and 4-digit year, infer which segment is short/long) rather than naive positional slicing.
4. `semanticValidator.ts` — cross-field rules: `OPC` + year < 2013 → error; `L` (listed) + `OPC` → error; `L` + `PTC` → warning; future year → error. Do **not** hard-fail state/year mismatches (MCA re-coding / re-domiciliation is legitimate).
5. `index.ts` — `parseBatch(rawText): BatchResult`, the single entry point used everywhere.

**Registries** (`src/core/registries/`): `rocCodes.ts` holds all 36 states/UTs **plus MCA-specific ROC codes** (`PN` Pune, `TZ` Coimbatore, `LH` Ladakh, legacy pairs `CT`/`CG`, `OR`/`OD`, `TG`/`TS`, `UR`/`UT`, and the 5 Feb-2026 codes `DC`, `UW`, `MR`, `ME`, `WR`). CINs encode MCA ROC codes, not ISO state codes — treating them as ISO codes is a predictable bug. `companyTypes.ts` maps `PTC`, `PLC`, `OPC`, `NPL`, `GOI`, `SGC`, etc. Notes should be plain-English and actionable (e.g. OCR homoglyph hints `O`↔`0`, `I`↔`1`).

**Honesty about LLPs:** state/ROC and incorporation year are *not encoded* in an LLPIN. Output must say "Not encoded in LLPIN" rather than guessing.

**Server** (`src/server/`, mounted by `api/v1/*.ts` on Vercel and `vite.apiDevServer.ts` in dev): ElysiaJS with TypeBox validation.
- `GET /api/v1/health` — liveness + Redis connectivity.
- `POST /api/v1/validate` — stateless batch validation using `core/`; per-IP 60 req/min.
- `POST /api/v1/enrich` — ≤50 unique valid IDs; per-IP 30 req/min; Upstash Redis `MGET` batch cache (7d positive / 6h negative TTL), daily global upstream quota guard, `SET NX EX 10` stampede lock, max 5 concurrent upstream fetches; responds with `X-Cache-Hits` / `X-Cache-Misses` / `X-RateLimit-Remaining`.
- The QorpIQ public MCA API is the only shipped upstream adapter (`data.gov.in` fallback still open) — always fail-open: if Redis or upstream is down, the app still works locally and enrichment degrades to "Registry check unavailable — showing structural decode".

**UI** (`src/components/`): `ResultsTable.tsx` is virtualized (`@tanstack/react-virtual`) on desktop and `ResultCards.tsx` stacks on mobile. `HighlightedCode.tsx` renders `ValidationIssue.span` as inline red underlines. `VerifyRegistryButton.tsx` posts ≤50-ID chunks and emits a `Map<string, RegistryData>` via `onEnriched` so `RowDetail.tsx` can display live fields. `src/workers/parser.worker.ts` handles large pastes (≥1,000 lines) off the main thread; target < 250 ms for 10,000 lines. `src/utils/exportCsv.ts` sanitizes Excel formula injection (prefix cells starting with `=`, `+`, `-`, `@`, tab, CR with `'`).

## Project constraints worth remembering

- Performance budgets and edge-case coverage are graded: 10k-line paste < 250 ms in a worker, 60 fps scrolling, no horizontal overflow at 375 px (375 px check still unverified in a browser).
- `src/core/__tests__/edgeMatrix.test.ts` characterizes the `docs/prd.md` §3.3 edge-case matrix and the performance budget; README §5 lists every known failure/limiting case honestly.
- `convention.md` defines branch-per-task ownership, Conventional Commits, README upkeep, and agent roles.
- `ai-chats/*.md` must contain unedited exports of AI conversations — do not summarize or rewrite them.
