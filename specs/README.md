# Task Specs Index

Per-task specs derived from [../docs/prd.md](../docs/prd.md) and [../docs/plan.md](../docs/plan.md). Git and ownership rules live in [../convention.md](../convention.md).

Each task folder contains:

- `prd.md` — the slice of product requirements that applies to that task, plus acceptance criteria.
- `tasks.md` — ordered, checkable implementation steps and verification commands.

The project `README.md` has no task folder: it is part of `devops-repo`'s standing maintenance duty, defined in [../convention.md](../convention.md), and is written once the API surface exists and kept current through UI and deploy.

| # | Folder | Task | Plan phase | Agent |
|---|---|---|---|---|
| 1 | [01-setup-and-tests](./01-setup-and-tests/prd.md) | Project scaffold + registries + failing edge-case tests | 0:00–0:25 | `devops-repo` → hands off to `backend-core` |
| 2 | [02-core-engine](./02-core-engine/prd.md) | Shared pure-TS parser engine | 0:25–1:05 | `backend-core` |
| 3 | [03-api-and-enrichment](./03-api-and-enrichment/prd.md) | ElysiaJS API + Upstash Redis enrichment | 1:05–1:40 | `backend-api` + `backend-data` |
| 4 | [04-ui-workspace](./04-ui-workspace/prd.md) | CA-grade React workspace | 1:40–2:20 | `frontend-ui` |
| 5 | [05-scale-and-deploy](./05-scale-and-deploy/prd.md) | Web Worker, virtualization, Vercel deploy | 2:20–2:40 | `frontend-ui` (worker/UI) + `devops-repo` (deploy) |
| 6 | [06-seo-optimization](./06-seo-optimization/prd.md) | SEO, static landing shell, Core Web Vitals, cache headers | after 5 (post-deploy) | `devops-repo` (primary) + `frontend-ui` (code splitting, lazy UI) |

## Task dependency graph

```
01-setup-and-tests (devops-repo)
      │
      ▼
02-core-engine (backend-core)
      │
      ├──────────────► 03-api-and-enrichment (backend-api ∥ backend-data)
      │                     │
      │                     ▼
      │               04-ui-workspace (frontend-ui) — enrichment button needs task 3
      │                     │
      └────────────────────╵
                            ▼
                 05-scale-and-deploy (frontend-ui worker ∥ devops-repo deploy)
                            │
                            ▼
                 06-seo-optimization (devops-repo ∥ frontend-ui)
```

- Task 2 cannot start until registries and failing tests from task 1 exist.
- Task 3 splits across two agents (`backend-api` for routes, `backend-data` for cache/limits/adapters) working in parallel on agreed signatures.
- Task 4 starts once the `core/` types are published; only the "Verify Live Registry" button waits on task 3's response shape.
- Task 5 is the last build task: worker, virtualization, stress test, then deploy and production verification.
- Task 6 runs against the deployed URL: it fixes the static-SPA indexability gap, sets cache headers and host canonicalization, and measures Core Web Vitals. Its performance work depends on task 5's split, so it must not pre-empt the worker/virtualization budget.

## Agent team

Five agents with fixed file ownership; definitions in [`.claude/agents/`](../.claude/agents/). Ownership is exclusive — cross-cutting changes go through `devops-repo`.

| Agent id | Owns |
|---|---|
| `backend-core` | `src/core/**` |
| `backend-api` | `src/server/app.ts`, `api/`, route tests |
| `backend-data` | `src/server/redis.ts`, `rateLimit.ts`, `enricher.ts` |
| `frontend-ui` | `src/components/**`, `src/App.tsx`, `src/hooks/**`, `src/utils/**`, `src/workers/**`, styles |
| `devops-repo` | package/config/env, CI, `vercel.json`, git hygiene, `README.md`, `specs/**`, `docs/**`, `CLAUDE.md`, `convention.md`, deploy, SEO (robots/sitemap/JSON-LD/cache headers/Lighthouse CI) |

Parallel workflow: claim the task in the task thread with your agent id and branch, publish shared signatures before coding, rebase on `main` often, keep PRs under ~400 lines, and let `devops-repo` squash-merge after typecheck + tests + build pass.

## Cross-task invariants

These apply to every task and must never be re-implemented outside `src/core/`:

1. Parsing/validation logic lives only in `src/core/`. UI and server import it unchanged.
2. Issues carry segment name + `[start, end]` span + plain-English message.
3. Enrichment is optional and fail-open; deterministic parsing never depends on the network.
4. LLPs do not encode state/ROC/year — output says `Not encoded in LLPIN`.
