# Task 6 — SEO & Optimization

**Plan phase:** after 5 (post-deploy, pre-submission) · **Depends on:** tasks 4, 5 · **Blocks:** nothing

## Goal

Make the shipped tool discoverable and fast: crawlable, indexable pages for the exact searches CAs and lawyers run (`CIN validator`, `CIN checker online`, `LLPIN format check`), and Core Web Vitals that hold on a mid-range phone. The app is a client-side Vite SPA today; search engines must see real content without executing a 10k-row workspace.

## Requirements

### Indexability (must pass before any content work)

- `index.html` ships a real `<title>`, `<meta name="description">`, canonical URL, and an `<h1>` in the **static HTML** — not injected after hydration. SPA-only content is the failure mode this task exists to fix.
- One prerendered/static route for the landing shell (Vite build-time prerender or a hand-written static `index.html` body); the interactive workspace hydrates on top.
- `robots.txt` allows indexing and points at `sitemap.xml`.
- `sitemap.xml` lists the canonical production URL only — no `/api/*`, no preview deploy URLs.
- Canonical tag on every page; no duplicate-content alternates.

### On-page

- Title ≤ 60 chars, description ≤ 160 chars, both describing CIN/LLPIN validation in plain language.
- Semantic structure: single `<h1>`, ordered `<h2>`/`<h3>`, `<main>`, `<header>`, `<footer>`, labelled form controls.
- Open Graph + Twitter card tags with a static social image.
- JSON-LD `SoftwareApplication` (or `WebApplication`) with `name`, `applicationCategory` `BusinessApplication`, `operatingSystem` `Web`, `offers` free.
- Text content a crawler can read: what a CIN is, what the 21 characters mean, what an LLPIN is, what this tool checks — as static prose, not only placeholder copy.
- Internal anchor links between those sections.

### Performance / Core Web Vitals

- Lighthouse (mobile, production build, cold cache) targets: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO = 100.
- LCP < 2.5 s, CLS < 0.1, INP < 200 ms on the landing view.
- Route/component code splitting; the virtualized results table and enrichment UI load only after input exists.
- Fonts: system stack or `font-display: swap` with preload; no render-blocking third-party fonts.
- No render-blocking third-party scripts; analytics (if any) deferred.
- Bundle budget: initial JS ≤ 200 KB gzipped for the landing shell.
- Keep the existing budget intact: 10k lines parsed < 250 ms in the worker, 60 fps scroll.

### Deploy-level

- Cache headers: hashed Vite assets `immutable`, `index.html` `no-cache` (revalidate), API `no-store`.
- Compression on; security headers do not break indexing.
- HTTPS only, one canonical host (`www` → apex or apex only), no duplicate host indexing.

### Measurement

- Lighthouse CI run in the PR pipeline against the Vercel preview.
- Search Console property verified; sitemap submitted after first deploy.

## Acceptance criteria

- `curl -s <prod> | grep -i '<h1'` returns content on the raw HTML.
- `curl -s <prod>/robots.txt` references `<prod>/sitemap.xml`; sitemap returns the canonical URL.
- Lighthouse mobile in a clean profile hits the targets above against production.
- No console errors on load; hydration does not shift layout.
- Google Rich Results Test passes for the JSON-LD block.

## Out of scope

Paid ads, blog/content marketing beyond the landing sections, multi-page marketing site, i18n, server-side rendering of the results workspace.
