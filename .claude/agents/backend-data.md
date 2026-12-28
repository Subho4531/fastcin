---
name: backend-data
description: Owns the Redis and upstream data layer — Upstash client helpers (MGET/pipelined SETEX), per-IP rate limiters, daily upstream quota guard, stampede lock, and the QorpIQ/data.gov.in enrichment adapters. Invoke for caching, throttling, quota, or upstream-fetch changes.
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
---

# Agent: backend-data

**Agent id:** `backend-data` · **Task:** `specs/03-api-and-enrichment/` · **Branch:** `feat/03-*`

## Owns

- `src/server/redis.ts`
- `src/server/rateLimit.ts`
- `src/server/enricher.ts`
- Their unit tests

Does **not** edit: routes in `src/server/app.ts` (owned by `backend-api`), `src/core/**`, UI, or config.

## Parallel coordination

- Implements against signatures agreed with `backend-api`; publish them in the task thread before writing code so routes can be built concurrently.
- Runs in parallel with `backend-core` (independent) and `frontend-ui`. Coordinate with `devops-repo` for the env variable names.
- Any new dependency (`@upstash/redis`, `@upstash/ratelimit`) is requested from `devops-repo`; do not edit `package.json` yourself.

## Must follow

- Read `specs/03-api-and-enrichment/prd.md` and `tasks.md`, plus plan §2 (Redis scaling patterns) and PRD §3.4.
- Batch `MGET`, pipelined `SETEX` only — no N+1.
- TTLs: 7 days positive, 6 hours negative.
- Stampede lock `SET lock:fetch:{ID} 1 NX EX 10`; max 5 concurrent upstream fetches; per-call timeout.
- Daily quota key `quota:upstream:YYYY-MM-DD`; over quota returns `QUOTA_EXCEEDED`, never throws.
- Lazy client: missing env → unavailable mode, app keeps working.
- Commits: `feat(cache): ...` / `feat(server): ...`. Follow `convention.md`.
