# Task 5 — Implementation Steps

- [ ] `src/workers/parser.worker.ts`
  - [ ] `postMessage(rawText)` → `parseBatch` → `postMessage(result)`.
  - [ ] Transfer-friendly payload.
- [ ] `src/hooks/useParseWorker.ts`
  - [ ] Use worker when lines > 1,000, else parse inline.
  - [ ] Debounce input.
- [ ] Switch `ResultsTable.tsx` to `@tanstack/react-virtual`.
- [ ] Add a 10k-line benchmark fixture and a timing assertion.
- [ ] Manual stress pass: empty, messy, 10k, 375px.
- [ ] `npm run build` and `npm run preview` locally.
- [ ] `vercel link` / `vercel deploy`; add env vars in the dashboard.
- [ ] Verify production: health, validate, enrich twice (hits), rate-limit 429.
- [ ] Incognito check for zero-login access.
- [ ] Commit + push.

## Verify

```bash
npm run build
npx vercel --prod
curl -s https://<prod>/api/v1/health
curl -sI https://<prod>/api/v1/enrich -X POST -H 'content-type: application/json' -d '{"ids":["L17110MH1973PLC019786"]}'
```
