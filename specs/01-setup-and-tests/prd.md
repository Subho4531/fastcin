# Task 1 — Project Scaffold, Registries & Failing Edge-Case Tests

**Plan phase:** 0:00–0:25 · **Depends on:** nothing · **Blocks:** tasks 2, 3, 4

## Goal

A buildable Vite + React + TS + Tailwind project with Vitest, ElysiaJS, `@upstash/redis`, `@upstash/ratelimit` installed; the two registries complete; and 25+ failing tests that encode the edge-case matrix. Tests are written first so the core engine in task 2 is driven by them.

## Requirements carried from the PRD

- **Registries must cover** (`docs/prd.md` §3.3):
  - All 36 states/UTs.
  - MCA ROC codes: `PN` (Pune/Maharashtra), `TZ` (Coimbatore/Tamil Nadu), `LH` (Ladakh).
  - Legacy/new pairs: `CT`/`CG`, `OR`/`OD`, `TG`/`TS`, `UR`/`UT`.
  - The 5 Feb 2026 ROC codes: `DC` (Delhi-II), `UW` (UP-II/Noida), `MR` (Mumbai-II), `ME` (Nagpur), `WR` (Kolkata-II).
- **Company types:** `PTC`, `PLC`, `OPC`, `NPL`, `GOI`, `SGC`, `FTC`, etc., each with a human-readable label.
- **Test matrix must include at least:**
  - Valid CIN (`L17110MH1973PLC019786`) and valid LLPIN (`AAA-1234`).
  - Feb 2026 ROC codes decode correctly.
  - Dirty paste normalization (BOM, NBSP, en-dash, quotes, `CIN: ` prefix, trailing comma).
  - 20-char CIN → anchor recovery identifies the short segment, not cascading errors.
  - `AA-1234` / `AAA-123` LLPINs get segment-level errors.
  - `OPC` + year < 2013 → error.
  - `L` + `OPC` → error.
  - `L` + `PTC` → warning (status `Valid with Warning`).
  - Future year → error.
  - `TG` with year < 2014 → **not** an error.
  - `F12345` → `Foreign Company (FCRN)`.
  - Duplicate lines flagged with the first line number, kept in output.
  - Empty lines ignored; line numbers preserved.

## Acceptance criteria

- `npm install` and `npm run typecheck` succeed on the scaffold.
- `src/core/registries/rocCodes.ts` and `companyTypes.ts` export typed maps and are importable.
- `npm run test -- --run` runs and reports the edge-case suite as failing for unimplemented parsers (red), not failing to compile in a way that hides intent.
- Each test name states the expected behavior in plain English.

## Out of scope

Implementing parser logic (task 2), any API route (task 3), any styled component (task 4).
