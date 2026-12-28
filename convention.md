# Git & Repository Conventions

Maintained by the **devops-repo** agent. Every agent and human follows this file. If a rule here conflicts with `CLAUDE.md`, this file wins for git mechanics.

## Branching

`main` is always deployable. No direct pushes to `main` except by devops for release/version commits.

| Branch | Purpose | Owner |
|---|---|---|
| `main` | Protected, deployable | devops-repo |
| `feat/<task>-<slug>` | Feature work, e.g. `feat/02-core-anchor-recovery` | task owner |
| `fix/<slug>` | Bug fixes | whoever owns the failing area |
| `chore/<slug>` | Tooling, deps, config, docs | devops-repo |
| `spike/<slug>` | Throwaway experiments, never merged | anyone |

- Branch from an up-to-date `main`: `git switch main && git pull --ff-only && git switch -c feat/...`
- Branch lifetime: under 24 hours. Rebase on `main` before opening a PR, never merge `main` into a feature branch.
- One task per branch. Do not bundle unrelated changes.

## Commits

Conventional Commits, imperative mood, lowercase subject, ≤ 72 chars:

```
<type>(<scope>): <subject>

<body: why, not what>

Co-Authored-By: Claude Code <noreply@anthropic.com>
```

- Types: `feat`, `fix`, `test`, `refactor`, `docs`, `chore`, `perf`, `build`, `ci`.
- Scopes: `core`, `registries`, `ui`, `server`, `cache`, `worker`, `specs`, `docs`, `repo`.
- One logical change per commit. Tests for behavior changes land in the same commit or the immediately following one.
- Never commit: `.env*` (except `.env.example`), `node_modules`, `dist`, `.vercel`, editor files, secrets, generated caches.
- Never rewrite history on `main`. Rewrite on feature branches only, and only before review.

## Pull requests

- Every change reaches `main` through a PR, even solo work — it is the review record.
- Title = the squash commit subject. Body: what changed, why, how to verify, linked `specs/<task>/tasks.md` checkbox.
- Required before merge, in order:
  1. `npm run typecheck`
  2. `npm run test -- --run`
  3. `npm run build`
  4. Devops review of: folder placement, no logic duplicated out of `src/core/`, no secrets, docs updated.
- Squash-merge. Delete the branch after merge.
- Keep PRs under ~400 changed lines where possible; split otherwise.

## Agent ownership & parallel work

Work splits across five agents with fixed ownership. Each agent has a definition in `.claude/agents/` and must not edit files it does not own; cross-cutting changes go through **devops-repo**.

| Agent id | Owns |
|---|---|
| `backend-core` | `src/core/**` (parsers, registries, types, tests) |
| `backend-api` | `src/server/app.ts`, `api/`, route tests |
| `backend-data` | `src/server/redis.ts`, `rateLimit.ts`, `enricher.ts` |
| `frontend-ui` | `src/components/**`, `src/App.tsx`, `src/hooks/**`, `src/utils/**`, styles |
| `devops-repo` | `package.json`, lockfile, `tsconfig*`, `vitest.config.*`, `vercel.json`, `.github/**`, `specs/**`, `docs/**`, `README.md`, `convention.md`, `CLAUDE.md`, `.claude/**`, env templates, branch/PR hygiene, releases, `public/robots.txt`, `public/sitemap.xml`, `index.html` head/JSON-LD, Lighthouse CI |

Rules for parallel work:

1. **Claim a task before starting.** Comment on the task (or PR) with the agent id and the branch name.
2. **Own your files.** If a change needs a file owned by another agent, send the request rather than editing it. `devops-repo` arbitrates.
3. **Shared contracts are frozen.** `src/core/types.ts` and the API response shapes are owned by `backend-core`; changing them requires a `feat(core):` PR and a note in the task spec before dependents proceed.
4. **Sync often.** Rebase on `main` before pushing. Two branches must never both modify `package.json` silently — devops lands dependency changes first.
5. **Small PRs, short lives.** Parallel branches that live long diverge; land incrementally behind no-op defaults.

## Releases & deployment

- `devops-repo` tags: `v0.1.0` scaffold, `v0.2.0` core engine, `v0.3.0` API + enrichment, `v1.0.0` shipped UI.
- Vercel deploys `main` to production and every PR to a preview URL. A failing preview build blocks merge.
- After task 5's deploy, task 6 owns the SEO/optimization gate: Lighthouse CI on the preview must meet the mobile budget, and `index.html` must keep a static `<h1>` and meta tags — PRs that move content out of the static shell fail review.
- Env vars are set in the Vercel dashboard, never in the repo. New vars are added to `.env.example` in the same PR that uses them.

## Specs & docs

- `specs/` is the source of truth for what is being built; `docs/prd.md` and `docs/plan.md` are the upstream requirements.
- Every behavior change updates the relevant `specs/<task>/prd.md` in the same PR.
- Check off `tasks.md` items as they land; do not delete them.

## README upkeep (devops-repo)

The project `README.md` is a standing `devops-repo` duty, not a task in `specs/`. Keep it current at these points:

1. **After the API lands** — write the first full pass: description, stack, architecture diagram (synced with `docs/plan.md` §2), repo layout, local setup, env vars, `/api/v1/*` reference, edge cases, design decisions.
2. **After the UI lands** — add the user-facing flows and refresh the architecture diagram if `core/` consumption changed.
3. **After deploy** — replace the live-URL placeholder and add verified production behavior (headers, rate-limit responses).
4. **On every PR that changes setup, env vars, scripts, folder layout, or the API table** — update the README in that same PR.

Rules: every path in the README must exist; setup steps must reproduce on a clean clone; never document planned-but-absent files.
