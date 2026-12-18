# BriefReady — Round 3 Final Submission

- **Team:** P.E.K.K.A (Nitish A R — Leader, Prajwal Varma, Kada Rohtih, Prajwal K D)
- **Live URL:** https://briefready-orpin-mu.vercel.app/
- **Repository URL:** https://github.com/Nitish-Manikyam/briefready
- **Access:** **No account or login required. Paste a request or click an example.**

> **Deployment status note:** Build `1ba98a0` was pushed and verified live on `https://briefready-orpin-mu.vercel.app/` (`engine.js?v=11`, `aiConfigured: true`, `"Try conflict example (both boxes)"`, zero console/network errors). Follow-up updates—explicit `30s` `maxDuration` in `vercel.json`, generalized rule fixes for arbitrary unit-noun conflicts / passive responsibilities / asset nouns / curly apostrophes / ambiguous project-type fallback (`89cb980`–`2ef9dd3`), reclassifying the 6 seen live-AI cases as [`tests/tuning-6.json`](tests/tuning-6.json), a brand-new 4-case **unseen SYNTHETIC held-out set** ([`tests/held-out.json`](tests/held-out.json), evaluated untuned), fresh-clone README verification, and unit test #25 (`25/25` passing)—are held on local `main` awaiting confirmation to push.

---

## How a Judge Can Test This in 2 Minutes

1. Open **https://briefready-orpin-mu.vercel.app/** (**No account or login required. Paste a request or click an example.**) and click **Restaurant app** (or follow the collapsible **Test it in 2 minutes** panel at the top of the page).
2. Review the detected **Project type**, risk-ranked **Questions to ask the client** (`Blocker`, `Important`, `Nice to have`), **Confirmed requirements** vs **Unclear wording**, **Draft brief** (`To be confirmed` for unresolved fields), and **Deliverables checklist**; click any quote reference to pulse its highlight and edit any line inline.
3. Click **Try reply example** (or **Try conflict example (both boxes)**), click **Re-check with reply** (resolve any flagged **Contradictions to resolve** via **Keep original** / **Use reply**), then click **Copy brief** or **Download .md**. *(Block `/api/analyze` in DevTools Network tab to inspect automatic **`Rule-based draft (AI unavailable)`** fallback.)*

---

## The Three Round 3 Improvements — Honest Status

### Improvement 1: Client reply re-check (with conservative contradiction detection)
**Status: Implemented and verified locally in AI schema/verifier (`api/analyze.js`), rule-based fallback (`public/engine.js`), and UI (`public/index.html`).**
- **How it works:** Users paste client follow-up answers into **Client’s reply (optional)** and click **Re-check with reply** (or load one-click **Try reply example** / **Try conflict example (both boxes)** buttons).
  - **Rules mode (`recheckWithReply`):** Splits multi-part answers (`splitReplyClauses`, e.g., separating `"60 photos instead of 40"` from `"move launch before 25 January"`), strips prompt-injection lines (`PROMPT_INJECTION_RE`), extracts concrete facts/responsibilities with verbatim reply quotes, promotes answered `Unclear`/`Missing` topics into `Confirmed` (`source: "reply"`, tracked in `promotedFromReply`), keeps unanswered items open, and checks conservative conflicts (`detectRuleContradictions`) on numbers/counts, dates, prices/budgets, and platform swaps.
  - **AI mode (`api/analyze.js`):** Wraps reply text separately inside `<client_reply>...</client_reply>` untrusted data tags, uses `verifyItemSourceQuote` so every `source: "reply"` quote must appear verbatim (whitespace-normalized) inside `reply` (never hallucinated or misattributed from original text), and requires contradictions to carry verified verbatim quotes on **both** sides (`originalQuote` in `original`, `replyQuote` in `reply`) while excluding conflicting items from `confirmed` until resolved.
  - **Non-silent resolution UI (`Contradictions to resolve` + `resolveContradiction`):** Conflicts render side-by-side with **Keep original** and **Use reply** buttons; picking one updates `confirmed`, preserves quotes needed by other resolved conflicts, drops the resolved question, and updates `Draft brief`, `Deliverables checklist`, and highlighted quotes in **Original request** and **Client’s reply**.
- **Live & local verification:** Proven across `25/25` automated checks in `tests/unit.js`, local Chromium desktop/mobile E2E checks (`http://localhost:3100/`), and live-AI checks on `https://briefready-orpin-mu.vercel.app/` (`2183fc1` on 4 synthetic checks; `1ba98a0` on 6 additional synthetic checks), with generalized rules fixes (`2ef9dd3`) and unit tests (`61a33ca`) verified locally (`25/25`) awaiting push.

### Improvement 2: Project-type-aware, prioritised questions (`Blocker` / `Important` / `Nice to have`)
**Status: Implemented and verified in both live AI mode (`2183fc1` on Vercel) and rule-based fallback (`public/engine.js`), plus UI override.**
- **Project types (`PROJECT_TYPES`):** `Website or portfolio` (`website_portfolio`), `E-commerce` (`ecommerce`), `Mobile app` (`mobile_app`), `Management system` (`management_system`), `Event or registration portal` (`event_portal`), and `Other` (`other`).
- **Type-specific scoping checklists:** Both AI (`SYSTEM_INSTRUCTION` + `RESPONSE_SCHEMA`) and rules mode (`detectProjectType` + `CORE_MISS` + `TYPE_MISS`) tailor `Missing` checks to the project type (e.g., payments/catalog/delivery for e-commerce; modules/roles/permissions/data import for management systems; target OS/store accounts/auth for mobile apps; registration flow/attendee ticketing/check-in for event portals; page list/assets/SEO for portfolios).
- **Risk-ranked priorities (`PRIORITY_LEVELS`):** Every `unclear`, `missing`, and `prioritizedQuestions` entry receives a `Blocker`, `Important`, or `Nice to have` label, sorted strictly by priority (`sortPrioritizedQuestions`), and rendered with WCAG AA verified priority badges in the UI and priority tags in Markdown export. Users can switch the detected `#ptype-select` dropdown manually at any time (`applyProjectType`) with an edit-loss confirmation guard.
- **Note on Round 1 Improvement (a):** **Click-to-highlight verified quotes** from Round 1/2 remains intact and now pulses quotes across both **Original request** and **Client’s reply** using Unicode-aware (`\p{L}\p{N}_`) whole-word matching.

### Improvement 3: Measured accuracy on real requests
**Status: Evaluation harness built and unit-tested (`tests/score-real.js`, `npm run score:real`); real anonymised labelled request corpus is still `[TODO]`.**
- **What is built:** [`tests/score-real.js`](tests/score-real.js) and [`tests/real-requests.json`](tests/real-requests.json) define a human-labelled ground-truth JSON schema (with privacy/consent anonymisation rules) and score three exact dimensions across `--mode=rules`, `--mode=ai`, or `--mode=both`:
  - **(a) Confirmed grounding:** verbatim quote count / total `confirmed`, plus expected concrete detail recall (`matchedConfirmed / expectedConfirmedTotal`).
  - **(b) Vague/hedged false confirmations:** whole-term detection counting how many labelled vague/hedged phrases wrongly entered `confirmed`.
  - **(c) Gap recall & over-flagging:** `Unclear` and `Missing` recall against human-labelled scoping gaps plus count of unlabeled extra gap items.
- **Strict anti-fabrication behavior:** `isTodoEntry()` skips `[TODO]` template items; `npm run score:real` currently reports `No labelled real requests found yet (1 [TODO] placeholder(s) in real-requests.json). Skipping evaluation — 0 fabricated metrics reported.`
- **Remaining `[TODO]`:** `[TODO: Collect and label 10–15 anonymised real vague client requests with consent in tests/real-requests.json, run baseline + post-tuning rules/AI evaluation with node tests/score-real.js, and record real before/after numbers here.]`

---

## What Changed Since Round 2

Every Round 3 change below is committed with real timestamps after `16 Dec 2026 23:59 IST`:

1. **Audit fixes — High priority (`Public engine + API + UI`):**
   - **Negation handling (`NEGATION_RE`):** Phrases like `"do not need a login"` no longer falsely confirm login features; explicit negative deadlines like `"no deadline yet"` keep `Deadline` in `Missing`.
   - **Preserving concrete facts in unpunctuated hedged sentences (`splitCompoundClauses`):** A single long line mixing a hedge (`"maybe"`) with concrete features/integrations no longer discards the concrete facts.
   - **Clean HTTP `413` JSON payload limit (`api/analyze.js`):** Requests exceeding `64 KB` receive HTTP `413` JSON cleanly instead of resetting the TCP socket.
   - **Raw `<script>` / HTML neutralization in Draft brief (`stripHtmlTags`):** Quoted HTML snippets remain intact as escaped text in quotes while stripped cleanly in `Draft brief` summary fields.
2. **Audit fixes — Medium & Low priority:**
   - **Fallback reason diagnostics (`reason` + `retryAfterSec`):** Keeps `{ error: "ai_unavailable" }` compatibility while exposing `not_configured`, `rate_limited`, `timeout`, `upstream_error`, and `verification_failed` banners in the UI; skips consuming per-IP rate limits when `GEMINI_API_KEY` is unset.
   - **Edit-loss protection (`beforeunload` + `confirmDiscardEdits()`):** Warns before unloading or overwriting edited lines/checkboxes on Clear, sample switches, type switches, or re-drafting.
   - **Browser Back-button (`pageshow`) bfcache reset & 3-step empty guide:** Clears stale loading states on history navigation and shows a guided empty panel + `"None found"` empty sections.
   - **Markdown export cleanup (`toMd()`):** Skips blank edited rows and formats `[Priority]` labels cleanly.
   - **Unicode whole-word highlighting & Spanish `"flexible"` timing fix:** Uses `\p{L}\p{N}_` boundaries, escapes `'` (`&#39;`), avoids matching Spanish `"tiempo flexible"` as an English timing token, and matches `"static HTML site"`.
   - **Local dev server hardening (`scripts/dev-server.js`):** Uses fixed base `"http://localhost"` in `new URL(...)` instead of trusting arbitrary `Host` headers.
3. **Reliability, UX & Concurrency Hardening:**
   - Added **No account or login required. Paste a request or click an example.** plus collapsible **Test it in 2 minutes** `<details>` guide (open by default on desktop `>900px`, closed by default on `<=900px` mobile).
   - Fixed multi-clause reply splitting, update-phrasing conflict detection (`instead of`, `actually`, `change to`, `move to`, `now`, `from Rs. X to Rs. Y`), Draft brief conflict markers, clean factual brief formatting (`Launch before 25 January`, `Client (photos)`), hosting-account auth exclusion (`Vercel account`, `Hosting: Vercel`), `"write and share"` asset phrasing, email-paraphrase deliverable guarding, first-person approval/crowd question suppression, `"To be confirmed"` <-> Missing synchronization, and added **Try conflict example (both boxes)** button.
   - Executed [`tests/tuning-6.json`](tests/tuning-6.json) (`6` cases) live on `1ba98a0`, fixed general numeric unit-noun updates (`instead of`, `from X to Y`, `change X to Y`), passive responsibilities (`will be provided by`, `supplied by`), common asset nouns (`drawings`, `documents`, `spreadsheets`, `SKU sheet`, `logo`, `brand guidelines`, `content`), curly apostrophes, `"minimalist"`, and ambiguous project-type fallback (`"other"`), plus configured `"maxDuration": 30` in `vercel.json` after verifying Hobby function duration limits (`60s` standard / `300s` Fluid Compute in Vercel docs).
   - Verified `6000`-char single lines (`< 500 ms`), emoji-only strings, Devanagari non-English strings, and `15`-request concurrent HTTP bursts (`10` succeed, `5` cleanly return HTTP `429` JSON `rate_limited` with `Retry-After`).

---

## Testing Details (Real Executed Outputs)

### 1. Automated Unit & HTTP Integration Suite (`node tests/unit.js`)
Executed cleanly in the current Round 3 codebase (**`25 passed, 0 failed`**):

```text
PASS: Rule engine matches shared output schema and verbatim quotes on samples
PASS: Draft brief includes all fixed fields (including Responsibilities) and marks unresolved fields 'To be confirmed'
PASS: Draft brief never leaks Unclear or Missing items into any field
PASS: Rule engine flags every vague term per sentence, avoids word-split/duplicate noise, and handles booking, WhatsApp, and relative dates
PASS: Deliverables checklist includes only items traceable to Confirmed items and excludes unconfirmed suggestions
PASS: Responsibilities and Content provided by extract stated facts with verified quotes in both modes
PASS: validateInput rejects missing, too short, and over-6000-char text
PASS: findVerifiedQuote verifies verbatim and whitespace-normalized quotes only
PASS: verifyAnalysis drops hallucinated quotes and fails if >50% fail
PASS: Improvement 2: detects project types, uses type-specific checklists, sorts Blocker/Important/Nice to have priorities in AI & rules, and supports manual override
PASS: Improvement 1 (rules engine): promotes answered items with verbatim reply quotes, keeps unanswered open, flags conservative contradictions, and ignores reply prompt injection
PASS: Improvement 1 (AI verifier & API): verifies reply quotes strictly against reply, drops hallucinated reply quotes, verifies contradictions on both sides, and wraps reply injection
PASS: extractGeminiJson ignores thought parts and handles markdown fences
PASS: Per-IP rate limiter allows 10 requests and blocks the 11th within 60s
PASS: Frontend HTML wires Draft brief section, Confirmed-only checklist, Suggested section, ARIA attributes, whole-word quote highlight, and Markdown export
PASS: Static assets and /health endpoints respond correctly
PASS: /health?probe=ai never calls Gemini unless HEALTH_PROBE_KEY is set and matches
PASS: POST /api/analyze enforces validation and falls back cleanly without API key
PASS: POST /api/analyze verifies mocked Gemini response, handles API failures, never logs text, and enforces rate limit
PASS: POST /api/analyze defaults to 25s total / 12s per-attempt timeout and uses second model when slow first attempt aborts
PASS: POST /api/analyze handles client reply re-check, <client_reply> untrusted tagging, and drops unverified reply quotes
PASS: Improvement 3 evaluation harness skips [TODO] placeholders and scores grounding, false confirmations, and gap recall
PASS: Step 3 regression (Portfolio + conflict reply): fixes contradictions, clean facts, Vercel-account deliverables, photo timing, and smart questions in AI & rules
PASS: Live-AI gap fixes: Rs.-dot from..to budgets, write-and-share copy responsibility, clause split, boutique projectType, and email-notification deliverable guard
PASS: Generalized rules fixes & Vercel 30s config: unit-noun conflicts, passive assets with curly apostrophes, ambiguous portal -> other, and maxDuration=30

Unit/integration summary: 25 passed, 0 failed (total 25).
```

### 2. Improvement 3 Real-Request Evaluation Runner (`node tests/score-real.js`)
Executed cleanly on the current Round 3 codebase:

```text
No labelled real requests found yet (1 [TODO] placeholder(s) in real-requests.json). Skipping evaluation — 0 fabricated metrics reported.
```

### 3. Local Browser End-to-End Verification (`http://localhost:3000/`)
Verified in headless Chromium against the local dev server in Round 3:
- **Step 2 UI check:** Confirmed project-type selector (`Mobile app`), `17` risk-ranked questions (`8` `Blocker`, `6` `Important`, `3` `Nice to have`), 3-step empty guide, edit-loss confirmation behavior, and `375x812` mobile viewport (`0` overflowing elements), with `0` console/network errors.
- **Step 3 fixes browser check (`http://localhost:3100/`):** Verified **Try conflict example (both boxes)** rendered `Contradictions to resolve` (`Count (photos)` + `Deadline`), highlighted both unresolved fields inside `Draft brief` (`Pages or scope` and `Deadline`), set `Content provided by` to `Client (photos)`, suppressed `Decision maker` / `Target users`, excluded `User login / admin access` from `Deliverables checklist`, asked when photos will be sent for `"next week"`, and merged style/Squarespace into one question. Resolving both contradictions via `Use reply` updated `Deadline` to `"Launch before 25 January"`, `Pages or scope` to `"About page; 60 photos"`, added `Image gallery (matching stated scope)`, triggered `"Brief copied"`, and passed `375x812` mobile viewport (`0` horizontal overflow across `72` elements, `#judge-guide` collapsed by default, `0` console/network errors).
- **Accessibility color contrast check:** Calculated WCAG luminance ratios across light and dark themes for all new priority and source pill badges (`5.23:1`–`7.50:1`, above `4.5:1` AA threshold).

### 4. Round 3 Live-AI vs Rules Check (4 SYNTHETIC Tuning Cases)
Executed on `https://briefready-orpin-mu.vercel.app/api/analyze` (`2183fc1`, spaced `14000 ms` apart). **Honesty note:** The code fixes in `972856a`, `434efc6`, and `9ad71c9` were **tuned on these 4 SYNTHETIC development checks** (`synth-01`–`synth-04`). These cases are **not** real requests and **not** the Improvement 3 evaluation:

| Case (SYNTHETIC dev check) | Live Mode | AI Time | Contradictions (AI vs Rules @ check -> Post-Fix Rules) | Promoted from Reply (AI vs Rules -> Post-Fix) | False Contradictions | Failed AI Quotes |
| --- | --- | --- | --- | --- | --- | --- |
| `synth-01`: Portfolio + conflict reply (`SAMPLES.s2`) | `ai` | `7062 ms` | `2` vs `2` -> `2` (photos + deadline) | `2` vs `2` -> `2` | `0` | `0` |
| `synth-02`: E-commerce update phrasing (`from Rs. 45,000 to Rs. 30,000`, `instead of`, `now`) | `ai` | `8543 ms` | `3` vs `2` *(rules missed budget)* -> `3` | `1` vs `2` -> `1` | `0` | `0` |
| `synth-03`: Restaurant app + non-conflicting reply (`SAMPLES.s1`) | `ai` | `7691 ms` | `0` vs `0` -> `0` | `6` vs `6` -> `6` | `0` | `0` |
| `synth-04`: First-person nutrition site + copy timing + non-conflicting reply | `ai` | `7708 ms` | `0` vs `0` -> `0` | `4` vs `3` *(rules missed `write and share`)* -> `4` | `0` | `0` |

- **Gaps found and fixed (`972856a`, `434efc6`, `9ad71c9`):**
  1. On `synth-02`, rules mode initially missed the `Budget` conflict because `Rs. 45,000` contained `.` which broke `[^.;!?]` in `extractReplyTargetView`. Allowing `.` inside `from ... to` raised rules mode to `3/3` contradictions matching AI mode.
  2. On `synth-04`, rules mode initially missed `"I will write and share the text copy"` and merged `"2 rounds of revisions and WhatsApp booking alerts"` into one clause; fixed `ASSET_DELIVERY_RE` and `splitReplyClauses`.
  3. On `synth-01` and `synth-02`, AI output omitted the main project type on `synth-01` / used `"boutique store"` on `synth-02` and paraphrased a contact form as `"email notifications"` (triggering `"Automated reminder / notification integration"`) while writing `"Hosting: Vercel"`; updated `DRAFT_BRIEF_FIELDS`, `CONFIRMED_DELIV`, and `SYSTEM_INSTRUCTION` without modifying `findVerifiedQuote` or verifier rejection thresholds.

### 5. Earlier Held-Out Check Reclassified as Tuning (`tests/tuning-6.json`, 6 SYNTHETIC Cases: Live AI vs Rules)
Executed live on deployed `https://briefready-orpin-mu.vercel.app/api/analyze` (`1ba98a0`, spaced `14s` apart). `5/6` answered in `ai` mode (`4695–7136 ms`, `0` failed quotes); `ho-04` hit a transient `fetch failed` network error (`10554 ms`) and fell back gracefully to `rules`. Because inspecting these 6 cases informed generalized rule fixes (`d4d8106`, `2ef9dd3`), these 6 cases are **now classified as SYNTHETIC tuning data** in [`tests/tuning-6.json`](tests/tuning-6.json) (**NOT** real requests and **NOT** Improvement 3):

| Case (`tuning-6.json`, SYNTHETIC) | Live Mode & Time | Conflicts: AI vs Rules (Before -> After General Fixes) | Promoted (AI / Rules) | Failed AI Quotes | Key Live-AI vs Rules Gaps Inspected |
| --- | --- | --- | --- | --- | --- |
| `ho-01`: Staff payroll/attendance portal (`management_system`, 3 conflicts) | `ai` (`6459 ms`) | `3` vs `2` -> `3` (`3/3` expected) | `2` / `1` | `0` | AI caught `35 vs 50 staff members`; rules initially missed `"staff members"` unit -> fixed generally (`d4d8106`); AI also emitted a redundant combined question |
| `ho-02`: College tech fest registration (`event_portal`, 2 conflicts + passive asset timing) | `ai` (`7136 ms`) | `2` vs `1` -> `2` (`2/2` expected) | `1` / `1` | `0` | AI caught `200 vs 450 participants` & passive `"Sponsor logo files will be provided by the student organizers"`; rules missed both -> fixed generally (`d4d8106`) |
| `ho-03`: Habit-tracking iOS app (`mobile_app`, 0 conflicts + reply negation) | `ai` (`5289 ms`) | `0` vs `0` -> `0` | `5` / `4` | `0` | Both handled `"developer account"` without false login and kept `"sleek"`/`"AI"` unclear (`ai`: `App Store publishing` missed `Platform or hosting`) |
| `ho-04`: Tax firm onboarding portal (`other`, single turn + negations) | `rules` fallback (`fetch failed` at `10554 ms`) | `—` vs `0` -> `0` | `—` / `0` | `0` | Live hit transient `fetch failed` fallback; rules initially guessed `management_system` from weak `"export"` alone -> fixed threshold to `"other"` (`d4d8106`) |
| `ho-05`: First-person architecture portfolio (`website_portfolio`, 0 conflicts) | `ai` (`4695 ms`) | `0` vs `0` -> `0` | `4` / `3` | `0` | AI caught `"minimalist"`, `"soon"`, `"Cloudflare Pages"`; rules missed curly `I’ll` + `"drawings"` & kept `"soon"` suppressed -> fixed generally (`d4d8106`) |
| `ho-06`: B2B wholesale snack store (`ecommerce`, same price + reply negation) | `ai` (`4786 ms`) | `0` vs `0` -> `0` | `4` / `3` | `0` | Both avoided false budget conflict; AI also promoted `"No subscription billing"`, while rules missed `"SKU sheet"` in `Content provided by` -> fixed (`d4d8106`) |

### 6. Separate Unseen Held-Out Check (`tests/held-out.json`, 4 NEW SYNTHETIC Cases — Strictly Untuned Rules Mode)
Written and executed via `node tests/run-heldout.js` strictly **after** all rule edits (`public/engine.js` frozen untouched; **SYNTHETIC held-out checks — NOT real requests and NOT Improvement 3**; zero Gemini calls spent):

| Case (`held-out.json`, SYNTHETIC unseen) | Rules Type / Expected | Conflicts (Actual / Expected) | Promoted | Failed Quotes | Honest Raw Untuned Observations |
| --- | --- | --- | --- | --- | --- |
| `ho2-01`: Diagnostic lab booking site (`collection centres`, `$1,400` -> `$1,150`, passive assets) | `website_portfolio` / `website_portfolio` | `2` / `2` | `1` | `0` | Caught `"collection centres"` (`6` vs `10`) and Budget (`$1,400` vs `$1,150`) + `"Launch by 12 May."`; missed `"Lab brochure copy and price PDFs will be supplied..."` leaving `Content: To be confirmed` |
| `ho2-02`: Hostel management system (`blocks from 8 to 14`, dates, prompt injection, passive guidelines) | `management_system` / `management_system` | `1` / `2` | `3` | `0` | Caught `3 March` vs `19 April`, ignored prompt injection, promoted passive `"Warden team (brand guidelines and spreadsheets)"`; missed `"Update hostel blocks from 8 to 14"` conflict |
| `ho2-03`: First-person artisan bakery store (curly apostrophes, reply confirmation, negation) | `other` / `ecommerce` | `0` / `0` | `3` | `0` | Handled `I’m`/`I’ll`, promoted `Rs. 48,000` + `5 June` + `2 rounds of revisions`, extracted `Content: Client (product photos...)`; negated `"No mobile app needed"` tied `ecommerce` with `mobile_app`, dropping type to `"other"` |
| `ho2-04`: Ambiguous scholarship review portal (single turn, relative timing, passive responsibility) | `other` / `other` | `0` / `0` | `0` | `0` | Correctly defaulted to `"other"` instead of `"management_system"` despite `"PDF summary export"`; confirmed passive docs responsibility (`C=1`, single turn), though `"before Monday"` stayed inside actor `"Our coordinator before Monday (...)"` |

### 7. Fresh-Clone Setup Verification (`README.md`)
Cloned `https://github.com/Nitish-Manikyam/briefready.git` into a temporary directory on Windows (`Node v24.23.0`) and followed only `README.md`:
- `Copy-Item .env.example .env`, `npm.cmd test`, `npm.cmd run heldout`, `npm.cmd run score:real`, and `node --env-file=.env scripts/dev-server.js` all passed (`/health` returned `200`, `/` returned `200`, `POST /api/analyze` returned clean `ai_unavailable` with `reason: "not_configured"`), and the temp folder was removed afterward.
- **Documentation fix applied:** Because Windows PowerShell with default `Restricted` execution policy blocks `npm.ps1` (`PSSecurityException`), `README.md` now notes `npm.cmd` or direct `node` commands alongside `npm`.

### 8. Baseline Round 2 Live Gemini Evaluation (`tests/run.js`, 10 SYNTHETIC dev cases)
Executed during Round 2 against deployed build `dc7bfbf` (with 12s timeout before Round 2's 18s upgrade). **All 10 requests in `tests/requests.json` are SYNTHETIC dev cases, not real client requests:**
- `7 / 10` ran in AI mode (`3210`–`5208 ms`, avg `4157 ms`); `3 / 10` (`req-05`, `req-06`, `req-09`) hit the earlier `12s` timeout and fell back gracefully to `public/engine.js`; **`0` failed quotes** across all 10 cases. *(No accuracy `%` is claimed from synthetic cases without ground-truth labels.)*

---

## Completed Features Summary

- **Project-type detection (`6` types) & manual override (`#ptype-select`)** with type-specific checklists in AI and fallback modes.
- **Priority-ranked questions (`Blocker`, `Important`, `Nice to have`)** sorted strictly by risk in UI and Markdown export.
- **Client reply re-check (`Client’s reply (optional)`)** promoting clarified gaps with verbatim reply quotes, retaining open gaps, neutralizing prompt injections inside `<client_reply>`, and highlighting promoted reply quotes.
- **Conservative dual-verified contradiction resolution (`Contradictions to resolve`)** with `Keep original` and `Use reply` buttons—never silently merging conflicting numbers, dates, prices, or platforms.
- **Confirmed-only `Draft brief` (`10` fixed editable fields) & Confirmed-only `Deliverables checklist`** marking all unresolved areas strictly as `To be confirmed`, with unconfirmed AI/rule ideas isolated in **Suggested, not confirmed by the client** (excluded from Markdown export).
- **Responsibilities & ownership extraction** (`Content provided by`, `Responsibilities`) backed by verified quotes.
- **Code-enforced verbatim quote verifier** rejecting hallucinated quotes or $>50\%$ unverified outputs (`no_quoted_items` protection preserved).
- **Automatic rule-based fallback (`public/engine.js`) with explicit reason banners** (`not_configured`, `rate_limited` + wait time, `timeout`, `upstream_error`, `verification_failed`).
- **One-click examples & no-login judge onboarding:** `No account or login required`, collapsible **Test it in 2 minutes**, **Restaurant app**, **Portfolio site**, **Try reply example**, **Try conflict example (both boxes)**, **Copy brief**, **Download .md**.
- **Security & reliability safeguards:** `15`–`6000` char validation, HTTP `413` JSON payload limit, per-IP rate limiting (`10`/min when AI configured), gated `/health?probe=ai&key=...` using `crypto.timingSafeEqual`, edit-loss warnings, bfcache loading reset, `<noscript>` guidance, zero server storage/logging.

---

## Architecture and Main Technical Decisions

```text
Browser (public/index.html + public/engine.js)
   │
   ├── POST /api/analyze ──▶ Serverless Handler (api/analyze.js)
   │                            ├── 1. JSON body (<=64KB / HTTP 413), validation (15–6000 chars) & IP limit (10/min when configured)
   │                            ├── 2. <client_request> / <client_reply> isolation + Gemini REST API (1 single call per analyze/re-check; 25s total / 12s per attempt; 27s client wait)
   │                            ├── 3. Server-side verbatim quote verifier (source-checked on original & reply; contradictions verified on both sides)
   │                            └── 4. Returns mode: "ai" OR { error: "ai_unavailable", reason, retryAfterSec }
   │
   └── Automatic Fallback ──▶ Local Rule Engine (public/engine.js, mode: "rules")
                                 ├── detectProjectType + applyProjectType + PRIORITY_LEVELS
                                 ├── recheckWithReply + resolveContradiction
                                 ├── buildDraftBrief(confirmed) -> 10 fixed fields ("To be confirmed")
                                 └── buildDeliverables(...) -> Confirmed checklist vs Suggested (non-exported)
```

- **Shared self-contained schema across serverless & browser:** `api/analyze.js` owns parity-tested `PROJECT_TYPE_IDS` and `PRIORITY_LEVELS` locally (tested in `tests/unit.js`) rather than requiring `public/engine.js` across Vercel’s `outputDirectory: "public"` boundary, avoiding serverless packaging `MODULE_NOT_FOUND` failures.
- **Deterministic fallback at zero external runtime cost:** Zero third-party npm packages on backend or frontend ensures instant cold starts and clean offline/fallback behavior.
- **Verbatim code verification as the trust boundary:** Prompting cannot guarantee zero hallucinated quotes; server code verification enforces verbatim presence (whitespace-normalized) before the UI accepts any AI quote, promotion, or contradiction.

---

## APIs, AI Models, Libraries, and Tools Used

- **APIs:** Google Gemini REST API (`generativelanguage.googleapis.com/v1beta/models/{model}:generateContent` + `/models` discovery fallback on `404`) via native Node `fetch`.
- **AI Models (configurable via env vars):** Primary `GEMINI_MODEL` defaulting to `gemini-2.5-flash`; fallback `GEMINI_FALLBACK_MODEL` defaulting to `gemini-2.5-flash-lite` (plus secondary fallback checks).
- **Libraries & Frameworks:** Zero runtime libraries; vanilla HTML5/CSS3/ES2022 JS and Node.js built-ins (`http`, `fs`, `path`, `crypto`, `assert`, `URL`), plus Google Fonts (`Newsreader`, `Public Sans`).
- **Tools & AI Assistants:** Git, Vercel hosting/serverless runtime, custom Node test & evaluation scripts (`tests/unit.js`, `tests/score-real.js`, `tests/run.js`), Antigravity (using Google Gemini) for code generation under team leader prompts/review, and Claude for earlier planning/prompt drafting.
- **Authorship disclosure:** Most of the code was generated with an AI coding assistant (Antigravity, using Google Gemini) from prompts written by the team leader, with help from Claude on planning and prompt writing. Team members directed the work, tested it, reviewed it and gathered feedback. No team member wrote code by hand in Round 2. `[TODO: Confirm/update authorship disclosure for Round 3 if any team member wrote code or edits by hand.]`

---

## User Testing Evidence

Source: [`survey-evidence.md`](survey-evidence.md) *(Round 2 anonymous 5-respondent convenience sample; counts reported rather than percentages).*

- **Part A (Problem validation):** **4 of 5 respondents had received an unclear project request** (missing features `4`, scope/pages `2`, deadline `2`, budget `2`, content `2`, definition of done `2` + `"expected final result"` `1`), causing extra follow-up questions (`3`), wrong assumptions (`2`), rework (`2`), and delays (`2`).
- **Part B (Product feedback):** Ratings `5, 5, 4, 3, 3` (avg **4.0**). Feedback themes directly drove Round 3 Improvements 2 & 3: tailoring questions to the project type (`2`), prioritising missing requirements (`1`), technical nuance (`1`), and over-flagging risk (`1`).
- `[TODO: Add Round 3 novice user testing observations (e.g., 3 peers trying the live journey unassisted) and real labelled client requests collected by the team, if available.]`

---

## Team Contributions

*(Preserved Round 2 table below; please fill in Round 3 member tasks honestly before submission.)*

| Team Member | Role | Round 2 Contribution | Round 3 Contribution |
| --- | --- | --- | --- |
| **Nitish A R (Leader)** | Product lead and evaluation | Set the project direction and scope; wrote and reviewed the prompts that directed the build; reviewed each report from the AI assistant; set up the GitHub repository and the Vercel deployment and its environment variables; prepared the final submission. | `[TODO: fill in Nitish's Round 3 actions honestly — e.g. seat confirmation, Round 3 prompts/reviews, deploy, submission]` |
| **Prajwal Varma** | Backend and verification | Tested the backend behaviour on the live site: ran a set of test requests including a prompt-injection attempt, checked that quotes shown matched the original text, and logged any failures; reviewed the technical description in the README. | `[TODO: fill in Prajwal Varma's Round 3 testing/verification work honestly]` |
| **Kada Rohtih** | Frontend and experience | Tested the interface: mobile layout, keyboard use, light and dark themes, editing, Copy brief and Download .md; reported usability problems and reviewed the layout. | `[TODO: fill in Kada Rohtih's Round 3 usability/user-observation work honestly]` |
| **Prajwal K D** | AI integration and evaluation | Collected survey responses and compiled the user-testing evidence; checked the live deployment from a separate device and browser. | `[TODO: fill in Prajwal K D's Round 3 real-request collection / device verification work honestly]` |

---

## Known Limitations

- **Real labelled evaluation set pending team input:** `tests/score-real.js` and `tests/real-requests.json` are implemented and verified with fixtures, but real anonymised labelled client requests remain `[TODO]`. No accuracy percentage is fabricated or claimed.
- **Round 3 timeout headroom & separate held-out boundaries:** Server-side timeout is `12000 ms` per model attempt inside a `25000 ms` total budget with a `27000 ms` client wait (`be2fb11`), backed by explicit `"maxDuration": 30` in `vercel.json` (`89cb980`). On the 6 tuning cases (`tests/tuning-6.json`), `ho-04` experienced one transient `fetch failed` fallback (`10554 ms`) while the other `5` succeeded in `4695–7136 ms`. On the 4 new untuned **SYNTHETIC held-out cases** (`tests/held-out.json`), rules mode stayed clean on quotes (`0` failed quotes) while exposing honest edge gaps (`"brochure copy and price PDFs"`, `"blocks from 8 to 14"`, negated `"No mobile app needed"` affecting type tie-breaking, and `"before Monday"` trailing inside actor text). *(Neither synthetic set represents real client requests.)*
- **Rule-engine English & regex heuristics:** Fallback mode handles English scoping cues deterministically; non-English requests safely produce general `Missing` questions without false confirmations, while deeper semantic understanding relies on AI mode.
- **Gemini free-tier quota & cold-start limiter:** Free-tier `RPM`/`RPD` limits can trigger automatic fallback during spikes, and the in-memory `10`/min IP limiter resets across serverless instances.
- **Conservative rule-based contradiction scope:** Rule-based contradiction detection flags explicit numeric, budget/price, date, and platform swaps conservatively to prevent false alerts; subtle semantic conflicts require AI mode or human review.

---

## Product Roadmap and Future Development Plan

1. **Immediate post-collection tuning pass:** Populate [`tests/real-requests.json`](tests/real-requests.json) with 10–15 real anonymised freelancer requests, measure baseline `rules` + `ai` grounding/false-confirm/gap scores with `npm run score:real`, and iterate on prompt/rules thresholds (reporting before-and-after metrics).
2. **Shareable client-reply links (stateless or optional ephemeral link):** Generate a lightweight link containing pre-filled questions so clients can submit answers directly back into the **Client’s reply** re-check flow.
3. **Version-to-version scope diff tracking:** Track changes between initial `Draft brief` and post-reply revisions cleanly in Markdown exports so agencies and clients see exactly what changed.
4. **Multi-language fallback & thread parser:** Expand local fallback dictionaries and email/chat thread normalization beyond English single-thread inputs.
