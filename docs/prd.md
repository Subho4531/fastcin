# Product Requirements Document (PRD): FileSure CIN & LLPIN Checker

## 1. Overview & Objective
Build a fast, reliable, production-grade web application where Chartered Accountants (CAs), corporate lawyers, and business owners can paste a list of Indian **Corporate Identity Numbers (CINs)** and **Limited Liability Partnership Identification Numbers (LLPINs)**—one per line—and immediately understand what each identifier means, whether it is structurally valid, and *exactly* what is wrong if it is not.

Designed to feel ready to ship on **filesure.in** tomorrow: zero-instruction clarity, high-contrast professional typography, responsive mobile + desktop layouts, and resilient scaling via a shared deterministic core paired with an optional **ElysiaJS + Upstash Redis** enrichment layer on Vercel.

---

## 2. Target Users & Jobs-to-be-Done
- **Chartered Accountants (CAs) & Company Secretaries:** Paste batches of 50–5,000 client CINs/LLPINs from Excel or PDFs during compliance audits to catch typos, verify company types, and export clean CSV reports.
- **Corporate Lawyers & Due Diligence Analysts:** Quickly decode entity types (Public, Private, OPC, Government, Section 8/NPL, LLP, Foreign Company), listing status, ROC/State, and incorporation year.
- **Business Owners & Founders:** Paste a single vendor/partner CIN or LLPIN on a laptop or phone to sanity-check it without needing instructions or logins.

---

## 3. Core Functional Requirements

### 3.1 Input & Normalization
- **Multi-line Paste Input:** Accepts one CIN or LLPIN per line (supporting 1 to 10,000+ lines).
- **Zero-Instruction Onboarding:**
  - Clear placeholder showing a valid CIN (`L17110MH1973PLC019786`) and LLPIN (`AAA-1234`).
  - One-click **"Load Sample Batch"** button containing a curated mix of valid CINs, LLPINs, Feb 2026 ROC codes, and realistic broken inputs.
  - One-click **Clear** and **Paste from Clipboard** actions.
- **Dirty Copy-Paste Normalization:**
  - Strip leading/trailing whitespace, UTF-8 BOM (`\uFEFF`), NBSP (`\u00A0`), zero-width spaces, surrounding quotes, and trailing commas.
  - Normalize Unicode dashes (`–`, `—`, `−`) to ASCII hyphen (`-`).
  - Normalize case to uppercase.
  - Strip common list prefixes (`CIN: `, `LLPIN: `, `1. `) and attach a soft `INFO/WARNING` note showing what was cleaned.
  - Preserve original line numbers and flag duplicate entries (`Duplicate — first seen on line X`) without dropping rows.

### 3.2 Deterministic Decoding & Validation (Phase 1 — Zero Latency)
For every non-empty line, output:
1. **Validity Status:**
   - `Valid Format` (all structural and semantic checks pass)
   - `Valid with Warning` (structurally valid, unusual combination—e.g., debt-listed `L` + `PTC`)
   - `Invalid` (one or more `ERROR` issues, with exact character spans and plain-English explanations)
2. **Entity Kind:** `Company`, `LLP`, `Foreign Company (FCRN)`, or `Unknown`.
3. **Listing Status:** `Listed`, `Unlisted`, or `Not Applicable` (for LLPs).
4. **State & ROC:** Full State/UT name + Registrar of Companies (ROC) name (e.g., `Maharashtra (ROC Pune)`). For LLPINs, explicitly display `Not encoded in LLPIN`.
5. **Year of Incorporation:** 4-digit year for CINs; explicitly display `Not encoded in LLPIN` for LLPINs.
6. **Company Type:** Human-readable description (`Private Limited`, `Public Limited`, `One Person Company`, `Government of India`, `State Government Company`, `Section 8 / Not-for-Profit`, `Limited Liability Partnership`, etc.).
7. **Exact Error Diagnostics:** Never use a single pass/fail regex. Report *every* issue with:
   - Exact segment (`LENGTH`, `LISTING`, `NIC`, `STATE/ROC`, `YEAR`, `TYPE`, `REG_NO`, `FORMAT`)
   - Character span `[start, end]` for inline red underlining in the UI
   - Actionable message (including OCR homoglyph hints like `O` vs `0` or `I` vs `1`).

### 3.3 Mandatory Edge Cases to Handle
- **MCA ROC Codes (Not Just ISO States):** Support all 36 states/UTs plus MCA-specific ROC codes: `PN` (Pune/Maharashtra), `TZ` (Coimbatore/Tamil Nadu), `LH` (Ladakh), legacy/new pairs (`CT`/`CG`, `OR`/`OD`, `TG`/`TS`, `UR`/`UT`), and the **5 Feb 2026 ROC codes** (`DC` Delhi-II, `UW` UP-II/Noida, `MR` Mumbai-II, `ME` Nagpur, `WR` Kolkata-II).
- **Malformed LLPIN Routing:** Route 5–10 character strings (or any string with a hyphen) to `LlpinParser` so `AA-1234` or `AAA-123` receives segment-level diagnostics instead of `Unknown`.
- **Off-by-One CIN Anchor Recovery:** For 19–23 character strings (e.g., 20-char `U74999MH2020PTC12345`), anchor on the 3-letter company type and 4-digit year to pinpoint *which* segment is short/long instead of cascading false errors.
- **Cross-Field Semantic Rules:**
  - `OPC` + `year < 2013` → **Error** (OPCs were introduced under the Companies Act, 2013).
  - `L` + `OPC` → **Error** (OPCs cannot list).
  - `L` + `PTC` → **Warning** (uncommon, typically debt-listed Private Limited), still marked valid.
  - `year > currentYear` → **Error** (future incorporation year).
  - Do **not** hard-fail state/year mismatches (e.g., `TG` with `year < 2014`) due to MCA state re-coding and re-domiciliation.
- **Foreign Entities (`FCRN`):** Detect `^F\d{5}$` and label clearly as `Foreign Company (FCRN)`.

### 3.4 Optional Live Registry Enrichment (Phase 2 — Scaled with Redis)
- Provide an optional, user-triggered **"Verify Live Registry"** action (per-row or batched in chunks of 50 unique valid IDs) via `POST /api/v1/enrich`.
- Backed by **ElysiaJS** on Vercel + **Upstash Redis** + free public MCA registry adapter (e.g., QorpIQ public endpoint / `data.gov.in`).
- **Fail-Open Guarantee:** If Redis or the upstream API is unavailable or quota-limited, deterministic parsing still works at 100% speed and enrichment degrades gracefully to `Registry check unavailable — showing structural decode`.

### 3.5 Results Workspace & Export
- **Summary KPI Bar:** Total lines, Valid Format, Warnings, Invalid, Duplicates.
- **Filter Tabs & Search:** Instant filtering by `All`, `Valid`, `Warnings`, `Invalid`, plus keyword search.
- **Responsive Views:**
  - **Desktop:** Virtualized data table with monospace CIN/LLPIN, inline red error highlights, and expandable error details.
  - **Mobile (`375px+`):** Clean stacked cards with clear status badges and zero horizontal scroll overflow.
- **Export:** One-click **Export CSV** (with Excel formula-injection sanitization: prefix cells starting with `=`, `+`, `-`, `@` with `'`) and **Export JSON**.

---

## 4. API Specification (ElysiaJS on Vercel)

| Endpoint | Method | Purpose | Caching & Rate Limiting |
| :--- | :--- | :--- | :--- |
| `/api/v1/health` | `GET` | Liveness + Redis connectivity check | None |
| `/api/v1/validate` | `POST` | Stateless batch deterministic validation (uses shared `core/`) | Per-IP sliding window (`60 req/min`) |
| `/api/v1/enrich` | `POST` | Enriches up to 50 unique valid CINs/LLPINs with live registry data | Per-IP (`30 req/min`), Redis `MGET` batch cache (7d positive / 6h negative TTL), daily global upstream quota guard, stampede lock |

---

## 5. Non-Functional Requirements
- **Performance:** Parse 10,000 lines in `< 250ms` off the main thread (Web Worker) with smooth 60fps scrolling via row virtualization (`@tanstack/react-virtual`).
- **Scalability:** Zero server compute for deterministic parsing; Upstash HTTP Redis eliminates serverless TCP connection exhaustion; batch `MGET` + pipelined `SETEX` eliminates N+1 cache calls.
- **Accessibility & States:** Clear empty state, loading state (for large pastes / enrichment), error state, and WCAG AA contrast.
- **Security:** Formula-injection-safe CSV export; no PII storage; strict TypeBox input validation on API routes.

---

## 6. Success Criteria (FileSure Rubric Alignment)
- **AI Steering (35%):** Phased prompting, documented domain corrections, complete unedited `ai-chats/*.md`.
- **System Architecture (20%):** Shared pure TS `core/`, decoupled React UI, ElysiaJS + Upstash Redis scaling, Vitest suite.
- **Functionality (20%):** All tricky CIN/LLPIN edge cases pass; 10k-line paste works smoothly.
- **Presentation (15%):** Clear README + natural 6–7 min walkthrough video.
- **Design (10%):** Clean, CA-ready UI that works effortlessly on laptop and phone.