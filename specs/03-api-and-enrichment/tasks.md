# Task 3 — Implementation Steps

- [x] `src/server/redis.ts`
  - [x] Lazy Upstash client from env vars.
  - [x] `mgetMany`, `pipelineSetex` helpers.
  - [x] No-op / unavailable mode when env is missing.
- [x] `src/server/rateLimit.ts`
  - [x] Sliding-window limiter (30/min enrich, 60/min validate).
  - [x] Daily quota guard on `quota:upstream:YYYY-MM-DD`.
  - [x] Stampede lock helper `lock:fetch:{ID}` (SET NX EX 10).
- [x] `src/server/enricher.ts`
  - [x] QorpIQ adapter with timeout.
  - [ ] `data.gov.in` fallback. — *pending: only the QorpIQ adapter ships today; the adapter interface supports a second source.*
  - [x] Concurrency cap of 5.
  - [x] Map upstream errors to fallback shape.
- [x] `src/server/app.ts`
  - [x] `GET /api/v1/health`.
  - [x] `POST /api/v1/validate` (TypeBox body: `{ ids: string[] }`, max 10k).
  - [x] `POST /api/v1/enrich` (TypeBox body: `{ ids: string[] }`, max 50).
  - [x] Set response headers `X-Cache-Hits`, `X-Cache-Misses`, `X-RateLimit-Remaining`.
- [x] `api/v1/{health,validate,enrich}.ts` + `api/_handler.ts` — export Elysia app for Vercel (Node↔Web bridge instead of `api/[[...route]].ts`, since Elysia has no Node adapter).
- [x] `vercel.json` — route `/api/v1/(.*)` → function, everything else → Vite SPA, plus cache headers.
- [x] Add `.env.example` with the Upstash variable names.
- [x] Manual checks with HTTP requests against the dev server (`/api/v1/health`, `/api/v1/validate`, `/api/v1/enrich` including cache hit on second call).
- [x] Commit.

## Verify

```bash
npm run dev   # or: bun run src/server/app.ts
curl -s localhost:3000/api/v1/health
curl -s -X POST localhost:3000/api/v1/validate -H 'content-type: application/json' -d '{"ids":["L17110MH1973PLC019786"]}'
```
