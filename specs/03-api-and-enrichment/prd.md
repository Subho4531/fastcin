# Task 3 — ElysiaJS API + Upstash Redis Enrichment

**Plan phase:** 1:05–1:40 · **Depends on:** task 2 · **Blocks:** tasks 4, 5

## Goal

Serve `/api/v1/*` from an ElysiaJS app deployed as a Vercel serverless function, sharing `core/`. Implement stateless validation and an optional enrichment path that is cached, rate-limited, quota-guarded, stampede-protected, and fail-open.

## Requirements carried from the PRD (§3.4, §4, §5)

### Endpoints

| Endpoint | Method | Purpose | Limits |
|---|---|---|---|
| `/api/v1/health` | GET | Liveness + Redis connectivity | none |
| `/api/v1/validate` | POST | Stateless batch deterministic validation via `core/` | 60 req/min per IP |
| `/api/v1/enrich` | POST | Enrich up to 50 unique valid IDs | 30 req/min per IP; daily global upstream quota |

### Enrichment pipeline (in order)

1. Per-IP sliding-window rate limit; respond `429` when exceeded.
2. TypeBox schema validation; dedupe IDs within the request.
3. Batch `MGET cin:v1:{id} ...` — one round trip.
4. Cache hits → return immediately.
5. Cache misses → check global daily quota key `quota:upstream:YYYY-MM-DD`.
6. Under quota → acquire stampede lock `SET lock:fetch:{ID} 1 NX EX 10`.
7. Fetch upstream (QorpIQ `https://mcp.qorpiq.com/v1/company/{id}`, fallback `data.gov.in`), max 5 concurrent, with timeout.
8. Pipelined `SETEX` — 7 days positive, 6 hours negative.
9. Over quota → graceful `QUOTA_EXCEEDED` fallback.

### Response headers

`X-Cache-Hits`, `X-Cache-Misses`, `X-RateLimit-Remaining`.

### Non-functional

- Fail-open: if Redis or upstream is down, deterministic parsing still works; client shows `Registry check unavailable — showing structural decode`.
- No PII storage.
- Strict TypeBox input validation.

## Acceptance criteria

- `GET /api/v1/health` returns `{ ok: true, redis: true|false }`.
- `/api/v1/validate` matches `parseBatch` output for the same input (no drift).
- `/api/v1/enrich` with 60 IDs rejects with a 400.
- Second identical `/api/v1/enrich` call returns hits and `X-Cache-Hits` > 0.
- With `UPSTASH_REDIS_REST_URL` unset, enrichment degrades gracefully rather than throwing.

## Out of scope

Frontend trigger button (task 4), load testing (task 5).
