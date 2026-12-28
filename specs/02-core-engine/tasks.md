# Task 2 — Implementation Steps

- [x] `src/core/normalizer.ts`
  - [x] `normalizeLine(raw, lineNumber)` → `{ value, notes }`.
  - [x] Handle BOM, NBSP, zero-width, quotes, trailing comma, unicode dashes, case, prefixes.
  - [x] Emit an `INFO`/`WARNING` note per transformation.
- [x] `src/core/classifier.ts`
  - [x] `classify(value)` → `CIN | LLPIN | FCRN | UNKNOWN`.
  - [x] Route 5–10 chars or any hyphen to LLPIN.
  - [x] `^F\d{5}$` → FCRN.
- [x] `src/core/llpinParser.ts`
  - [x] Validate `AAA-1234` shape with segment spans.
  - [x] Diagnose `AA-1234`, `AAA-123`, missing hyphen, wrong case.
  - [x] Emit `Not encoded in LLPIN` for state/ROC and year.
- [x] `src/core/cinParser.ts`
  - [x] Positional decode for 21-char CIN.
  - [x] Anchor recovery for 19–23 char CINs.
  - [x] OCR homoglyph hints in messages.
  - [x] Return every issue with segment + span.
- [x] `src/core/semanticValidator.ts`
  - [x] Implement the five cross-field rules from the PRD.
  - [x] Keep `L + PTC` as warning (status stays valid-with-warning).
- [x] `src/core/index.ts`
  - [x] `parseBatch(rawText)` → `BatchResult`: parse each line, dedupe flag, aggregate KPI counts.
- [x] Run the full suite until green.
- [x] Add a quick benchmark test for 10,000 lines and confirm < 250 ms.
- [x] Commit.

## Verify

```bash
npm run test -- --run
npm run typecheck
```
