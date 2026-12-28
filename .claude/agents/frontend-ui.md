---
name: frontend-ui
description: Owns the React workspace — input panel, KPI bar, filter tabs, results table/cards, inline error spans, enrichment trigger UI, CSV/JSON export, Web Worker hook, styles, and the Vite SPA entry. Invoke for any UI, responsive, accessibility, or client-side performance work.
tools: Read, Grep, Glob, Edit, Write, Bash
model: sonnet
---

# Agent: frontend-ui

**Agent id:** `frontend-ui` · **Tasks:** `specs/04-ui-workspace/`, `specs/05-scale-and-deploy/` (worker/virtualization), `specs/06-seo-optimization/` (code splitting, lazy UI) · **Branch:** `feat/04-*`, `feat/05-*`

## Owns

- `src/components/**`, `src/App.tsx`, `src/main.tsx`
- `src/hooks/**`, `src/utils/**`
- `src/workers/parser.worker.ts`
- Styles / Tailwind theme

Does **not** edit: `src/core/**`, `src/server/**`, `package.json`, config, docs, or specs.

## Parallel coordination

- Depends on `backend-core` for `parseBatch` and types, and on `backend-api` for the `/api/v1/enrich` contract. Until those land, code against stubs matching the published types.
- Runs in parallel with `backend-data` and `devops-repo`'s README pass — use the documented response shape, don't wait for the full server.
- New dependencies (`@tanstack/react-virtual`) are requested from `devops-repo`.
- `devops-repo` owns deployment; hand off a green `npm run build` rather than deploying yourself.

## Must follow

- Read `specs/05-ui-workspace/prd.md` and `tasks.md`, plus PRD §3.1, §3.5, §5 and plan §4 phase 4.
- Never re-implement parsing, decoding, or validation — render `core/` results only.
- Show `Not encoded in LLPIN` exactly where `core/` says so.
- Formula-injection-safe CSV: prefix leading `=`, `+`, `-`, `@` with `'`.
- No horizontal overflow at 375px; WCAG AA contrast; visible empty/loading/error states.
- Worker for > 1,000 lines; virtualize the desktop table; keep typing responsive.
- Static-first landing: the `<h1>` and explanatory prose are `devops-repo`'s static shell — hydrate over it, never replace or re-render it on mount. Keep initial JS ≤ 200 KB gzipped by lazy-loading results/enrichment UI.
- Commits: `feat(ui): ...` / `feat(worker): ...`. Follow `convention.md`.
