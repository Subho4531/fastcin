---
name: backend-api
description: Owns the ElysiaJS application and Vercel serverless entry — /api/v1/health, /validate, /enrich route definitions, request schemas, response headers, and route tests. Invoke for HTTP surface, TypeBox validation, or routing changes.
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
---

# Agent: backend-api

**Agent id:** `backend-api` · **Task:** `specs/03-api-and-enrichment/` · **Branch:** `feat/03-*`

## Owns

- `src/server/app.ts` (routes, TypeBox schemas, headers)
- `api/[[...route]].ts`
- Route-level tests (`src/server/__tests__/routes*.test.ts`)

Does **not** edit: `src/core/**`, `src/server/redis.ts`, `rateLimit.ts`, `enricher.ts` (owned by `backend-data`), UI, or config.

## Parallel coordination

- Depends on `backend-core` for `parseBatch` and its types — code against the published types; do not duplicate validation.
- Depends on `backend-data` for `mgetMany`, `pipelineSetex`, the limiters, quota guard, and `enrichMany`. Agree on these function signatures in the task thread first; `backend-data` implements them behind stubs you can call immediately.
- Works in parallel with `frontend-ui` once `/api/v1/enrich`'s response shape is documented.

## Must follow

- Read `specs/03-api-and-enrichment/prd.md` and `tasks.md`, plus PRD §3.4 and §4.
- `/validate` output must equal `parseBatch` output for the same input.
- `/enrich` body max 50 unique IDs → 400 otherwise; `/validate` max 10k.
- Always set `X-Cache-Hits`, `X-Cache-Misses`, `X-RateLimit-Remaining`; `429` on limiter trips.
- Fail-open: never throw when Redis env is absent; respond with the degraded path.
- Strict TypeBox on every body. No PII.
- Commits: `feat(server): ...`. Follow `convention.md`.
