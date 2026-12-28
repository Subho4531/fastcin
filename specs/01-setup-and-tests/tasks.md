# Task 1 — Implementation Steps

- [x] Initialize the repo: `git init`, `npm init`, `.gitignore` (node_modules, dist, .vercel, .env*).
- [x] Scaffold Vite React-TS app.
- [x] Add Tailwind CSS.
- [x] Install dev deps: `vitest`, `typescript`, `@types/*`.
- [x] Install runtime deps: `elysia`, `@upstash/redis`, `@upstash/ratelimit`.
- [x] Add scripts to `package.json`: `dev`, `build`, `preview`, `typecheck`, `test`.
- [x] Add `vitest.config.ts` with the `src` alias.
- [x] Add `tsconfig.json` with `strict: true`, path alias `@/` → `src/`.
- [x] Create folder skeleton from plan §3: `src/core/registries`, `src/core/__tests__`, `src/server`, `src/workers`, `src/components`, `src/utils`, `api/`, `ai-chats/`.
- [x] Write `src/core/types.ts`: `ParseResult`, `ValidationIssue` (`segment`, `span: [start, end]`, `severity`, `message`), `BatchResult`.
- [x] Write `src/core/registries/rocCodes.ts` with every code and state pair listed in the PRD.
- [x] Write `src/core/registries/companyTypes.ts` with all company type codes from the PRD.
- [ ] Optionally add `src/core/registries/nicDivisions.ts` (2-digit NIC sector descriptions). — *not added; optional and not needed for validation.*
- [x] Write `src/core/__tests__/parser.test.ts` with 25+ tests covering the PRD §3.3 matrix.
- [x] Write `src/core/__tests__/normalizer.test.ts` with the dirty-paste cases.
- [x] Stub `parseBatch` in `src/core/index.ts` so tests fail on assertions, not on missing modules. — *stubbed, then implemented under task 2 in the same change.*
- [x] Run `npm run test -- --run` and confirm tests are red for the expected reasons. — *confirmed red (31 failing) before implementation, green (40/40) after.*
- [x] Commit.

## Verify

```bash
npm run typecheck
npm run test -- --run
```
