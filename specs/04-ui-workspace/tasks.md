# Task 4 — Implementation Steps

- [ ] `src/components/InputPanel.tsx`
  - [ ] Textarea with placeholder, line counter.
  - [ ] Sample Batch, Clear, Paste from Clipboard.
- [ ] `src/components/SummaryBar.tsx` — five KPI tiles.
- [ ] `src/components/FilterTabs.tsx` — All / Valid / Warnings / Invalid + search box.
- [ ] `src/components/HighlightedCode.tsx` — renders a line with underlined error spans.
- [ ] `src/components/RowDetail.tsx` — expanded error list with segment + message.
- [ ] `src/components/ResultsTable.tsx` — desktop table.
- [ ] `src/components/ResultCards.tsx` — mobile cards.
- [ ] `src/components/VerifyRegistryButton.tsx` — calls `/api/v1/enrich`, shows cache badges / fallback message.
- [ ] `src/components/StatusPill.tsx` — emerald / amber / rose pills.
- [ ] `src/utils/exportCsv.ts` — formula-safe CSV + JSON.
- [ ] `src/App.tsx` — wire state, parse on input, apply filters.
- [ ] Tailwind theme tokens for FileSure palette.
- [ ] Responsive check at 375px and desktop width.
- [ ] Commit.

## Verify

```bash
npm run dev
# paste sample batch, filter Invalid, inspect spans, export CSV, resize to 375px
```
