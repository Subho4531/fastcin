# Task 2 — Implementation Steps

- [ ] `src/core/normalizer.ts`
  - [ ] `normalizeLine(raw, lineNumber)` → `{ value, notes }`.
  - [ ] Handle BOM, NBSP, zero-width, quotes, trailing comma, unicode dashes, case, prefixes.
  - [ ] Emit an `INFO`/`WARNING` note per transformation.
- [ ] `src/core/classifier.ts`
  - [ ] `classify(value)` → `CIN | LLPIN | FCRN | UNKNOWN`.
  - [ ] Route 5–10 chars or any hyphen to LLPIN.
  - [ ] `^F\d{5}$` → FCRN.
- [ ] `src/core/llpinParser.ts`
  - [ ] Validate `AAA-1234` shape with segment spans.
  - [ ] Diagnose `AA-1234`, `AAA-123`, missing hyphen, wrong case.
  - [ ] Emit `Not encoded in LLPIN` for state/ROC and year.
- [ ] `src/core/cinParser.ts`
  - [ ] Positional decode for 21-char CIN.
  - [ ] Anchor recovery for 19–23 char CINs.
  - [ ] OCR homoglyph hints in messages.
  - [ ] Return every issue with segment + span.
- [ ] `src/core/semanticValidator.ts`
  - [ ] Implement the five cross-field rules from the PRD.
  - [ ] Keep `L + PTC` as warning (status stays valid-with-warning).
- [ ] `src/core/index.ts`
  - [ ] `parseBatch(rawText)` → `BatchResult`: parse each line, dedupe flag, aggregate KPI counts.
- [ ] Run the full suite until green.
- [ ] Add a quick benchmark test for 10,000 lines and confirm < 250 ms.
- [ ] Commit.

## Verify

```bash
npm run test -- --run
npm run typecheck
```
