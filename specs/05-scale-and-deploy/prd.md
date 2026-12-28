# Task 5 — Scale, Performance & Deploy

**Plan phase:** 2:20–2:40 · **Depends on:** tasks 3, 4 · **Blocks:** nothing

## Goal

Make 10,000-line pastes smooth, verify the whole app under stress, and ship to Vercel with Upstash configured.

## Requirements carried from the PRD (§5, plan §2, §4 phase 5)

### Performance

- Parse 10,000 lines in **< 250 ms**, **off the main thread** via `src/workers/parser.worker.ts`.
- Worker only for pastes > 1,000 lines; small pastes stay on the main thread.
- Smooth 60 fps scrolling via `@tanstack/react-virtual` row virtualization on desktop.

### Resilience

- Fail-open guarantees hold in production: app works with Redis env vars unset.
- Test empty state, messy pastes, 10k lines, and 375px mobile width.
- Verify `X-Cache-Hits` / `X-Cache-Misses` / `X-RateLimit-Remaining` and `429` behavior on the deployed URL.

### Deployment

- Single Vercel project: Vite SPA at `/`, ElysiaJS at `/api/*` (`vercel.json`).
- Set `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and the upstream API key if used.

## Acceptance criteria

- 10,000-line paste renders and scrolls smoothly; parsing does not block typing.
- Main-thread-freeze check: UI stays responsive while the worker runs.
- Deployed URL opens in Incognito with zero login.
- Header assertions pass against production.
- 375px view has no horizontal overflow.

## Out of scope

Project README (owned by `devops-repo`; see [convention.md](../../convention.md)).
