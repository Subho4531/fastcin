# **CIN Checker Overview**

[https\://gemini.google.com/app/5001538041da1233](https://gemini.google.com/app/5001538041da1233)

*User prompt: What is a cin checker and how it works*

Response: A **CIN (Corporate Identification Number) Checker** is an online tool used to verify the legitimacy and registration details of a company registered in India. Every company registered under the Ministry of Corporate Affairs (MCA) is assigned a unique 21-character alphanumeric CIN.

### **How It Works**

> 1. **Input:** You enter a company's 21-character CIN (or search by company name) into the official **MCA Portal** (mca.gov.in) or a third-party verification tool (such as Zauba Corp, Tofler, or ClearTax).  
> 2. **Database Lookup:** The tool queries the MCA's central registry (Master Data) using that unique identifier.  
> 3. **Verification Output:** It returns official public records, including:  
   * **Company Status** (Active, Strike Off, Under Liquidation, etc.)  
   * **Date of Incorporation** and **Registered Office Address**  
   * **Authorized & Paid-up Capital**  
   * **List of Directors** (with their DIN — Director Identification Number)  
   * **Compliance Status** (last AGM date and balance sheet filing date)

### **How to Read a 21-Character CIN**

A CIN isn't random—the checker also validates its structure. For example, in L17110MH1973PLC019786:

| Segment | Example | What It Represents |
| :---- | :---- | :---- |
| **1st character** | L | **Listing Status:** L (Listed on a stock exchange) or U (Unlisted) |
| **Next 5 digits** | 17110 | **Industry Code:** NIC (National Industrial Classification) code for the business sector |
| **Next 2 letters** | MH | **State Code:** State where the company is registered (e.g., MH for Maharashtra, WB for West Bengal) |
| **Next 4 digits** | 1973 | **Year of Incorporation:** The year the company was registered |
| **Next 3 letters** | PLC | **Ownership Type:** PLC (Public Limited), PTC (Private Limited), OPC (One Person Company), etc. |
| **Last 6 digits** | 019786 | **Registration Number:** Unique number assigned by the Registrar of Companies (RoC) |

### **If You Meant C++ (std::cin Checker)**

In C++ programming, checking cin refers to **input validation**—verifying that the user entered the expected data type (e.g., an integer instead of text) so the program doesn't crash or enter an infinite loop.

It works by evaluating the stream state (cin.fail()):

int age;  
if (\!(std::cin \>\> age)) {  
    std::cout \<\< "Invalid input. Please enter a number.\\n";  
    std::cin.clear();               // Reset the error flag  
    std::cin.ignore(10000, '\\n');   // Discard the bad input from the buffer  
}

---

*User prompt: Get a research on the opensource cin checkers or apis , what are the stacks they rely on*

Response: True open-source, self-hosted CIN checkers are relatively rare and tend to be fragile because India's **MCA21 portal (mca.gov.in)** actively defends against automated scraping using CAPTCHAs, session tokens, bot protection, and frequent DOM changes.

Because of this, open-source CIN checkers and APIs generally fall into three architectural categories: **hybrid/waterfall wrappers**, **bulk-data indexers**, and **direct browser scrapers**.

### **Notable Open-Source Projects**

> * **noeticit/indian-bizverify-mcp** *(TypeScript / Node.js)* — A modern open-source MCP server for verifying Indian businesses (CIN, DIN, GST, PAN, Udyam). It uses a **waterfall fallback pattern**: it checks for commercial KYC API keys first (Karza, Signzy, IDfy), falls back to the official free MCA21 Master Data Services (MDS) API and data.gov.in API, and finally uses a Playwright scraper where no API exists.  
> * **QorpIQ/mcp-server** *(TypeScript / Node.js, MIT)* — An open-source MCP server and REST client for MCA registry lookups (CIN, LLPIN, DIN, company status, and MCA portal uptime). It wraps QorpIQ's free read-only public JSON endpoints (100 calls/day, no API key required).  
> * **Legacy & Direct Scrapers** *(e.g., avinassh/mca\_scraper, PraneethKarnena/mca-web-scraping)* — Python-based scripts that hit the MCA portal directly using Selenium, RoboBrowser, or BeautifulSoup. Most older repos break whenever MCA updates its V3 portal UI or CAPTCHA logic, requiring active maintenance.

### **The Tech Stack They Rely On**

If you look under the hood of open-source and production-grade CIN checkers, they typically combine the following layers:

| Layer | Common Stack | Role in the Pipeline |
| :---- | :---- | :---- |
| **Pre-Validation** | Regex (Python/JS) | Validates the 21-character structure (^\[LU\]\[0-9\]{5}\[A-Z\]{2}\[0-9\]{4}\[A-Z\]{3}\[0-9\]{6}\$) locally before making any network call. |
| **Static / Bulk Data** | data.gov.in (OGD) API & CSV dumps | Provides free government datasets of registered Indian companies (\~2.5M+ records). Used to populate a local database so name/CIN searches don't hit MCA live. |
| **Live Data / Scraping** | **Playwright** or **Selenium** \+ Indian Residential Proxies | Handles JS-rendered MCA V3 pages, session cookies, and geo-restrictions (MCA frequently blocks non-Indian datacenter IPs). |
| **CAPTCHA Solving** | **PaddleOCR / EasyOCR / Tesseract** (or 2Captcha) | Solves the alphanumeric image CAPTCHAs on the MCA Master Data page. |
| **Backend & Caching** | **FastAPI** (Python) or **Node.js/TypeScript** \+ **PostgreSQL / Redis** | Caches verified CIN responses (since company master data rarely changes daily) to avoid rate limits and MCA downtime. |
| **Async Job Queues** | **Celery \+ Redis** or **BullMQ** | Handles retries when the MCA portal is down or slow, and manages async PDF parsing if pulling filed balance sheets/charges. |

### **How Production Checkers Avoid Scraping Pain**

Most developers building a reliable CIN checker avoid scraping MCA21 on every request and instead use a **two-tier architecture**:

> 1. **Local Search Index:** Download the bulk Company Master Data from data.gov.in and index it in **PostgreSQL** or **Meilisearch**. This gives you instant, free autocomplete and basic company verification (Name, CIN, State, Incorporation Date, Status).  
> 2. **On-Demand Live Verification:** Only hit the live MCA21 portal (via Playwright \+ OCR) or a paid KYB API (**Sandbox.co.in**, **Perfios/Karza**, **Signzy**, **Surepass**, **Setu**) when you need real-time status, current directors (DINs), or registered charges—then cache that result in Redis/Postgres with a TTL (e.g., 7–30 days).

*(Note: Under India's **DPDP Act, 2023**, scraping and storing personal director phone numbers or emails carries compliance risks; most modern open-source tools redact personal contact fields and stick strictly to public corporate registry data.)*

---

*User prompt: Ok So my task is building a cin checkers that basically takes in this format ,  Build a web page where someone pastes a list of CINs and LLPINs, one per line, and gets back what each one means: \- Valid or not (and if not, exactly what is wrong) \- Company or LLP \- Listed or unlisted \- State \- Year of incorporation \- Company type (public, private, one-person company, government company, …) What should be pattern should I approach Instead of relying only one the govt data api ?? What should be the lld*

### **Response: 1\. The Pattern: Deterministic Local Parser First, Optional Enrichment Second**

You do not need a government API for 95% of your requirements. Every field you listed for a CIN—validity, entity type, listing status, state, incorporation year, and company type—is **deterministically encoded inside the 21-character string itself**. Running this locally gives you zero latency, 100% uptime, and the ability to process 10,000 pasted lines in milliseconds directly in the browser (or a stateless backend).

There is one important domain catch with **LLPINs**: an LLPIN (e.g., AAA-1234) is just a 7-character sequential identifier (3 letters \+ optional hyphen \+ 4 digits). It tells you the entity is an **LLP** and **Unlisted** (LLPs cannot list on stock exchanges), and whether the syntax is valid—but it does **not** encode State or Year of Incorporation.

To handle both cleanly without relying on a flaky live MCA API, use a **Two-Phase Architecture**:

> 1. **Phase 1 — Synchronous Deterministic Engine (Zero API calls):** Normalizes input, classifies each line (CIN vs LLPIN), slices it into segments, runs an **error-accumulating validation pipeline** (both syntactic and cross-field semantic checks), and decodes all fields from local static lookup tables.  
> 2. **Phase 2 — Asynchronous Optional Enrichment (Adapter Pattern):** Only triggered when you want to (a) backfill State and Year for LLPINs, or (b) verify if a structurally valid CIN actually *exists* and is Active. Back this with a **local index of the data.gov.in bulk MCA dataset** (in PostgreSQL/SQLite) rather than scraping MCA live.

### **2\. Low-Level Design (LLD)**

#### **Design Patterns Used**

> * **Strategy Pattern (IdentifierParser):** A classifier inspects each line and dispatches it to CinParser or LlpinParser (making it trivial to add FCRN for foreign companies later).  
> * **Error-Accumulating Validator Pipeline:** Never use a single pass/fail regex—a regex only tells you *"invalid"*, not *"what is wrong"*. Instead, slice the string into fixed positional tokens and run independent rule functions that push every failure into an errors\[\] array with exact character offsets.  
> * **Static Reference Registries:** Versioned, immutable hash maps for MCA State Codes, Company Type Codes, and optional NIC Industry Codes.  
> * **Adapter Pattern (RegistryEnricher):** Decouples the deterministic core from any external DB/API lookup.

#### **Core Data Models (TypeScript)**

export type EntityKind \= 'COMPANY' \| 'LLP' \| 'UNKNOWN';  
export type ListingStatus \= 'LISTED' \| 'UNLISTED' \| 'NOT\_APPLICABLE';

export interface ValidationIssue {  
  severity: 'ERROR' \| 'WARNING';  
  code: string;              // e.g., 'INVALID\_STATE\_CODE', 'SEMANTIC\_LISTED\_PRIVATE'  
  segment: 'LENGTH' \| 'LISTING' \| 'NIC' \| 'STATE' \| 'YEAR' \| 'TYPE' \| 'REG\_NO' \| 'FORMAT';  
  actual: string;  
  message: string;           // Human-readable explanation  
  span?: \[number, number\];   // \[startIdx, endIdx\] to highlight bad chars in the UI  
}

export interface DecodedIdentifier {  
  entityKind: EntityKind;  
  listingStatus: ListingStatus;  
  stateCode?: string;  
  stateName?: string;  
  incorporationYear?: number;  
  companyTypeCode?: string;  
  companyTypeName?: string;  
  nicCode?: string;  
  registrationNumber?: string;  
}

export interface ParseResult {  
  lineNumber: number;  
  rawInput: string;  
  normalized: string;  
  isValid: boolean;          // true only when zero 'ERROR' severity issues exist  
  decoded: DecodedIdentifier \| null;  
  issues: ValidationIssue\[\];  
  enrichment?: {  
    status: 'SKIPPED' \| 'FOUND' \| 'NOT\_FOUND';  
    companyName?: string;  
    mcaStatus?: string;      // Active, Strike Off, etc.  
  };  
}

#### **Processing Pipeline (Step-by-Step)**

> 1. **InputNormalizer**  
   * Splits pasted text by \\r?\\n, tracks original lineNumber, skips blank lines.  
   * Strips surrounding whitespace, hidden zero-width characters, quotes, and trailing commas (common when users paste from Excel/CSV).  
   * Uppercases the string. For LLPINs, accepts both AAA-1234 and AAA1234 (normalizing to AAA-1234).  
> 2. **IdentifierClassifier**  
   * Routes to LlpinParser if the string matches ^\[A-Z\]{3}-?\[0-9\]{4}\$ or has length 7–8 with a hyphen at index 3\.  
   * Routes to CinParser if length is 21 (or close to 21, e.g., 19–23 chars, so the parser can still report specific length/character errors rather than just saying "Unknown").  
   * Otherwise returns UNKNOWN with a clear length/format diagnostic (e.g., *"Got 14 characters; expected 21 for a CIN or 7–8 for an LLPIN"*).

> **CinParser (Positional Slicer \+ Rule Pipeline)** Slices a 21-char string into its 6 MCA segments and validates each independently:

| Slice | Segment | Validation Rules |
| :---- | :---- | :---- |
| \[0, 1\) | Listing Status | Must be L (Listed) or U (Unlisted). |
| \[1, 6\) | Industry (NIC) | Must be 5 digits (^\\d{5}\$). |
| \[6, 8\) | State Code | Must exist in MCA\_STATE\_CODES map (handle legacy MCA codes like UR for Uttarakhand, OR for Odisha, TG/TS for Telangana). |
| \[8, 12\) | Year | Must be 4 digits, \>= 1850 and \<= currentYear. |
| \[12, 15\) | Company Type | Must exist in MCA\_COMPANY\_TYPES (PTC, PLC, OPC, NPL, GOI, SGC, FTC, GAP, GAT, ULL, ULT, FLC). |
| \[15, 21\) | Reg. Number | Must be 6 digits (^\\d{6}\$). |

> 3. **SemanticValidator (Cross-Field Rules)** Catches syntactically valid but legally impossible CINs—this is what elevates a parser from basic to production-grade:  
   * **L \+ PTC or L \+ OPC:** Error/Warning — Private Limited and One Person Companies cannot list equity shares on stock exchanges.  
   * **OPC \+ year \< 2013:** Error — One Person Companies were only introduced under the Companies Act, 2013\.  
   * **TG (Telangana) \+ year \< 2014:** Warning — Telangana was formed in 2014 (companies incorporated earlier in that region originally had AP unless they migrated).  
> 4. **LlpinParser**  
   * Validates ^\[A-Z\]{3}-\[0-9\]{4}\$. If invalid, pinpoints whether the 3-letter prefix or 4-digit suffix failed.  
   * Sets entityKind \= 'LLP', listingStatus \= 'NOT\_APPLICABLE' (or 'UNLISTED'), companyTypeName \= 'Limited Liability Partnership', and marks stateName / incorporationYear as Unavailable from ID alone (requires registry lookup).

#### **Module & UI Architecture**

| Layer | Responsibility | Key Implementation Detail |
| :---- | :---- | :---- |
| **core/ (Pure TS package)** | Normalizer, Classifier, CinParser, LlpinParser, SemanticValidator, Static Maps | Zero DOM or Node dependencies—can run in the browser, Web Worker, or backend API identically. |
| **core/registries/** | stateCodes.ts, companyTypes.ts | Keep maps separate from logic so updating a state or company code never touches parser code. |
| **enricher/ (Optional)** | RegistryEnricher interface | Batches unique valid IDs (POST /api/enrich with max 100 IDs/request) against a local Postgres table seeded from data.gov.in CSV dumps. |
| **web/ (Frontend)** | Paste box, Summary Bar, Results Table, Export | Run core/ in a **Web Worker** if input exceeds \~1,000 lines so the UI never freezes. Use the span: \[start, end\] offsets to underline exact invalid characters in red right inside the CIN string. Add one-click **Filter (All / Valid / Invalid)** and **Export to CSV/JSON**. |

#### **Edge Cases to Handle Upfront**

> * **Duplicate lines:** Deduplicate before any optional enrichment API call, but preserve original row indices in the UI output (and optionally flag duplicates with a badge).  
> * **Length-off-by-one CINs:** If someone pastes a 20- or 22-character string, positional slicing will shift every subsequent segment and cause false cascading errors. When length \!== 21, report the LENGTH error immediately and skip positional slicing (or use fuzzy anchor matching around the 4-digit year / 3-letter company type to guess *which* segment is missing a character).  
> * **Whitespace inside codes:** Users often copy CINs with stray spaces (U 74999 MH 2018 PTC 312456). Decide whether to strip internal spaces automatically (with a WARNING note) or flag them as an error. Stripping internal spaces with a soft warning usually gives a much better UX.

**Sources**

> 1. [CIN Number Meaning, Format & MCA Company Search Guide](https://www.getmyca.com/blog/cin-number-meaning-format-mca-search)  
> 2. [CIN Number Explained: What Each of the 21 Characters Means](https://www.incorpx.io/blog/cin-number-format-meaning-explained)

---

*User prompt: What are the edge cases that will fail in this design*

Response: Here are the specific edge cases—both Indian MCA domain quirks and software engineering bugs—that will break the LLD we just outlined, along with how to fix each one.

### **1\. MCA Domain Traps (False Rejections on Real CINs)**

> * **The "State Code" is actually an ROC Code (and 5 new ones launched in Feb 2026):** If your MCA\_STATE\_CODES map only contains the 36 standard Indian state/UT abbreviations, it will falsely reject valid real-world CINs. MCA uses Registrar of Companies (ROC) codes that split large states and use non-ISO abbreviations:  
  * **Existing non-standard codes:** PN (ROC Pune → Maharashtra), TZ (ROC Coimbatore → Tamil Nadu), LH (Ladakh, not LA), CT/CG (Chhattisgarh), plus legacy/new pairs OR/OD (Odisha), TG/TS (Telangana), and UR/UT (Uttarakhand).  
  * **New codes effective 16 Feb 2026** (MCA Notification S.O. 4850(E)): DC (ROC Delhi-II), UW (ROC UP-II, Noida), MR (ROC Mumbai-II, Navi Mumbai), ME (ROC Nagpur), and WR (ROC Kolkata-II).  
  * *Fix:* Map **ROC code → { state, rocName, isLegacy? }** rather than assuming a 1-to-1 ISO state list.  
> * **State Re-coding & Re-domiciliation break year rules:** The TG \+ year \< 2014 rule will produce false positives. When Telangana formed in 2014, MCA re-coded existing companies from AP to TG while keeping their original incorporation year (e.g., 1998). The same happens whenever any older company shifts its registered office into a newer state or ROC (e.g., a 1990 company moving to DC or MR).  
  * *Fix:* Never emit an ERROR for state/year mismatches; downgrade to an informational note or drop the check.  
> * **Debt-Listed Private Companies (L \+ PTC):** Hard-failing L \+ PTC as an ERROR will reject real private limited companies that have listed Non-Convertible Debentures (debt securities) on stock exchanges.  
  * *Fix:* Treat L \+ PTC as a WARNING (*"Unusual: Listed Private Company — typically debt-listed"*), keeping isValid: true.  
> * **Missing Foreign Entity Formats (FCRN & FLLPIN):** Real corporate lists from MCA often mix in Foreign Companies (F \+ 5 digits, e.g., F01234) and Foreign LLPs (FLLPIN). In the current design, these fall straight into UNKNOWN with a confusing *"expected 21 or 7–8 chars"* error.  
  * *Fix:* Add a lightweight FcrnParser (or explicitly detect ^F\\d{5}\$) so the tool identifies them accurately instead of calling them garbage.

### **2\. Classifier & Parser Logic Bugs**

> * **The Malformed LLPIN Blind Spot:** In the previous LLD, IdentifierClassifier only routes ^\[A-Z\]{3}-?\[0-9\]{4}\$ (or 7–8 chars with \- at index 3\) to LlpinParser. That means **almost every broken LLPIN** (AA-1234, AAA-123, AAA12345, 1AA-1234, AAA-12A4) misses LlpinParser completely and lands in UNKNOWN. You lose the exact error diagnostics you promised.  
  * *Fix:* Route by **length & shape heuristics**, not a strict valid regex: anything 5–10 characters (or containing a hyphen) goes to LlpinParser; anything 15–26 characters goes to CinParser.  
> * **Off-by-One Slicing Collapse (20 or 22-char CINs):** If a user drops a single digit (e.g., 20 chars: U74999MH2020PTC12345), skipping positional slicing only tells them *"Expected 21 chars, got 20"*—not *which* segment is short. Conversely, naive positional slicing shifts every downstream slice and reports 4 fake errors.  
  * *Fix:* When length is 19–23, run **anchor-based slicing**: regex-search for the 3-letter company type (PTC\|PLC\|OPC\|...) and the 4-digit year before it, then measure the segments on either side to pinpoint the exact missing/extra character (e.g., *"Registration number has 5 digits; expected 6"*).  
> * **Legacy 00000 NIC Codes & Pre-1850 Years:** Older or defunct MCA records occasionally contain 00000 in the NIC slot or pre-1850 years (early colonial banks/chambers). Also, if a user tests in January right after a new year starts and their system clock is wrong (client-side new Date().getFullYear()), a valid current-year CIN can fail \<= currentYear.  
  * *Fix:* Allow year \<= currentYear \+ 1 (or warn on future years instead of hard-failing if client clock skew is possible), and check NIC purely for ^\\d{5}\$ unless you bundle a full NIC-2004/2008 table.

### **3\. Dirty Copy-Paste & Unicode Gremlins**

| Real-World Paste Input | Why Current LLD Fails | Fix |
| :---- | :---- | :---- |
| AAA–1234 (en-dash U+2013 / em-dash U+2014 from PDF/Word) | Regex only checks ASCII hyphen \- (U+002D) | Normalize all Unicode dash variants (\[\\u2010-\\u2015\\u2212\]) to \- in InputNormalizer. |
| \\uFEFFU74999MH2020PTC123456 (UTF-8 BOM from CSV) | Line 1 has length 22 and fails LENGTH | Strip \\uFEFF, \\u200B-\\u200D, and \\u00A0 (NBSP). |
| CIN: U74999MH2020PTC123456 or 1\. AAA-1234 | Prefix breaks length and classifier | Optionally strip common prefixes (/^(\\d+\[.)\]\\s\*\|(CIN\|LLPIN)\\s\*\[:=-\]\\s\*)/i) and record a soft WARNING showing what was cleaned. |
| U74999MH2020PTC123456, Acme Pvt Ltd (Excel/CSV paste) | Extra columns ruin the line | Split or detect delimiter-separated extra columns, or clearly warn *"Multiple values detected on one line"*. |
| U74999MH202OPTC123456 (OCR O instead of 0\) | Only says "Year is not 4 digits" | Detect common OCR homoglyphs (O/0, I/1, S/5) in the wrong character class and add a *"Did you mean 2020?"* hint. |

### **4\. Truthfulness, Enrichment & Scale Edge Cases**

> * **"Valid" vs. "Real" (Hallucinated & Superseded CINs):** A fake string like U74999MH2020PTC999999 passes 100% of local checks. Similarly, when a company converts (PTC → PLC) or shifts states, its **old CIN** remains structurally valid forever even though MCA superseded it.  
  * *Fix:* Never label a locally parsed result just "Valid"—label it **Valid Format** (and only upgrade to **Verified Active** if backed by a live/indexed registry).  
> * **data.gov.in Bulk Dump Lag & LLP Gaps:** If you add Phase 2 enrichment via data.gov.in CSV dumps, companies incorporated in the last 1–3 months won't exist in the dump yet, and LLP master data is often incomplete or in separate files.  
  * *Fix:* Show Not in local index (as of \<snapshotDate\>) instead of Does Not Exist, so users don't falsely reject newly incorporated startups.  
> * **Large Paste Freeze & CSV Formula Injection:**  
  * **UI Freeze:** Even with a Web Worker, rendering 20,000+ rows in a standard HTML \<table\> will lock up the browser tab. Use **virtualized scrolling** (e.g., TanStack Virtual) for the results table.  
  * **CSV Export Security:** If a user pastes a malformed line starting with \=, \+, \-, or @ (e.g., \=HYPERLINK(...)) and clicks **Export CSV**, Excel will execute it as a formula. Prefix any cell starting with those characters with a single quote ' during CSV serialization.

---

*User prompt: Now prepare a plan to build this as a part of this assignment keeping in mind the edge cases and to solve them too Desc of the assignment CIN checker Thank you for applying to FileSure. This is your take-home project: one task, about 3 hours. FileSure (filesure.in) holds the official records of every Indian company and LLP: master data, directors, financials, filings and the original MCA documents. A small team builds it with the best AI tools available. Use AI. We expect it. Claude, ChatGPT, Cursor, Copilot, anything you like. We are not testing whether you can work without AI. We are testing how well you work with it: how you prompt it, how you check it, and what you make with it. There is one task. It takes about 3 hours. Send everything from the Send your work tab by Tuesday, 29 December at 11:59 pm India time. The task: build a CIN checker Every Indian company has a 21-character Corporate Identity Number (CIN), for example L17110MH1973PLC019786. Every LLP has an LLPIN, for example AAA-1234. Build a web page where someone pastes a list of CINs and LLPINs, one per line, and gets back what each one means: \- Valid or not (and if not, exactly what is wrong) \- Company or LLP \- Listed or unlisted \- State \- Year of incorporation \- Company type (public, private, one-person company, government company, …) Research the CIN format yourself. Then put the page online on any free host (GitHub Pages, Vercel, Netlify, …). How we assess the project. AI steering 35 points, system architecture 20, functionality 20, presentation 15 and design 10\. We use automated checks and AI to assess submissions and rank qualified projects for interview slots. Design it as if it were going live on filesure.in tomorrow, for CAs, lawyers and business owners. We will judge: \- How clear and pleasant it is to use, the first time, with no instructions \- Layout, typography, spacing and colour \- How it looks and works on a phone as well as on a laptop \- What it shows when the input is empty, wrong, or very long What to send 1\. Live link to the page. It must open for anyone, without signing in. 2\. Code repository. A public GitHub link, with all your code pushed. 3\. Your full AI chats. Every conversation you had with AI for this task, unedited. We read them to see how you prompt. For Claude.ai or ChatGPT, share links to the chats, and also save each chat as a Markdown file (.md) in a folder named ai-chats in your repository. Use a chat-export browser extension: it saves the whole chat as Markdown in one click. We need Markdown, not PDF or screenshots. Open the file and check it shows your own messages in full. Don’t ask the AI to write out the chat for you: that is a rewrite, not the chat. We can’t always open share links, and a chat we can’t read counts as not sent. For Claude Code, Cursor or another editor, export the chat history into that same folder. 4\. A video where you show us your project, as you would in a live interview. About 5 minutes, 10 at most. How to make it is just below. Without the AI chats and the video, the project is not reviewed. The video: show us your project, as you would in a live interview Imagine we are sitting across from you and we say, “Show us what you built.” Share your screen, turn your camera on, and talk us through it. About 5 minutes is enough, 10 at most. We’d like to hear the story of your project: \- What you built. Open the page and use it, the way a customer would. \- How the parts connect. Trace one example from input to result. What could go wrong and how would you check it? You can use AI throughout. You don’t need to write or explain individual lines of code. \- The decisions you made. What did you choose, and why? What did you decide against? \- How you steered the AI. What did you ask for, and where did you have to change its direction? \- What the AI got wrong. Show us a real example. \- How you fixed it. How did you notice, and what did you do? Talk to us, don’t read to us. In an interview you wouldn’t read your answers from a page, so please don’t do it here, and don’t ask AI to write a script. A few points on paper are fine. So are pauses, small mistakes and simple English. You built this, so nobody can explain it better than you. If you read from a script, we can’t take your project forward, because we can’t tell what you understand. The next round: live, with your AI tools If we shortlist you, we meet for 30 minutes on a video call. You share your screen, and we ask you to change something in your own page, live, using whatever AI tools you like, while you talk us through it. What we look at \- Does it work? We’ll paste in tricky numbers. \- Is it well designed? Would a first-time visitor understand it and enjoy it? \- How do you prompt? Clear asks, good context, steering the AI when it goes wrong, not just accepting its first answer. \- Do you understand what you built? Can you explain it simply?*

### **Response: 1\. Aligning the Build with FileSure's Rubric**

Before writing code, anchor your effort to the exact weights FileSure grades on:

| Criteria | Weight | How to Score Full Marks |
| :---- | :---- | :---- |
| **AI Steering** | **35%** | Don't one-shot the app. Prompt in phases (spec → tests → core → UI), explicitly catch AI mistakes (like outdated state codes or naive regexes), and keep every raw chat in ai-chats/\*.md. |
| **System Architecture** | **20%** | Pure TypeScript core/ package completely decoupled from React UI, versioned lookup registries, error-accumulating pipeline, and automated Vitest unit tests. |
| **Functionality** | **20%** | Pass every tricky MCA edge case, dirty copy-paste, empty state, and 10,000-line stress test without freezing. |
| **Presentation** | **15%** | Clean README \+ natural 6–7 min walkthrough video showing a real AI mistake you caught and fixed. |
| **Design** | **10%** | Built for CAs and lawyers: high-contrast typography, zero-instruction clarity, instant sample buttons, mobile card view, and inline character-level error highlighting. |

### **2\. Recommended Stack & Folder Structure**

Use **Vite \+ React \+ TypeScript \+ Tailwind CSS \+ Vitest**, deployed on **Vercel**. It has zero server latency, deploys in 30 seconds, and is effortless to modify live during the 30-minute next-round interview.

filesure-cin-checker/  
├── ai-chats/                    \# Mandatory: unedited .md exports of all AI chats  
├── src/  
│   ├── core/                    \# Zero React/DOM dependencies (pure TS)  
│   │   ├── types.ts             \# ParseResult, ValidationIssue, span offsets  
│   │   ├── registries/  
│   │   │   ├── rocCodes.ts      \# ROC code \-\> { state, rocName, isLegacy }  
│   │   │   ├── companyTypes.ts  \# PTC, PLC, OPC, NPL, GOI, SGC, FTC, etc.  
│   │   │   └── nicDivisions.ts  \# Optional 2-digit NIC sector lookup (nice bonus)  
│   │   ├── normalizer.ts        \# BOM, NBSP, en-dash, prefix & space stripping  
│   │   ├── classifier.ts        \# Length/shape heuristics \-\> CIN \| LLPIN \| FCRN \| UNKNOWN  
│   │   ├── cinParser.ts         \# Positional \+ anchor-based off-by-one slicing  
│   │   ├── llpinParser.ts       \# Segment-level LLPIN diagnostics  
│   │   ├── semanticValidator.ts \# Cross-field rules (L+PTC warning, OPC\<2013 error)  
│   │   └── index.ts             \# parseBatch(rawText) \-\> BatchResult  
│   ├── core/\_\_tests\_\_/          \# Vitest suite covering all tricky edge cases  
│   ├── workers/  
│   │   └── parser.worker.ts     \# Offloads \>1,000-line pastes off the main thread  
│   ├── components/  
│   │   ├── InputPanel.tsx       \# Textarea, sample presets, file drop, clear/paste  
│   │   ├── SummaryBar.tsx       \# Total / Valid Format / Warnings / Invalid / Duplicates  
│   │   ├── ResultsTable.tsx     \# Virtualized table (desktop) \+ Cards (mobile)  
│   │   └── HighlightedCode.tsx  \# Renders CIN/LLPIN with red underlines on bad spans  
│   └── utils/  
│       └── exportCsv.ts         \# Formula-injection-safe CSV/JSON download  
└── README.md

### **3\. 3-Hour Timeboxed Execution Plan**

| Time | Phase | Concrete Deliverables |
| :---- | :---- | :---- |
| **0:00 – 0:25** | **1\. Setup & Edge-Case Test Suite** | Scaffold Vite \+ React \+ TS \+ Tailwind \+ Vitest (bun create vite). Build rocCodes.ts and companyTypes.ts. Write core/\_\_tests\_\_/parser.test.ts with 25+ tricky cases **before** implementing the parser. |
| **0:25 – 1:15** | **2\. Deterministic Core Engine** | Implement normalizer.ts, classifier.ts, cinParser.ts (with anchor-based recovery for 19–23 char CINs \+ OCR homoglyph hints), llpinParser.ts, and semanticValidator.ts. Run vitest until 100% green. |
| **1:15 – 2:10** | **3\. CA-Grade UI & Responsiveness** | Build the workspace: clean header (FileSure-inspired trust palette: crisp white, deep slate \#0F172A, royal blue \#1D4ED8, emerald/amber/rose status pills), left/top paste box with **"Try Sample Batch"** (mix of valid CINs, LLPINs, and broken codes), filter tabs (All / Valid / Warnings / Invalid), inline HighlightedCode error spans, expandable error explanations, and mobile card layout. |
| **2:10 – 2:35** | **4\. Scale, Polish & Deploy** | Add Web Worker \+ @tanstack/react-virtual (or clean pagination) for 10,000+ line pastes. Add CSV/JSON export with Excel formula sanitization. Test empty state, single bad line, 10k-line paste, and 375px mobile viewport. Push to GitHub & deploy to Vercel. |
| **2:35 – 3:00** | **5\. AI Logs & Walkthrough Video** | Export every AI conversation (Claude/ChatGPT/Cursor/Claude Code) as raw .md into ai-chats/, open each file to verify your prompts appear verbatim, write a crisp README.md, and record a 6–7 min unscripted Loom/OBS walkthrough. |

### **4\. Edge-Case Defense Checklist (Must-Pass Tests)**

Make sure your Vitest suite and UI explicitly handle every one of these:

> * **ROC Codes vs. State Codes:** Map all 36 states/UTs **plus** MCA-specific ROC codes: PN (Pune/Maharashtra), TZ (Coimbatore/Tamil Nadu), LH (Ladakh), CT/CG, OR/OD, TG/TS, UR/UT, and the **5 Feb 2026 ROC codes** (DC Delhi-II, UW UP-II/Noida, MR Mumbai-II, ME Nagpur, WR Kolkata-II). Display both State and ROC (e.g., Maharashtra (ROC Pune)).  
> * **LLPIN Honesty:** For AAA-1234, show Entity: LLP, Listing: Not Applicable (LLPs cannot list), and explicitly label State and Year as Not encoded in LLPIN rather than leaving confusing blank cells.  
> * **Malformed LLPIN Routing:** Route 5–10 char strings (or anything with a hyphen) to llpinParser so AA-1234 says *"Prefix has 2 letters; expected 3"* instead of *"Unknown format"*.  
> * **Off-by-One CIN Anchor Slicing:** For 19–23 char strings (e.g., U74999MH2020PTC12345), anchor on the 3-letter company type (PTC) and 4-digit year (2020) to report *"Registration number has 5 digits; expected 6"* instead of cascading false errors.  
> * **OCR Homoglyph Hints:** When O appears in a numeric slot (202O) or 0/1 in a letter slot, add a helpful hint (*"Contains letter 'O' in Year — did you mean '0'?"*).  
> * **Semantic Rules (Error vs. Warning):**  
  * OPC with year \< 2013 → **Error** (OPCs were introduced under the Companies Act, 2013).  
  * L \+ PTC → **Warning** (*"Valid format — uncommon, typically debt-listed Private Limited"*), still marked valid.  
  * L \+ OPC → **Error** (OPCs cannot be listed).  
  * year \> currentYear → **Error** (future incorporation year).  
> * **Foreign Entities (FCRN):** Detect ^F\\d{5}\$ and label it clearly as Foreign Company (FCRN) instead of rejecting it as invalid garbage.  
> * **Dirty Copy-Paste Normalization:** Strip UTF-8 BOM (\\uFEFF), NBSP, zero-width spaces, quotes, trailing commas, and normalize en-dash/em-dash (–, —) to \-. Strip common prefixes like CIN: or 1\. and attach a subtle info badge showing the cleaned value.  
> * **Duplicate Detection:** Flag repeated lines with a Duplicate (first seen on line X) badge while keeping row-for-row alignment with the user's pasted list.  
> * **Truthful Status Labels:** Use **Valid Format** (not "Verified Active") with a subtle footnote explaining that structural validation checks MCA rules locally without querying live MCA Master Data.  
> * **Scale & Security:** Handle 10,000+ lines smoothly (Web Worker \+ virtualized list) and prefix CSV cells starting with \=, \+, \-, @ with ' to prevent Excel formula injection.

### **5\. How to Win the 35-Point "AI Steering" Score**

FileSure's reviewers read your ai-chats/\*.md files to see if you direct the AI like an engineer rather than copy-pasting blindly:

> 1. **Prompt with constraints first:** Start your coding session by giving the AI your LLD, TypeScript interfaces, and the exact list of edge cases—don't just ask *"build a CIN checker"*.  
> 2. **Audit the AI's domain knowledge:** When the AI generates stateCodes.ts or companyTypes.ts, explicitly check its output against MCA's real list. If it misses PN, TZ, LH, or the Feb 2026 codes (DC, UW, MR, ME, WR), or hard-errors L \+ PTC, **correct it in the chat** and explain *why*. That interaction is gold for both the AI-steering rubric and the *"What the AI got wrong"* video section.  
> 3. **Iterate on UX with real critique:** After the first UI render, test it on a 375px mobile screen and paste messy Excel/PDF data. Prompt the AI specifically to fix layout overflow, unreadable error messages, or missing empty states.  
> 4. **Never summarize or edit the chat logs:** Export raw Markdown directly from your browser extension / Claude Code /export / Cursor export, and open every .md file to confirm your own prompts are intact.

### **6\. Video Walkthrough Outline (6–7 Minutes, Unscripted)**

Jot these 6 bullets on a sticky note—talk naturally, don't read:

> 1. **Live Demo as a CA (1.5 min):** Open the live Vercel URL. Show the empty state, click **"Load Sample Batch"**, then paste a messy mix (a valid Listed company, an LLPIN with an en-dash, a 20-char typo CIN, an OPC from 2010, and a Feb 2026 MR code). Filter to Invalid, inspect the inline red character highlights, resize to mobile width, and export CSV.  
> 2. **How the Parts Connect (1.5 min):** Trace one CIN from raw paste → normalizer → classifier → cinParser \+ semanticValidator → UI table. Briefly explain why core/ is pure TypeScript with Vitest tests and how a Web Worker keeps 10,000-line pastes fast.  
> 3. **Key Decisions & Trade-offs (1 min):** Why deterministic local parsing instead of scraping MCA (instant, zero downtime, handles 10k lines, truthful *"Valid Format"* badge); why ROC codes instead of naive ISO states; why LLPINs explicitly state that State/Year aren't encoded.  
> 4. **How You Steered the AI (1 min):** Walk through your phased approach (research → LLD → test-first → UI polish) rather than one-shotting.  
> 5. **What the AI Got Wrong & How You Caught It (1.5 min):** Show a real moment from your session (e.g., AI using a single pass/fail regex that couldn't pinpoint errors, missing ROC codes like PN/TZ/DC, or treating debt-listed L+PTC as an error) and how your unit test or domain check caught and fixed it.

### **7\. Final Pre-Submission Check**

> * **Live URL:** Opens in an Incognito window with zero login required.  
> * **Public GitHub Repo:** All source code \+ README.md \+ ai-chats/\*.md committed and visible in Incognito.  
> * **AI Chat Verification:** Every .md file inside ai-chats/ opens cleanly on GitHub and shows **both** your exact prompts and the AI's responses (no PDFs, no screenshots, no AI-rewritten summaries).  
> * **Video:** Camera on, screen shared, under 10 minutes, conversational (no script reading), submitted before **Tuesday, Dec 29 at 11:59 PM IST**.

---

*User prompt: Now check the free needs api and check which of them are free and working , that can be used and append it to the plan.txt*

Response: I will now create plan.txt with the complete build plan, edge-case checklist, and the appended research on currently free and working CIN/MCA APIs.

I have generated plan.txt with the complete build plan and the verified free API research appended in Section 8\. Let me know if you want to start scaffolding the core parser or the Vitest edge-case suite next\!

---

*User prompt: The current design lacks proper scaling , add redis to scale this and modify the plan to handle multiple requests and scale it , Deploying it in the vercel, tech stacks might use the elysia js or the fastapi for the backend and for frontend prefer astro or react or simple html for the use case ????*

Response: Before adding Redis, it helps to separate **two completely different scaling bottlenecks** so you don't over-engineer the wrong layer—something FileSure's reviewers will actively look for under **System Architecture (20 pts)**:

> 1. **Deterministic parsing (syntax \+ ROC \+ semantic rules):** Running this in the user's browser (via a Web Worker) already scales infinitely—every user brings their own CPU, costing you zero server compute even if 50,000 people paste 10,000 lines at once.  
> 2. **Multi-user API requests & live/registry enrichment (where Redis actually shines):** The moment you expose a backend API or enrich CINs/LLPINs against upstream APIs (data.gov.in, QorpIQ, MCA), your bottlenecks become **upstream rate limits, latency, duplicate lookups, and burst traffic**. That is where **Redis \+ a stateless backend** turns a toy project into a production-grade system.

### **1\. Stack Verdict for Vercel (and a 3-Hour Build)**

#### **Backend: ElysiaJS vs. FastAPI**

| Factor | ElysiaJS (TypeScript / Bun) | FastAPI (Python) |
| :---- | :---- | :---- |
| **Shared Parser Code** | **Zero duplication.** Import the exact same core/ TypeScript parser in both the frontend and backend. | Must duplicate the parser in Python and TS (or lose instant client-side validation). |
| **Vercel Fit** | First-class Web Standard Fetch API (export default app); ultra-fast cold starts on Vercel Serverless/Bun. | Supported via Vercel Python Functions, but heavier cold starts and separate dependency management. |
| **Type Safety** | End-to-end typed RPC via **Eden Treaty** \+ built-in schema validation (TypeBox). | Strong server-side validation via Pydantic, but requires OpenAPI codegen for frontend types. |
| **30-Min Live Interview** | One language, one repo, instant edits across UI \+ API. | Context-switching between Python and TS under time pressure. |

**Winner: ElysiaJS.** Sharing core/ between frontend and backend eliminates drift between client and server validation rules and is far cleaner to explain in the walkthrough video.

#### **Frontend: React vs. Astro vs. Simple HTML**

| Factor | React (Vite \+ TS \+ Tailwind) | Astro | Simple HTML \+ Vanilla JS |
| :---- | :---- | :---- | :---- |
| **App Shape** | Built for interactive single-page tools (live filtering, virtualized 10k-row tables, inline error highlighting, mobile cards). | Built for content/marketing sites. You would just wrap the entire app in one giant \<CinChecker client:load/\> React island anyway. | Fast initial load, zero build step, but painful DOM state management once you add filters, virtualization, and error spans. |
| **Performance** | Very fast with @tanstack/react-virtual \+ Web Worker. | Great initial HTML paint, identical runtime once hydrated. | Fast for small lists; gets messy fast for 10,000-line virtualized tables. |
| **Live Interview Edits** | Easiest to add a new filter, column, or API state in 10 minutes. | Extra Astro/island boilerplate for no real benefit on a 1-page tool. | Brittle manual DOM updates when asked to add features live. |

**Winner: React (Vite \+ TypeScript \+ Tailwind)** — or **Astro with a React island** *only* if you want a static SEO landing/docs section around the tool (e.g., "What is a CIN?" reference guide for CAs). For a 3-hour build, **Vite \+ React** is the sharpest choice.

### **2\. Scaled Architecture with Redis on Vercel**

#### **Why Upstash Redis (Not Standard TCP Redis)**

Vercel Serverless Functions spin up and tear down per request. Traditional TCP Redis clients (ioredis) exhaust connection pools under concurrent bursts. **Upstash Redis** uses HTTP/REST, requires zero connection pooling, runs at sub-10ms latency, and fits cleanly inside Vercel's free tier.

#### **Request & Scaling Flow**

User Browser (React \+ Web Worker)  
  ├── Phase 1 (Instant, 0ms server load): Local core/ parser validates 10,000 lines  
  │  
  └── Phase 2 (On-Demand / API Enrichment): POST /api/v1/enrich (chunks of 50 unique IDs)  
        │  
        ▼  
Vercel Serverless Function (ElysiaJS)  
  ├── 1\. Rate Limiter (Upstash Sliding Window: 30 req/min per IP)  
  ├── 2\. Input Validation (TypeBox) \+ Deduplication  
  ├── 3\. Redis Batch Lookup: MGET cin:v1:{id1} cin:v1:{id2} ... (1 round-trip\!)  
  │        ├── Cache Hits  ──► Return immediately  
  │        └── Cache Misses ──► Check Global Upstream Quota (quota:mca:YYYY-MM-DD)  
  │                              ├── Under quota ──► Coalesced fetch (max 5 concurrent)  
  │                              │                   ──► Pipeline SETEX into Redis  
  │                              └── Quota exhausted ──► Graceful fallback:  
  │                                                      return deterministic decode \+  
  │                                                      enrichment: { status: "QUOTA\_EXCEEDED" }  
  └── 4\. Response with Cache Headers (X-Cache-Hits, X-Cache-Misses, X-RateLimit-Remaining)

### **3\. Four Redis Patterns to Include (High Architecture Score)**

> 1. **Batch MGET \+ Pipelined SETEX (Eliminates N+1 Redis Calls)**  
   * If a user pastes 500 CINs (say 120 unique valid ones), the frontend sends them in chunks of 50\.  
   * The backend fetches all 50 keys in **one single MGET call** instead of 50 sequential Redis queries, then writes back misses in a single **Redis pipeline**.  
> 2. **Positive \+ Negative Caching (Stops Cache Penetration)**  
   * **Valid company found (cin:v1:{ID}):** Cache for **7 days** (604800s). Company master data (state, incorporation date, name) rarely changes.  
   * **Not found in upstream (cin:v1:{ID} \= {"status":"NOT\_FOUND"}):** Cache for **6 hours** (21600s). Prevents malicious or typo-heavy batches from hammering your upstream API repeatedly, while still letting newly incorporated companies show up later.  
> 3. **Two-Tier Rate Limiting (@upstash/ratelimit)**  
   * **Per-IP Sliding Window:** e.g., 30 requests/minute per IP (rl:ip:{ip}). Returns HTTP 429 with Retry-After if exceeded.  
   * **Global Upstream Quota Guard (quota:upstream:{YYYY-MM-DD}):** Tracks daily calls against free-tier limits (e.g., QorpIQ's 100/day or data.gov.in limits). When near the cap, the API **never crashes**—it gracefully degrades to deterministic local parsing and marks enrichment as SKIPPED\_QUOTA.  
> 4. **In-Flight Stampede Protection (lock:fetch:{ID})**  
   * If 20 concurrent users look up the same newly uncached CIN at the exact same millisecond, a short-lived Redis lock (SET lock:fetch:{ID} 1 NX EX 10\) ensures only one serverless invocation hits the upstream API rather than 20 duplicate calls.

### **4\. Updated Project Structure (Monorepo-Light on Vercel)**

Deploying **Vite \+ React** alongside **ElysiaJS** in a single Vercel project requires zero extra infrastructure:

filesure-cin-checker/  
├── api/  
│   └── \[\[...route\]\].ts          \# Vercel Serverless entry exporting ElysiaJS app  
├── src/  
│   ├── core/                    \# Shared pure TS engine (used by BOTH React & ElysiaJS)  
│   │   ├── types.ts  
│   │   ├── registries/          \# rocCodes.ts (incl. Feb 2026 codes), companyTypes.ts  
│   │   ├── normalizer.ts        \# BOM, Unicode dashes, prefixes, whitespace  
│   │   ├── classifier.ts        \# Shape heuristics \-\> CIN \| LLPIN \| FCRN \| UNKNOWN  
│   │   ├── cinParser.ts         \# Positional \+ anchor-based off-by-one \+ OCR hints  
│   │   ├── llpinParser.ts  
│   │   ├── semanticValidator.ts \# L+PTC warning, OPC\<2013 error  
│   │   └── index.ts  
│   ├── server/                  \# ElysiaJS backend modules  
│   │   ├── app.ts               \# Routes: POST /api/v1/validate, POST /api/v1/enrich, GET /api/v1/health  
│   │   ├── redis.ts             \# Upstash Redis client \+ MGET/pipeline helpers  
│   │   ├── rateLimit.ts         \# Per-IP sliding window \+ daily upstream quota guard  
│   │   └── enricher.ts          \# Upstream adapter (data.gov.in / QorpIQ) with timeout \+ fallback  
│   ├── workers/  
│   │   └── parser.worker.ts     \# Client-side Web Worker for 10,000+ line pastes  
│   ├── components/              \# React UI (InputPanel, SummaryBar, Virtualized ResultsTable, HighlightedCode)  
│   └── utils/  
│       └── exportCsv.ts         \# Formula-injection-safe CSV export  
├── ai-chats/                    \# Unedited .md chat exports  
├── vercel.json                  \# Rewrites /api/\* \-\> ElysiaJS function, /\* \-\> Vite SPA  
└── package.json

### **5\. Updated 3-Hour Timeboxed Build Plan**

| Time | Phase | Deliverables |
| :---- | :---- | :---- |
| **0:00 – 0:25** | **1\. Setup \+ Edge-Case Tests** | Scaffold Vite \+ React \+ TS \+ Tailwind \+ Vitest \+ ElysiaJS \+ @upstash/redis \+ @upstash/ratelimit. Build rocCodes.ts & companyTypes.ts. Write 25+ Vitest edge-case tests first. |
| **0:25 – 1:05** | **2\. Shared core/ Engine** | Implement normalizer, classifier, anchor-slicing cinParser, llpinParser, and semanticValidator. Get Vitest 100% green. |
| **1:05 – 1:40** | **3\. ElysiaJS \+ Upstash Redis Layer** | Wire /api/v1/validate (stateless batch API) and /api/v1/enrich (deduplication → MGET cache → per-IP & daily quota guard → upstream adapter → pipelined SETEX). Add graceful degradation if Redis env vars are absent or upstream times out. |
| **1:40 – 2:20** | **4\. CA-Grade React UI** | Build paste box, sample batch loader, summary KPI bar, filter tabs, inline red character error spans, optional **"Verify Live Registry"** toggle (calls /api/v1/enrich in chunks of 50 with a cache-hit badge), mobile cards, and formula-safe CSV export. |
| **2:20 – 2:40** | **5\. Stress Test & Vercel Deploy** | Add Web Worker \+ virtualization for 10,000-line pastes. Set UPSTASH\_REDIS\_REST\_URL and UPSTASH\_REDIS\_REST\_TOKEN in Vercel. Verify cold/warm cache headers (X-Cache-Hits) and 429 rate-limit behavior in production. |
| **2:40 – 3:00** | **6\. AI Chats & Video** | Export all raw .md chats into ai-chats/, verify prompts are intact, update README.md with the architecture diagram, and record the 6–7 min walkthrough. |

### **6\. One Crucial Safety Net for the Rubric**

Always design the Redis \+ enrichment layer to **fail open**—if Upstash or an upstream government API is unreachable or rate-limited, your app must **never block the user**. Deterministic decoding always completes in milliseconds, and enrichment simply shows a calm, honest status (Registry check unavailable — showing structural decode). That guarantees 100% uptime when FileSure's automated grader tests your live URL.

If you'd like, I can update plan.txt with this revised ElysiaJS \+ React \+ Upstash Redis architecture so you have a single clean blueprint to work from.

---

*User prompt: Now generate the prd.md and the plan.md with the plan discussed above*

Response: I will now generate prd.md (the Product Requirements Document covering user personas, functional specs, edge cases, API contracts, and non-functional requirements) and plan.md (the 3-hour execution plan, ElysiaJS \+ React \+ Upstash Redis architecture, and submission checklist).

I have created both prd.md and plan.md with the complete product requirements, edge-case specifications, and the scaled React \+ ElysiaJS \+ Upstash Redis architecture for Vercel. Let me know when you're ready to start scaffolding the project or writing the Vitest edge-case suite\!

---

*User prompt: Does cin reveal the company nakme*

Response: **No.** A 21-character CIN does not encode or reveal the company's name.

From the CIN string alone, you can only decode six structural attributes:

> 1. **Listing status** (L / U)  
> 2. **NIC industry code** (5 digits)  
> 3. **State / ROC code** (2 letters)  
> 4. **Year of incorporation** (4 digits)  
> 5. **Company type** (3 letters — PTC, PLC, OPC, etc.)  
> 6. **RoC registration number** (6 sequential digits)

To get the **company name** (along with status like *Active* or *Strike Off*, registered address, or directors), you have to look up that CIN in an external registry—such as the **MCA Master Data portal**, a third-party API, or a local database indexed from the data.gov.in bulk MCA dataset (which is what Phase 2 enrichment in your plan handles).

For your FileSure assignment, notice that **company name isn't required** in the core prompt—every required output for a CIN is deterministically encoded in the string itself, so your Phase 1 local parser covers the core spec completely, while optional Phase 2 enrichment can surface the company name as a bonus.

---

*User prompt: Really in the searching for a good design template that could work out for this kind of a design. It's like been a one page single design with the brand and the input field with the checker kind of what can I grab out?*

Response: Skip heavy SaaS dashboard templates with left sidebars—they waste horizontal space and make a single-purpose tool feel cluttered. For a tool CAs and lawyers can understand in 2 seconds with zero instructions, use a **Centered Single-Column Utility Shell** (max-w-5xl)—the same spatial pattern used by tools like **Stripe's test tools, JWT.io, and Vercel's utilities**.

### **1\. Best Free Templates & Kits to Grab Right Now**

If you are building with **React \+ Vite \+ Tailwind**, grab one of these instead of designing from scratch:

| Source | What to Grab | Why It Fits This Assignment |
| :---- | :---- | :---- |
| **shadcn/ui (CLI)** | Table, Tabs, Badge, Tooltip, Card, Textarea, Button \+ the **Data Table** block | Zero visual bloat, accessible out of the box, and looks like an institutional fintech product immediately. |
| **Shadcn UI Kit — Free Tables** | **Table 1 (Invoices)** or **Table 6 (Status Tabs \+ Counts)** from shadcnuikit.com | Already includes the exact toolbar you need: status filter tabs with live counts (All (12), Valid (8), Invalid (4)), search box, tabular numbers, and row copy actions. |
| **Tremor Raw (tremor.so)** | **KPI Bar** \+ **Data Table** components | Designed specifically for finance, audit, and compliance dashboards—crisp 1px borders, subtle backgrounds, and dense readability. |
| **Preline UI (preline.co)** | Free **Stacked Application Layout** \+ **Filterable Table** | Pure Tailwind copy-paste HTML/React blocks if you want zero library overhead. |

### **2\. Three Real-World UX Details to Borrow**

Rather than copying a generic landing page, borrow these three specific patterns from best-in-class developer/finance tools:

> 1. **Color-Coded Segment Breakdown (from jwt.io):** When a user expands or clicks any valid CIN row, display the 21 characters broken into 6 subtle color-tinted pills (L · 17110 · MH · 1973 · PLC · 019786\) with labels underneath. That instantly teaches a first-time visitor what a CIN means without a wall of explanatory text.  
> 2. **One-Click "Try Sample Batch" (just like FileSure's own XBRL viewer):** Put a subtle button right inside the empty input header: *"Load sample batch (6 IDs)"*. Include a mix of a Listed company, an LLPIN, a broken CIN, a Feb 2026 ROC code, and **FileSure's own real CIN (U62013MH2023PTC411571)** as a sharp Easter egg.  
> 3. **Inline Character Error Highlighting (from regex101):** For invalid rows, render the pasted code in monospace and highlight *only the broken slice* in soft rose (bg-rose-100 text-rose-700 underline decoration-wavy), with the exact plain-English reason right below it.

### **3\. Exact One-Page Layout Blueprint**

Structure the page as **5 tight vertical bands** on a \#F8FAFC (cool slate-50) canvas:

> 1. **Slim Top Bar (h-14, white, 1px bottom border):** Left: brand mark \+ CIN & LLPIN Checker \+ subtle Bulk Validator pill. Right: a small Format Reference modal trigger (keeps the main page clean while giving CAs a quick ROC/Company-type cheat sheet).  
> 2. **Compact Header \+ Input Card (bg-white rounded-xl border border-slate-200 shadow-xs):**  
   * One-line headline (*"Paste CINs or LLPINs, one per line"*)—no giant marketing hero banner pushing the tool below the fold.  
   * Monospace \<textarea\> with live line counter, **Load Sample Batch**, **Clear**, and a drag-and-drop .txt/.csv hint.  
   * Instant validation as you paste (no hunting for a submit button, though a primary Check button or Verify Live Registry toggle works nicely beside it).  
> 3. **Summary Strip (4 compact stat pills in a single row):** Total · Valid Format (emerald) · Warnings (amber) · Invalid (rose) — clicking any stat pill filters the table below.  
> 4. **Results Card (Desktop Table → Mobile Stacked Cards):**  
   * **Toolbar:** Search filter, All / Valid / Warnings / Invalid tabs with counts, and **Export CSV** button.  
   * **Columns:** Identifier (monospace \+ inline error highlight) \| Status (pill) \| Entity (Company / LLP) \| Listing \| State / ROC \| Year \| Company Type.  
   * **Mobile (\< 768px):** Automatically switch each table row into a clean stacked card with the CIN \+ status badge on top and a 2-column key/value grid below so there is zero horizontal scrolling.  
> 5. **Quiet Footer:** Honest disclaimer (*"Structural validation based on MCA CIN/LLPIN rules. Not affiliated with the Ministry of Corporate Affairs."*), mirroring FileSure's own transparency notice.

### **4\. Ready-to-Paste Design Tokens (Give This to Your AI Coder)**

Dropping these exact tokens into your first UI prompt prevents the generic "purple AI gradient" look:

> * **Surface & Borders:** Canvas \#F8FAFC, Card \#FFFFFF, Border \#E2E8F0 (1px solid), Subtle hover \#F1F5F9  
> * **Text:** Primary \#0F172A, Secondary \#475569, Muted \#94A3B8  
> * **Brand Accent:** Deep Trust Blue \#1D4ED8 (hover \#1E40AF)  
> * **Semantic Status Pills (soft bg \+ dark text \+ subtle border):**  
  * **Valid Format:** bg-emerald-50 text-emerald-700 border-emerald-200  
  * **Warning (e.g., L+PTC):** bg-amber-50 text-amber-800 border-amber-200  
  * **Invalid:** bg-rose-50 text-rose-700 border-rose-200  
> * **Typography:** Inter for UI labels, JetBrains Mono (with font-variant-numeric: tabular-nums) for all CINs, LLPINs, years, and counts.

**Sources**

> 1. [FileSure: Company Search India \- App Store \- Apple](https://apps.apple.com/in/app/filesure-company-search-india/id6759514259)

---

*User prompt: Get me a website where designs are sold. I don't want to make custom.*

Response: Here are the best marketplaces where you can buy ready-made designs and coded templates so you don't have to design from scratch.

### **1\. Coded Templates (Plug Straight Into React / Tailwind / Astro)**

Best for a 3-hour build—you get working code immediately instead of converting a mockup.

| Website | What They Sell | Typical Price | Best Fit For |
| :---- | :---- | :---- | :---- |
| **ThemeForest** (themeforest.net) | Huge catalog of React, Tailwind, and HTML SaaS/dashboard templates | $15–$40 (per template) | Cheapest one-off purchase with hundreds of finance/utility layouts. |
| **Shadcnblocks** (\[shadcnblocks.com/templates\](https\://shadcnblocks.com/templates)) | Production React, Next.js, and Astro \+ Tailwind \+ shadcn/ui templates & 4,000+ blocks | \$79+ (single) / free starter available | Cleanest modern code if you are using React \+ Tailwind \+ shadcn/ui. |
| **Preline UI** (preline.co/templates) | Tailwind CSS SaaS, finance, and application templates (includes free demos \+ AI MCP integration) | Free demos / Pro bundle | High-trust fintech/payments layouts and data tables. |
| **Cruip** (cruip.com) | Minimalist SaaS and developer-tool templates in React, Next.js, and HTML/Tailwind | \~$49–$89 | Clean, uncluttered single-page utility aesthetics without dashboard bloat. |
| **Tailkits** (tailkits.com) | Curated directory of paid & free Tailwind v4 \+ shadcn/ui templates and sections | $29–$89+ | Comparing multiple Tailwind template sellers in one place. |

*(Note: **Tailwind Plus / Tailwind UI** closed to new customers in October 2026, so skip it and use Shadcnblocks or Preline instead.)*

### **2\. Design Marketplaces (Figma UI Kits & Visual Templates)**

Best if you want to browse polished visual designs, buy a kit, and feed the screenshots/Figma frames to your AI coding tool.

> * **UI8 (ui8.net)** — The highest-craft marketplace for fintech, B2B SaaS, and compliance web app UI kits (mostly Figma, some with coded React/Tailwind versions; typically $28–$78).  
> * **Creative Market (creativemarket.com)** — Broad marketplace for clean web UI kits, Figma SaaS templates, and landing pages ($15–$50).  
> * **Framer Marketplace (\[framer.com/marketplace\](https\://framer.com/marketplace))** — Great for browsing slick single-page tool layouts (note: Framer sites don't export clean React code for a custom TS parser, so use it for visual reference rather than hosting your app).

### **Quick Tip Before Buying**

For your FileSure assignment, pick a **single-page or SaaS utility React \+ Tailwind template** (from **ThemeForest**, **Cruip**, or **Shadcnblocks**) rather than a heavy 50-page admin dashboard. Heavy admin templates come with bloated sidebar routing and unused dependencies that will slow you down during the **30-minute live interview** when they ask you to modify the page on screen.

**Sources**

> 1. [Tailwind Plus Components & Templates \- Tailkits](https://tailkits.com/components/tailwind-plus/)

---

*User prompt: for this type of ui spec*

Response: For a **one-page utility/checker UI** (slim brand header → bulk paste box → 4-stat summary strip → filterable, expandable data table), avoid buying 50-page marketing or admin templates—you will spend half your time deleting sidebars and fake pages.

Instead, buy from **section/block marketplaces** that sell production-ready **fintech & data-table blocks** you can snap straight into React \+ Tailwind.

### **1\. Best Paid Marketplaces for This Exact UI Spec**

#### **Shadcnblocks (shadcnblocks.com) — *Best for snapping together a 1-page tool***

Sells individual page sections and full templates built on React, Tailwind, and shadcn/ui (compatible with Vite, Next.js, and Astro), installable via a single CLI command.

> * **What to grab for your CIN checker:**  
  * **Data Table Blocks** (\[shadcnblocks.com/blocks/data-table\](https\://shadcnblocks.com/blocks/data-table)) — 32+ pre-built tables including **Multi-Filter Data Table**, **Nested Sub-Table** (ideal for expanding a CIN into its 6 color-coded segments), and **Orders/Status Badge Tables**.  
  * **Stats Blocks** (\[shadcnblocks.com/blocks/stats\](https\://shadcnblocks.com/blocks/stats)) — Inline and grid metric strips for your Total / Valid / Warnings / Invalid bar.  
  * **Fintech Templates** — **Charter** or **Zippay** if you want a matching institutional fintech look.  
> * **Pricing:** Free tier available; Pro lifetime bundles from \~\$149.

#### **Shadcn Studio (shadcnstudio.com) — *Best if you're using Claude Code / Cursor***

Sells 1,150+ Tailwind/shadcn blocks, dedicated **Datatable UI Blocks**, a visual **Theme Generator**, Figma-to-Code, and a built-in **MCP server** so your AI coding tool can pull blocks directly.

> * **Pricing:** Free tier \+ All-Access subscription.

#### **Untitled UI React (untitledui.com) — *Best institutional fintech/CA aesthetic***

Built with React 19, Tailwind CSS v4, TypeScript, and React Aria. Their fintech/financial templates have the exact high-trust, crisp-border look that CAs and lawyers expect.

> * **Pricing:** Large open-source free tier (enough for a 1-page checker); full Pro library from \$349.

#### **AlignUI Pro (alignui.com) — *Best for dense compliance & audit UIs***

Specifically crafted for fintech and B2B SaaS apps with heavy tables, status pills, filters, and form inputs, bundled with a matching Figma design system.

> * **Pricing:** From \$299.

#### **ThemeForest (themeforest.net) — *Best cheap one-off purchase ($15–$40\)***

If you want a single low-cost React \+ Vite \+ Tailwind \+ TypeScript template rather than a block library subscription:

> * **Crystal** — React \+ TypeScript \+ Vite \+ Tailwind CSS v4 finance dashboard template (light & dark mode).  
> * **Tailwise** — React \+ TypeScript \+ Tailwind CSS template that ships with AGENTS.md guides for Claude Code and Cursor.

#### **UI8 (ui8.net) — *Best if you want a Figma design ($20–$40\) to hand to AI***

If you prefer buying a polished visual mockup and letting your AI tool code it:

> * **AnalytiX: Finance Dashboard UI Kit** — Figma kit with 200+ components including tables, search, filter chips, and status cards (light/dark, responsive).  
> * **Vireon — Fintech SaaS UI Kit** (\$39) — Clean fintech typography, spacing, and responsive desktop/mobile layouts.

### **2\. The Exact 3-Piece Shopping List (So You Don't Overbuy)**

Whichever site you pick, you only need **three pre-built blocks** to cover 100% of the FileSure UI spec:

> 1. **Inline Stats Strip** (4 compact KPI cards: Total, Valid Format, Warnings, Invalid).  
> 2. **Multi-Filter Data Table with Status Badges** (search input \+ status tabs \+ sortable columns \+ mobile card fallback).  
> 3. **Expandable Row / Sub-Table** (to reveal the 6-part CIN breakdown and exact error messages cleanly without cluttering the main table).

For a 3-hour assignment, **Shadcnblocks** (or **Untitled UI React's free tier** \+ **Shadcn Studio's free datatable blocks**) is the fastest path—you can pull just those 3 components via CLI in 5 minutes without inheriting a bloated multi-page template.

**Sources**

> 1. [19 Best shadcn/ui Templates & Starter Kits for 2026 \- AdminLTE.IO](https://adminlte.io/blog/shadcn-ui-templates/)  
> 2. [Shadcn Studio \- Shadcn UI Components, Blocks & Templates](https://shadcnstudio.com/)  
> 3. [19 Best React Dashboards in 2026 \| Untitled UI](https://www.untitledui.com/blog/react-dashboards)  
> 4. [Fintech Dashboard Website Templates \- ThemeForest](https://themeforest.net/search/fintech%20dashboard)  
> 5. [AnalytiX: Finance Dashboard UI Kit \- UI8](https://ui8.net/smeet-designs/products/analytix-finance-dashboard-ui-kit)

---

*User prompt: How can we md export the t3 code chats*

Response: T3 Code (pingdotgg/t3code) does not ship a built-in whole-thread Markdown export command in most stable builds yet, though it stores every thread locally in a SQLite database at \~/.t3/userdata/statev2.sqlite (or state.sqlite on V1).

### **Option 1: Check if Your Build Has Native Export First**

Recent nightly builds (late Dec 2026\) introduced an export command. Check before using a script:

> 1. Open your thread in T3 Code, click the **thread header menu (...)** or **right-click the thread in the sidebar**, and look for **Export thread → Markdown (.md)**.  
> 2. Or test from your terminal:  
>    t3 thread export \--format md

>    *Verification:* If supported, T3 Code outputs a .md file directly. If the option isn't there or the command returns an unknown-subcommand error, use Option 2 below.

### **Option 2: Export Directly from T3 Code's Local SQLite Database (Works on All Versions)**

T3 Code stores all conversation transcripts in projection\_threads and projection\_thread\_messages inside \~/.t3/userdata/statev2.sqlite (on Windows: %USERPROFILE%\\.t3\\userdata\\statev2.sqlite).

**Important:** Never open the live statev2.sqlite file read-write while T3 Code is running—it uses SQLite WAL mode and concurrent writes can lock or corrupt the database. The script below safely copies the database (and its \-wal/-shm files) to a temp folder first before reading.

> 1. **Create an export script** named export\_t3\_chats.py in your project root:  
>    import os  
>    import re  
>    import shutil  
>    import sqlite3  
>    import tempfile  
>    from pathlib import Path

>    USERDATA \= Path.home() / ".t3" / "userdata"  
>    OUT\_DIR \= Path("ai-chats")  
>    OUT\_DIR.mkdir(exist\_ok=True)

>    \# Pick V2 database first, fall back to V1  
>    db\_path \= USERDATA / "statev2.sqlite"  
>    if not db\_path.exists():  
>        db\_path \= USERDATA / "state.sqlite"  
>    if not db\_path.exists():  
>        raise FileNotFoundError(f"No T3 Code database found in {USERDATA}")

>    with tempfile.TemporaryDirectory() as tmp:  
>        tmp\_dir \= Path(tmp)  
>        \# Copy main DB \+ WAL/SHM files so recent messages aren't missed  
>        for suffix in ("", "-wal", "-shm"):  
>            src \= Path(f"{db\_path}{suffix}")  
>            if src.exists():  
>                shutil.copy2(src, tmp\_dir / src.name)

>        copy\_db \= tmp\_dir / db\_path.name  
>        conn \= sqlite3.connect(f"file:{copy\_db}?mode=ro", uri=True)  
>        cur \= conn.cursor()

>        \# Verify expected tables exist  
>        tables \= {r\[0\] for r in cur.execute("SELECT name FROM sqlite\_master WHERE type='table'")}  
>        if "projection\_threads" not in tables or "projection\_thread\_messages" not in tables:  
>            print("Unexpected schema. Found tables:", sorted(tables))  
>            raise SystemExit(1)

>        threads \= cur.execute(  
>            "SELECT thread\_id, title, updated\_at FROM projection\_threads ORDER BY updated\_at DESC"  
>        ).fetchall()

>        for thread\_id, title, updated\_at in threads:  
>            msgs \= cur.execute(  
>                """  
>                SELECT role, text, created\_at  
>                FROM projection\_thread\_messages  
>                WHERE thread\_id \= ? AND role IN ('user', 'assistant')  
>                ORDER BY created\_at, message\_id  
>                """,  
>                (thread\_id,),  
>            ).fetchall()

>            if not msgs:  
>                continue

>            safe\_title \= re.sub(r"\[^a-zA-Z0-9\_-\]+", "\_", (title or thread\_id)).strip("\_")\[:60\]  
>            out\_file \= OUT\_DIR / f"t3\_{safe\_title}\_{thread\_id\[:6\]}.md"

>            lines \= \[f"\# {title or thread\_id}\\n", f"\_Thread ID: \`{thread\_id}\` \| Updated: {updated\_at}\_\\n"\]  
>            for role, text, created\_at in msgs:  
>                heading \= "\#\# User" if role \== "user" else "\#\# Assistant"  
>                lines.append(f"\\n---\\n\\n{heading} ({created\_at})\\n\\n{text or ''}\\n")

>            out\_file.write\_text("".join(lines), encoding="utf-8")  
>            print(f"Exported: {out\_file} ({len(msgs)} messages)")

>        conn.close()

> 2. **Run the script** from your repository root:  
>    python export\_t3\_chats.py

>    *Verification:* The terminal prints Exported: ai-chats/t3\_...md (N messages) for each thread.  
> 3. **Keep only the relevant chats and verify them:**  
   * Delete any exported .md files from ai-chats/ that belong to unrelated projects.  
   * Open the remaining .md files and confirm both your exact \#\# User prompts and \#\# Assistant responses appear in full (and remove export\_t3\_chats.py before pushing if you don't want it in your repo).

### **Option 3: Export from the Underlying Provider Directly**

Because T3 Code acts as a control plane over local CLI agents, each underlying agent still keeps its own native session logs:

> * **Claude Code:** Sessions are saved as .jsonl files under \~/.claude/projects/\<project-hash\>/, or you can resume the session in the Claude Code CLI and run /export.  
> * **Codex / OpenCode:** Native histories remain in CODEX\_HOME or your OpenCode session directory.

*(If you run Option 2 and it prints Unexpected schema because your T3 Code version uses different V2 table names, paste the printed table list here and I'll adjust the SQL query immediately.)*

**Sources**

> 1. [t3code/docs/user/thread-migration.md at main \- GitHub](https://github.com/pingdotgg/t3code/blob/main/docs/user/thread-migration.md)  
> 2. [Agent Console: What to Check Before Your Company Adopts One](https://fxai.ai/en/notes/agent-console-layer-enterprise-checks/)  
> 3. [statev2.sqlite replaced while old \-wal/-shm remained: DB 'damaged](https://github.com/pingdotgg/t3code/issues/55546)

---

