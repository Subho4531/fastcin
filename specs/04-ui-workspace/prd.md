# Task 4 — CA-Grade React Workspace

**Plan phase:** 1:40–2:20 · **Depends on:** tasks 2, 3 · **Blocks:** task 5

## Goal

Build the single-page workspace that makes the parser approachable with zero instructions, renders diagnostics inline, and exports clean reports.

## Requirements carried from the PRD (§3.1, §3.2, §3.5, §5)

### Input panel

- Multi-line paste, one ID per line.
- Placeholder shows `L17110MH1973PLC019786` and `AAA-1234`.
- **Load Sample Batch** button: a curated mix of valid CINs, LLPINs, Feb 2026 ROC codes, and realistic broken inputs.
- **Clear** and **Paste from Clipboard** actions; live line counter.

### Summary KPI bar

Total · Valid Format · Warnings · Invalid · Duplicates.

### Filters & search

Tabs `All` / `Valid` / `Warnings` / `Invalid`, plus keyword search. Instant.

### Results views

- **Desktop:** monospace CIN/LLPIN, inline red error underlines via `ValidationIssue.span`, expandable error detail.
- **Mobile (375px+):** stacked cards with status badges; **no horizontal overflow**.

### Per-row decoded fields

Status, entity kind, listing status, state & ROC (or `Not encoded in LLPIN`), year (or `Not encoded in LLPIN`), company type, every error message.

### Enrichment trigger

Optional **"Verify Live Registry"** action invoking task 3's `/api/v1/enrich` in chunks of ≤50. Show cache-hit badges. On failure show `Registry check unavailable — showing structural decode`.

### Export

- **Export CSV** with formula-injection sanitization: prefix cells starting with `=`, `+`, `-`, `@` with `'`.
- **Export JSON**.

### Design

FileSure trust palette: crisp white, deep slate `#0F172A`, royal blue `#1D4ED8`, emerald / amber / rose status pills. High-contrast professional typography. WCAG AA contrast. Clear empty, loading, and error states.

## Acceptance criteria

- Paste → results on the first keystroke pause; no submit button required.
- Every error from `core/` is visible on the row and highlighted at its span.
- At 375px there is no horizontal scrollbar.
- CSV opens in Excel with leading-`=`/`+`/`-`/`@` cells rendered as text.
- Empty state is self-explanatory; Sample Batch fills the input in one click.

## Out of scope

Worker offloading and virtualization (task 5) — this task may render the full list.
