# Task 4 — Implementation Steps

- [x] `src/components/InputPanel.tsx`
  - [x] Textarea with placeholder, line counter.
  - [x] Sample Batch, Clear, Paste from Clipboard.
- [x] `src/components/SummaryBar.tsx` — five KPI tiles.
- [x] `src/components/FilterTabs.tsx` — All / Valid / Warnings / Invalid + search box.
- [x] `src/components/HighlightedCode.tsx` — renders a line with underlined error spans.
- [x] `src/components/RowDetail.tsx` — expanded error list with segment + message.
- [x] `src/components/ResultsTable.tsx` — desktop table.
- [x] `src/components/ResultCards.tsx` — mobile cards.
- [x] `src/components/VerifyRegistryButton.tsx` — calls `/api/v1/enrich`, shows cache badges / fallback message.
- [x] `src/components/StatusPill.tsx` — emerald / amber / rose pills.
- [x] `src/utils/exportCsv.ts` — formula-safe CSV + JSON.
- [x] `src/App.tsx` — wire state, parse on input, apply filters.
- [x] Tailwind theme tokens for FileSure palette.
- [ ] Responsive check at 375px and desktop width. — *pending: not yet verified in a browser.*
- [x] Commit.

## Verify

```bash
npm run dev
# paste sample batch, filter Invalid, inspect spans, export CSV, resize to 375px
```
