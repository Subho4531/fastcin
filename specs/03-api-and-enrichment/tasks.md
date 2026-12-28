# Task 3 — Implementation Steps

- [ ] `src/server/redis.ts`
  - [ ] Lazy Upstash client from env vars.
  - [ ] `mgetMany`, `pipelineSetex` helpers.
  - [ ] No-op / unavailable mode when env is missing.
- [ ] `src/server/rateLimit.ts`
  - [ ] Sliding-window limiter (30/min enrich, 60/min validate).
  - [ ] Daily quota guard on `quota:upstream:YYYY-MM-DD`.
  - [ ] Stampede lock helper `lock:fetch:{ID}` (SET NX EX 10).
- [ ] `src/server/enricher.ts`
  - [ ] QorpIQ adapter with timeout.
  - [ ] `data.gov.in` fallback.
  - [ ] Concurrency cap of 5.
  - [ ] Map upstream errors to fallback shape.
- [ ] `src/server/app.ts`
  - [ ] `GET /api/v1/health`.
  - [ ] `POST /api/v1/validate` (TypeBox body: `{ ids: string[] }`, max 10k).
  - [ ] `POST /api/v1/enrich` (TypeBox body: `{ ids: string[] }`, max 50).
  - [ ] Set response headers `X-Cache-Hits`, `X-Cache-Misses`, `X-RateLimit-Remaining`.
- [ ] `api/[[...route]].ts` — export Elysia app for Vercel.
- [ ] `vercel.json` — route `/api/*` → function, everything else → Vite SPA.
- [ ] Add `.env.example` with the Upstash variable names.
- [ ] Manual checks with `curl` against a local run.
- [ ] Commit.

## Verify

```bash
npm run dev   # or: bun run src/server/app.ts
curl -s localhost:3000/api/v1/health
curl -s -X POST localhost:3000/api/v1/validate -H 'content-type: application/json' -d '{"ids":["L17110MH1973PLC019786"]}'
```
