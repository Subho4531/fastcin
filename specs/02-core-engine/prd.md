# Task 2 — Shared `core/` Parser Engine

**Plan phase:** 0:25–1:05 · **Depends on:** task 1 · **Blocks:** tasks 3, 4, 5

## Goal

Implement the pure-TypeScript parser so every test from task 1 passes. This is the only place validation logic may live.

## Requirements carried from the PRD

### Input & normalization (§3.1)

- Strip whitespace, BOM `\uFEFF`, NBSP `\u00A0`, zero-width spaces, surrounding quotes, trailing commas.
- Normalize Unicode dashes (`–`, `—`, `−`) to `-`.
- Uppercase.
- Strip list prefixes `CIN: `, `LLPIN: `, `1. ` and emit a soft `INFO`/`WARNING` note saying what was cleaned.
- Preserve original line numbers. Flag duplicates (`Duplicate — first seen on line X`) without dropping rows.

### Decoding & validation (§3.2)

For each non-empty line produce:

1. **Validity status:** `Valid Format` | `Valid with Warning` | `Invalid`.
2. **Entity kind:** `Company` | `LLP` | `Foreign Company (FCRN)` | `Unknown`.
3. **Listing status:** `Listed` | `Unlisted` | `Not Applicable`.
4. **State & ROC:** e.g. `Maharashtra (ROC Pune)`; for LLPs `Not encoded in LLPIN`.
5. **Year:** CIN year; for LLPs `Not encoded in LLPIN`.
6. **Company type:** human-readable.
7. **Error diagnostics:** report *every* issue, never pass/fail a single regex. Each issue has:
   - segment: `LENGTH`, `LISTING`, `NIC`, `STATE/ROC`, `YEAR`, `TYPE`, `REG_NO`, `FORMAT`
   - span `[start, end]`
   - actionable message with OCR homoglyph hints (`O`↔`0`, `I`↔`1`) where relevant.

### Routing & recovery (§3.3)

- 5–10 char strings, or anything containing a hyphen → `LlpinParser`.
- `^F\d{5}$` → `Foreign Company (FCRN)`.
- 19–23 char CINs → anchor on the 3-letter company type and 4-digit year to locate *which* segment is short/long.
- Semantic rules: `OPC` + year < 2013 → error; `L` + `OPC` → error; `L` + `PTC` → warning; future year → error; state/year mismatch is **not** an error.

### Performance (§5)

`parseBatch` of 10,000 lines must complete in < 250 ms and must not touch DOM/Node APIs.

## Acceptance criteria

- All task-1 tests green.
- `parseBatch` has zero imports of browser/Node modules (lint or inspection).
- Every issue returned has a non-empty message and a span within the original line.
- Duplicates and empty lines behave exactly as specified.

## Out of scope

Web Worker wiring (task 5), API (task 3), UI (task 4).
