# Task 6 — Implementation Steps

## Indexability

- [ ] Audit current served HTML: `curl -s <preview> | head -50` — confirm what a crawler sees today.
- [ ] Add static `<title>`, meta description, canonical, OG/Twitter tags to `index.html`.
- [ ] Add the landing `<h1>` + explanatory `<section>` prose to the static shell.
- [ ] Prerender the landing shell at build time (Vite prerender plugin or static body) and confirm hydration mounts cleanly on it.
- [ ] Create `public/robots.txt` pointing at `/sitemap.xml`.
- [ ] Create `public/sitemap.xml` with the canonical production URL.
- [ ] Add JSON-LD `SoftwareApplication` block; validate in Rich Results Test.

## Performance

- [ ] Lazy-load `ResultsTable` / `ResultCards` / enrichment UI with `React.lazy` behind the "input exists" condition.
- [ ] Split vendor chunks; confirm no single chunk over budget.
- [ ] Set font strategy (`font-display: swap`, preload if custom).
- [ ] Measure cold-cache mobile Lighthouse; fix the largest LCP/CLS contributor first.
- [ ] Record bundle sizes in the PR body; enforce the 200 KB initial budget.

## Deploy

- [ ] Add `Cache-Control` rules in `vercel.json` for `/assets/*`, `/index.html`, `/api/*`.
- [ ] Force canonical host (redirect `www` or apex) and confirm one indexed URL.
- [ ] Add Lighthouse CI job against the preview URL; fail below budget.
- [ ] Verify Search Console property + submit sitemap.

## Verify

```bash
curl -s https://<prod> | grep -iE '<h1|<title|<meta name="description"|application/ld\+json'
curl -s https://<prod>/robots.txt
curl -s https://<prod>/sitemap.xml
npx lighthouse https://<prod> --preset=desktop --output=json --chrome-flags="--headless"
```
