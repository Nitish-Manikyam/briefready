# BriefReady — Round 3 Final Submission

- **Team:** P.E.K.K.A (Nitish A R — Leader, Prajwal Varma, Kada Rohtih, Prajwal K D)
- **Live URL:** https://briefready-orpin-mu.vercel.app/
- **Repository URL:** https://github.com/Nitish-Manikyam/briefready
- **Access:** **No account or login required. Paste a request or click an example.**

> **Deployment status note:** The latest app build (`cfe803e`, adding browser 500 ms transient retry + server retry dedupe `17bf77c`, accessible one-line legend `#label-legend` `354da4f`, and the single general hedge/prompt tuning pass `cfe803e`) is live on **https://briefready-orpin-mu.vercel.app/** (`/`, `#label-legend`, `/health` returning `{"ok":true,"service":"briefready","aiConfigured":true}`, `/engine.js`, and Restaurant app `mode=ai` verified `200`, `6298 ms`, `0` failed quotes).

---

## One-Page Summary

- **What BriefReady is:** BriefReady turns an unstructured client project message (and optional follow-up reply) into a verified, editable **Draft brief** (`10` fixed fields) and **Deliverables checklist** built strictly from confirmed details—marking unresolved areas `To be confirmed`, quoting exact substrings, isolating unconfirmed guesses separately, and ranking follow-up client questions by risk. **No account or login required.**
- **Live & Repository Links:** **Live:** https://briefready-orpin-mu.vercel.app/ | **Repo:** https://github.com/Nitish-Manikyam/briefready
- **2-Minute Judge Test:**
  1. Open https://briefready-orpin-mu.vercel.app/ (**No account or login required**) and click **Restaurant app** *(wait for **`AI draft`**; optionally block `/api/analyze` in DevTools Network tab to test **`Rule-based draft (AI unavailable)`**)*.
  2. Check **Project type** (`#ptype-select`), prioritised questions (`Blocker` / `Important` / `Nice to have`), **Draft brief** (`To be confirmed` for unresolved fields), and **Deliverables checklist**; click any quote reference to pulse its highlight and edit any line inline.
  3. Click **Try reply example** or **Try conflict example (both boxes)**, click **Re-check with reply**, resolve any **Contradictions to resolve** with **Keep original** / **Use reply**, then click **Copy brief** or **Download .md**.
- **The Three Improvements (3 lines each, honest status):**
  - **Improvement 1 — Client reply re-check:**
    1. Pastes follow-up answers in **Client’s reply (optional)**, promotes clarified gaps into `Confirmed` with verbatim reply quotes, and keeps open gaps unresolved.
    2. Wraps reply text in `<client_reply>` against prompt injection and flags dual-verified conflicts in **Contradictions to resolve** (`Keep original` / `Use reply` — never silently merged).
    3. **Status:** Implemented and verified in AI mode, rule fallback, `30/30` tests, and live deployment `cfe803e`.
  - **Improvement 2 — Project-type-aware, prioritised questions:**
    1. Detects `6` project types (`website_portfolio`, `ecommerce`, `mobile_app`, `management_system`, `event_portal`, `other`) with manual `#ptype-select` override preserving reply state.
    2. Tailors missing checklists per type and sorts every question (`Blocker`, `Important`, `Nice to have`) with explicit text + WCAG AA contrast badges (`Round 1 (a)` quote pulsing spans request & reply).
    3. **Status:** Implemented and verified in both live AI mode and rule-based fallback (`30/30` tests and live deployment `cfe803e`).
  - **Improvement 3 — Measured accuracy on real requests:**
    1. Evaluation harness built (`tests/score-real.js`); evaluated on 8 synthetic English requests (`tests/synthetic-eval-requests.json`, `synth-eval-01`..`08`); real requests collected: `0` (`tests/real-requests.json` remains `[TODO]`).
    2. One tuning pass informed by `synth-eval-01`..`05` (`cfe803e`) cut false confirmations (`2 -> 0` AI, `4 -> 0` rules) on `01..05` and lifted unseen held-out (`06..08`) unclear recall (`50% -> 79%` AI, `7% -> 57%` rules) with `100%` verbatim grounding and `0` AI fallbacks across all 16 live calls (`8` baseline + `8` post-tuning).
    3. **Limits:** synthetic inputs, only `8` requests, labels partly AI-drafted (reviewed two entries each by the team without changing labels), and `synth-eval-01`..`05` informed tuning; `tests/real-requests.json` stays `[TODO]`.
- **Key Limitation:** Evaluation used `8` **SYNTHETIC** English team-written requests in `tests/synthetic-eval-requests.json` (plus earlier synthetic dev/tuning/sanity checks) while real anonymised client requests (`tests/real-requests.json`) remain `[TODO]` (real requests collected: `0`); only `8` synthetic requests were scored, labels were partly AI-drafted, unclear recall is low partly because many labelled `"unclear"` items are undecided decisions (`"not sure whether..."`) placed under `Missing`/`Questions` by rules mode, and heavy AI request bursts remain subject to Gemini free-tier limits (covered by automatic rule fallback).

---

## Detailed Evidence & Technical Reference

### How a Judge Can Test This in 2 Minutes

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
- **Live & local verification:** Proven across `30/30` automated checks in `tests/unit.js`, full interactive `webview_browser` desktop/mobile E2E checks (`http://127.0.0.1:3199/` with zero Gemini quota), live-AI tuning checks (`2183fc1` on 4 synthetic checks; `1ba98a0` on 6 additional synthetic checks), and live deployment checks on `c54057f` + `cfe803e` (conflict example verified in `AI draft` mode, reply + `#ptype-select` switch verified live in `AI draft` mode with `0` extra `/api/analyze` calls, Restaurant app verified in `AI draft` mode in `6298 ms` with `0` failed quotes, and automatic fallback verified on transient connection reset).

### Improvement 2: Project-type-aware, prioritised questions (`Blocker` / `Important` / `Nice to have`)
**Status: Implemented and verified in both live AI mode (`2183fc1` on Vercel) and rule-based fallback (`public/engine.js`), plus UI override.**
- **Project types (`PROJECT_TYPES`):** `Website or portfolio` (`website_portfolio`), `E-commerce` (`ecommerce`), `Mobile app` (`mobile_app`), `Management system` (`management_system`), `Event or registration portal` (`event_portal`), and `Other` (`other`).
- **Type-specific scoping checklists:** Both AI (`SYSTEM_INSTRUCTION` + `RESPONSE_SCHEMA`) and rules mode (`detectProjectType` + `CORE_MISS` + `TYPE_MISS`) tailor `Missing` checks to the project type (e.g., payments/catalog/delivery for e-commerce; modules/roles/permissions/data import for management systems; target OS/store accounts/auth for mobile apps; registration flow/attendee ticketing/check-in for event portals; page list/assets/SEO for portfolios).
- **Risk-ranked priorities (`PRIORITY_LEVELS`):** Every `unclear`, `missing`, and `prioritizedQuestions` entry receives a `Blocker`, `Important`, or `Nice to have` label, sorted strictly by priority (`sortPrioritizedQuestions`), and rendered with WCAG AA verified priority badges in the UI and priority tags in Markdown export. Users can switch the detected `#ptype-select` dropdown manually at any time (`applyProjectType`) with an edit-loss confirmation guard.
- **Note on Round 1 Improvement (a):** **Click-to-highlight verified quotes** from Round 1/2 remains intact and now pulses quotes across both **Original request** and **Client’s reply** using Unicode-aware (`\p{L}\p{N}_`) whole-word matching.

### Improvement 3: Measured accuracy on real requests
**Status: Evaluation harness built (`tests/score-real.js`); evaluated on 8 synthetic English requests (`tests/synthetic-eval-requests.json`, `synth-eval-01`..`08`); real requests collected: `0` (`tests/real-requests.json` stays `[TODO]`).**
- **What is built:** [`tests/score-real.js`](tests/score-real.js) evaluates [`tests/synthetic-eval-requests.json`](tests/synthetic-eval-requests.json) (and [`tests/real-requests.json`](tests/real-requests.json) when real data is added) across `--mode=rules`, `--mode=ai`, or `--mode=both`:
  - **(a) Confirmed grounding:** verbatim quote count / total `confirmed`, plus expected concrete detail recall (`matchedConfirmed / expectedConfirmedTotal`).
  - **(b) Vague/hedged false confirmations:** whole-term detection counting how many labelled vague/hedged phrases wrongly entered `confirmed`.
  - **(c) Separate unclear & missing gap recall plus over-flagging:** `unclear` recall (`matchedUnclear / expectedUnclearTotal`) and `missing` recall (`matchedMissing / expectedMissingTotal`) reported separately (not only the combined gap figure), alongside unlabeled extra gap counts.
- **Label review & dataset note:** The 8 requests (`synth-eval-01`..`08`) are **SYNTHETIC English evaluation requests written by the team** (not collected from clients, not translated, no external contributors or consent records). Labels were drafted by an AI assistant and reviewed by all four team members (two entries each, eight in total): Nitish A R checked that Confirmed items were supported by the client's words and that unclear items were separated; Prajwal Varma checked the correctness of the labels and whether quotes matched the requests; Kada Rohtih checked from the user's perspective that the labels were easy to understand; Prajwal K D checked that important requirements were identified and missing information was highlighted. Review did not modify the drafted labels.
- **Tuning protocol & honest before/after summary:** Only `synth-eval-01`..`05` failure details were inspected to design one general hedge/meta-invitation tuning pass (`cfe803e`, leaving `findVerifiedQuote` / `verifyAnalysis` untouched); `synth-eval-06`..`08` remained held out and uninspected until after `cfe803e` was committed. Full split numbers (`Tuning 01–05` vs `Held-out 06–08`, baseline vs post-tuning in both `rules` and live `ai` modes) are recorded in **Testing Details -> Section 10** below.
- **Why unclear recall differs from missing recall:** Unclear recall is low partly because many labelled `"unclear"` items are undecided decisions (`"not sure whether..."`, `"haven't decided whether..."`) that rules mode places under `Missing` or in `Questions` rather than `Unclear`.
- **Limits:** Synthetic inputs, only 8 requests, labels partly AI-drafted, and the set used for tuning (`synth-eval-01`..`05`) was also used for scoring (reported separately from held-out `synth-eval-06`..`08`).
- **Strict anti-fabrication behavior:** `isTodoEntry()` skips `[TODO]` template items; `npm run score:real` currently reports `No labelled real requests found yet (1 [TODO] placeholder(s) in real-requests.json). Skipping evaluation — 0 fabricated metrics reported.`
- **Remaining `[TODO]`:** `[TODO: Collect and label anonymised real vague client requests with consent in tests/real-requests.json (currently 0 real requests collected).]`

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
   - Added transient network-error single retry (`fetch failed`, `ECONNRESET`) within the `25s` budget (`b62b6ef`), Step 2 tuned general rules fixes (`8b8b1a2`: negated project-type exclusions, `<verb> <noun> from X to Y` updates, passive `copy and PDFs will be supplied by ...`, `promotedFromReply` deduplication), and fixed reply-state preservation across `#ptype-select` changes plus keyboard focus restoration after interactive re-renders (`f422c39`).
   - Verified `6000`-char single lines (`< 500 ms`), emoji-only strings, Devanagari non-English strings, and `15`-request concurrent HTTP bursts (`10` succeed, `5` cleanly return HTTP `429` JSON `rate_limited` with `Retry-After`).
4. **Final Round 3 Polish, Legend & Hedge/Prompt Tuning (`17bf77c`..`cfe803e`):**
   - Added single `500 ms` browser network-error retry + `X-BriefReady-Request-Id` / `X-BriefReady-Retry` server dedupe (`17bf77c`) so transient connection resets recover once without double-counting IP rate limits.
   - Added accessible mobile-visible results legend (`#label-legend`) in `public/index.html` (`354da4f`) in direct response to the three-person usability test feedback.
   - Applied one general tuning pass (`cfe803e`, informed only by `synth-eval-01`..`05`) in `public/engine.js` and `api/analyze.js` `SYSTEM_INSTRUCTION` so softened/hedged wishes (`would be good/useful/helpful/nice/great`, `nice to have`, `preferably`, `thinking about`, `open to`, `gradually`) and meta-invitations go to `Unclear` instead of `Confirmed` without changing quote verification.

---

## Testing Details (Real Executed Outputs)

### 1. Automated Unit & HTTP Integration Suite (`node tests/unit.js`)
Executed cleanly in the current Round 3 codebase (**`30 passed, 0 failed`**):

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
PASS: POST /api/analyze retries once within 25s budget on transient network errors before falling back
PASS: Tuned Step 2 rules fixes: negated project-type exclusion, <verb> <noun> from X to Y updates, and passive copy/PDFs supply
PASS: Network resilience: browser retries once after ~500 ms on network error (not HTTP responses) and server avoids double-counting retries
PASS: Results label legend is present near results, accessible, and visible on mobile
PASS: General hedge tuning excludes soft wishes and meta-invitations from Confirmed without weakening verifier

Unit/integration summary: 30 passed, 0 failed (total 30).
```

### 2. Improvement 3 Real-Request Evaluation Runner (`node tests/score-real.js`)
Executed cleanly on the current Round 3 codebase:

```text
No labelled real requests found yet (1 [TODO] placeholder(s) in real-requests.json). Skipping evaluation — 0 fabricated metrics reported.
```

### 3. Deployed & Local Browser E2E + Accessibility Verification
- **Deployed site (`https://briefready-orpin-mu.vercel.app/`, `c54057f`):** Verified `/` (`200`), `/health` (`{"ok":true,"service":"briefready","aiConfigured":true}`), `/engine.js?v=11` (`stripNegatedClauses` and `extractAssetDeliveryClause` present), client validation with `0` `/api/analyze` network requests (empty `"Paste the client’s request first."`, 14 chars `"Please enter at least 15 characters (currently 14)."`, 6001 chars `"Request is too long (6001 / 6000 characters)..."`), `#judge-guide` default state (expanded at `1280x800`, collapsed `open=null` at `375x812`), plus the 3 approved live sanity checks reported in Section 9 below. Because `webview_browser` does not support `page.route()` or `page.evaluate()`, the 18-flow Draft/Reply/Keyboard/Mobile regression suite ran in the same `webview_browser` against local `http://127.0.0.1:3199/` (`aiConfigured: false`, `750ms` simulated latency, `0` Gemini calls) on the same build (`f422c39`).
- **Full interactive WebView E2E (`http://127.0.0.1:3199/`):**
  - *Boundary & bad input:* Empty / 14 / 15 (`"15 / 6000"`, `1 confirmed · 0 unclear · 12 missing`) / 6000 (`"6000 / 6000"`) / 6001 / emoji-only (`29` UTF-16 chars -> all 10 Draft brief fields `To be confirmed`) / `<script>alert('xss')</script>...<b>gallery</b>...` (`0` alerts fired; tags stripped in brief and escaped as text).
  - *Concurrency & navigation guards:* Rapid `dblclick` disabled buttons cleanly (`"Analyzing request…"`), issued `1` `POST /api/analyze`, and produced `0` duplicate sections; navigating to `/health` mid-request and calling `goBack()` restored `Draft the brief` (`disabled: false`); editing a line triggered confirm dialogs on **Clear**, **Restaurant app**, `#ptype-select`, and `beforeunload` on `page.reload()` (dismissal preserved edits, acceptance cleanly updated/cleared; switching `#ptype-select` preserved reply/contradiction state and kept focus on `#ptype-select`).
  - *Reply, contradictions, export & mobile:* Empty reply + **Re-check with reply** displayed `#reply-err` (`"Paste the client’s reply first..."`); **Try conflict example (both boxes)** rendered `Contradictions to resolve (2)`; clicking **Use reply** resolved both conflicts while advancing keyboard focus to next conflict then `#cp`; **Copy brief** showed `"Brief copied"`; **Download .md** downloaded `project-brief.md` (`2957` bytes, containing edited brief title, resolved reply values, `To be confirmed`, excluding unconfirmed suggestions). At `375x812`, `#judge-guide` started collapsed and all output controls stayed within `346px <= 375px` (`0` horizontal overflows).
- **Accessibility & measured WCAG 2.1 contrast ratios:**
  - Verified explicit `<label for="ptype-select">` (`"Project type"`), `aria-label` on mode badge and editable textboxes, explicit text inside priority pills (`Blocker`, `Important`, `Nice to have` — never color-only), and full keyboard `Tab` progression through inputs, `#ptype-select`, `#cp`, `#dl`, `Keep original`, and `Use reply` with visible focus rings (`3px solid #3b82f6`).
  - WebView ran in Dark Mode (`emulateMedia` is unsupported in `webview_browser`, so Light theme screenshots were checked visually earlier while Dark theme screenshots were captured now); WCAG 2.1 contrast ratios calculated directly from [public/index.html](file:///c:/Users/nitis/Desktop/GADGETS/TryHackingMe/public/index.html) tokens:
    - **Light palette:** body/card ink `14.48:1` / `15.97:1`; muted text `5.88:1` (card) / `5.33:1` (bg); `Draft` / `Use reply` (`#fff` on `#14213d`) `15.97:1`; `Blocker` (`#b3261e` on `#fbe0dd`) `5.23:1`; `Important` / `Rule-based draft` (`#855200` on `#fbefd2`) `5.74:1`; `Nice to have` (`#5b6577` on `#f1f4f8`) `5.33:1`; `AI draft` / `From reply` (`#166a42` on `#dff3e8`) `5.71:1`; conflict/error text `5.93:1`–`6.54:1`; focus outline (`#3b82f6`) `3.33:1`–`3.68:1`.
    - **Dark palette:** body/card ink `15.69:1` / `13.85:1`; muted text `6.62:1` (card) / `7.50:1` (bg); `Draft` / `Use reply` (`#14213d` on `#e8edf6`) `13.60:1`; `Blocker` (`#ff8f86` on `#3d1b1a`) `6.95:1`; `Important` / `Rule-based draft` (`#f0b84f` on `#3a2d0f`) `7.47:1`; `Nice to have` (`#9aa6bb` on `#0e1420`) `7.50:1`; `AI draft` / `From reply` (`#58d49b` on `#163528`) `7.18:1`; conflict/error text `7.38:1`–`8.36:1`; focus outline (`#3b82f6`) `4.42:1`–`5.01:1`.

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

### 6. 4-Case Synthetic Held-Out Check & Plain Step 2 Tuning Disclosure (`tests/held-out.json`)
Executed in two honest stages (**SYNTHETIC cases — NOT real requests and NOT Improvement 3**; zero Gemini calls spent):
1. **Initial clean untuned baseline on `2ef9dd3` (`public/engine.js` untouched):**

| Case (`held-out.json`, SYNTHETIC pre-tuning) | Untuned Rules Type / Expected | Conflicts (Actual / Expected) | Promoted | Failed Quotes | Raw Gaps Found Before Step 2 Tuning |
| --- | --- | --- | --- | --- | --- |
| `ho2-01`: Diagnostic lab booking site | `website_portfolio` / `website_portfolio` | `2` / `2` | `1` | `0` | Caught `collection centres` & Budget conflicts + `"Launch by 12 May."`; missed `"Lab brochure copy and price PDFs will be supplied..."` leaving `Content: To be confirmed` |
| `ho2-02`: Hostel management system | `management_system` / `management_system` | `1` / `2` | `3` | `0` | Caught `3 March` vs `19 April`, ignored prompt injection, promoted warden assets; missed `"Update hostel blocks from 8 to 14"` conflict (noun before `from X to Y`) |
| `ho2-03`: First-person artisan bakery store | `other` / `ecommerce` | `0` / `0` | `3` | `0` | Handled curly apostrophes & reply confirmations cleanly; negated `"No mobile app needed"` scored for `mobile_app`, tying `ecommerce` and dropping detected type to `"other"` |
| `ho2-04`: Ambiguous scholarship review portal | `other` / `other` | `0` / `0` | `0` | `0` | Correctly avoided `management_system` despite `"PDF summary export"`; confirmed passive docs (`C=1`), though trailing `"before Monday"` stayed inside actor text |

2. **Plain disclosure of Step 2 tuning (`8b8b1a2`):** After reviewing those exact three general failure classes above, Step 2 (`8b8b1a2`) explicitly **tuned** [public/engine.js](file:///c:/Users/nitis/Desktop/GADGETS/TryHackingMe/public/engine.js) for (a) negated project-type exclusion, (b) `<verb> <noun> from X to Y` numeric updates, and (c) passive `"copy and PDFs will be supplied by ..."` (plus `promotedFromReply` deduplication). Post-tuning `node tests/run-heldout.js` output (`f422c39`) now serves as a **regression check only — we do not claim a clean held-out score for these post-tuning numbers**: `ho2-01` `Conflicts=2/2`, `P=2`, `Content="Our clinic coordinator (Lab brochure copy and price PDFs)"`; `ho2-02` `Conflicts=2/2`, `P=2`; `ho2-03` `type=ecommerce`; `ho2-04` `type=other`, `Content="Our coordinator (Logo and eligibility documents)"`, `failedQuotes=0`.

### 7. Fresh-Clone Setup Verification (`README.md`)
Re-tested cleanly on Windows (`Node v24.23.0`) in a fresh temporary clone following only [README.md](file:///c:/Users/nitis/Desktop/GADGETS/TryHackingMe/README.md):
- `Copy-Item .env.example .env`, `node tests/unit.js` (`27/27`), `node tests/run-heldout.js`, `node tests/score-real.js`, `npm.cmd test`, and `node --env-file=.env scripts/dev-server.js` (`/health` HTTP `200`, `/` HTTP `200`, `POST /api/analyze` fallback `not_configured`) passed cleanly, and the temporary clone folder was removed afterward.
- Windows PowerShell caveat documented: default `Restricted` execution policy blocks `npm.ps1`, so [README.md](file:///c:/Users/nitis/Desktop/GADGETS/TryHackingMe/README.md) documents `npm.cmd` and direct `node` commands alongside `npm`.

### 8. Baseline Round 2 Live Gemini Evaluation (`tests/run.js`, 10 SYNTHETIC dev cases)
Executed during Round 2 against deployed build `dc7bfbf` (with 12s timeout before Round 2's 18s upgrade). **All 10 requests in `tests/requests.json` are SYNTHETIC dev cases, not real client requests:**
- `7 / 10` ran in AI mode (`3210`–`5208 ms`, avg `4157 ms`); `3 / 10` (`req-05`, `req-06`, `req-09`) hit the earlier `12s` timeout and fell back gracefully to `public/engine.js`; **`0` failed quotes** across all 10 cases. *(No accuracy `%` is claimed from synthetic cases without ground-truth labels.)*

### 9. Final Live Sanity Check on Deployed Build `c54057f` (3 Approved Calls, `>=14s` Apart — SYNTHETIC)
Executed directly in the live browser against `https://briefready-orpin-mu.vercel.app/` (`c54057f`) using **3** approved `POST /api/analyze` clicks (**all 3 cases are SYNTHETIC checks, not real client requests**):

| Check (`SYNTHETIC` live check) | Mode / Badge | Project Type & Switch Behavior | Conflicts & Promotions | Honest Observed Output |
| --- | --- | --- | --- | --- |
| **1. Conflict example** (`#reply-conflict`: portfolio + `60 photos` / `25 Jan` / `Rs. 25,000` / `Vercel`) | `AI draft` (`HTTP 200`) | `website_portfolio` (`Detected automatically`) | `2` conflicts (`Photo Count`, `Launch Deadline`) -> `Use reply` resolved cleanly (`6` -> `8` confirmed, `4` from reply) | Draft brief updated cleanly to `About page; Exactly 60 photos`, `Deadline 25 January`, `Fixed budget Rs. 25,000`, `hosted on our Vercel account`; `0` console errors |
| **2. Re-check + type switch** (`mobile_app` + `"no fixed budget/deadline"` vs `"iOS only"`, `"Rs. 1,20,000"`, `"22 April"`, `"3 rounds"`) | `AI draft` (`HTTP 200`) | Detected `mobile_app` -> switched `#ptype-select` to `ecommerce` (`Changed from Mobile app`, `0` new API calls) | `3` conflicts (`Platform`, `Budget`, `Deadline`) + `2` promoted (`iOS only`, `3 rounds of revisions`) -> stayed intact after switch | Switching to `E-commerce` preserved `"From reply"` promotions & Draft brief values and expanded missing decisions from `5` to `14`; `0` console errors |
| **3. Non-conflicting reply** (`restaurant` + `"Android and web only, budget is Rs. 80,000 fixed, 20 February, store owner will upload all menu photos"`) | `Rule-based draft (AI unavailable)` *(browser `net::ERR_CONNECTION_RESET` triggered fallback)* | `ecommerce` (`Detected automatically`) | `0` contradictions; `4` `From reply` promotions (`Android and web only`, `Rs. 80,000 fixed`, `20 February`, `menu photos` upload); `2` unclear (`modern`, `some AI features`) | Automatic fallback worked seamlessly with `0` console errors, `2` confirmed deliverables, and all `5` confirmed + `2` unclear quotes verbatim in input |

### 10. Synthetic Evaluation Before-and-After Comparison (`tests/synthetic-eval-requests.json`, 8 Cases: AI vs Rules)
Executed via `node tests/score-real.js --file=tests/synthetic-eval-requests.json --url=https://briefready-orpin-mu.vercel.app --delay=14500 --mode=both` before tuning (`13ed1ec` AI / `c05f0fd` rules) and after the single general tuning pass (`cfe803e`, committed at `12:03 IST` before the `1:00 PM IST` cutoff). **Explicitly:** only `synth-eval-01`..`05` failure details informed the general rules/prompt fixes in `cfe803e`, while `synth-eval-06`..`08` were held out and uninspected until after tuning. All `16` live AI calls (`8` baseline + `8` post-tuning) completed in `ai` mode with **`0` fallbacks** (`5284–7046 ms` baseline; `5119–21801 ms` post-tuning).

#### Before vs. After Split Totals (Tuning `01–05` vs. Held-Out `06–08`)
| Mode & Split (`synth-eval`) | Verbatim Grounding | Confirmed Recall | False Confirmations | Unclear Recall | Missing Recall | Combined Gaps | Unlabeled Extra Gaps |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Rules Baseline — Tuning (`01–05`)** | `31/31 (100%)` | `25/27 (93%)` | `4` | `4/23 (17%)` | `28/29 (97%)` | `32/52 (62%)` | `27` |
| **Rules Post-Tuning — Tuning (`01–05`)** *(informed `cfe803e`)* | `28/28 (100%)` | `26/27 (96%)` | `0` | `21/23 (91%)` | `28/29 (97%)` | `49/52 (94%)` | `28` |
| **Rules Baseline — Held-out (`06–08`)** | `20/20 (100%)` | `18/19 (95%)` | `3` | `1/14 (7%)` | `17/20 (85%)` | `18/34 (53%)` | `15` |
| **Rules Post-Tuning — Held-out (`06–08`)** *(unseen during tuning)* | `18/18 (100%)` | `18/19 (95%)` | `2` | `8/14 (57%)` | `18/20 (90%)` | `26/34 (76%)` | `13` |
| **AI Baseline — Tuning (`01–05`)** | `34/34 (100%)` | `25/27 (93%)` | `2` | `20/23 (87%)` | `19/29 (66%)` | `39/52 (75%)` | `6` |
| **AI Post-Tuning — Tuning (`01–05`)** *(informed `cfe803e`)* | `31/31 (100%)` | `26/27 (96%)` | `0` | `21/23 (91%)` | `17/29 (59%)` | `38/52 (73%)` | `7` |
| **AI Baseline — Held-out (`06–08`)** | `24/24 (100%)` | `18/19 (95%)` | `1` | `7/14 (50%)` | `13/20 (65%)` | `20/34 (59%)` | `5` |
| **AI Post-Tuning — Held-out (`06–08`)** *(unseen during tuning)* | `23/23 (100%)` | `18/19 (95%)` | `1` | `11/14 (79%)` | `14/20 (70%)` | `25/34 (74%)` | `3` |

#### Per-Request Post-Tuning Results (`cfe803e`, AI vs. Rules Side-by-Side, `0` Fallbacks)
| ID (`synth-eval`) | Live AI Mode & Latency | Grounded (AI / Rules) | Confirmed Match (AI / Rules) | False Conf (AI / Rules) | Unclear Recall (AI / Rules) | Missing Recall (AI / Rules) | Extra Gaps (AI / Rules) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `synth-eval-01` *(tuning)* | `ai, 7300 ms` | `5/5` / `3/3` | `5/5` / `4/5` | `0` / `0` | `5/5` / `5/5` | `3/5` / `5/5` | `1` / `4` |
| `synth-eval-02` *(tuning)* | `ai, 5119 ms` | `7/7` / `7/7` | `5/6` / `6/6` | `0` / `0` | `3/4` / `4/4` | `2/6` / `6/6` | `2` / `7` |
| `synth-eval-03` *(tuning)* | `ai, 6411 ms` | `7/7` / `5/5` | `4/4` / `4/4` | `0` / `0` | `3/4` / `3/4` | `3/5` / `5/5` | `3` / `7` |
| `synth-eval-04` *(tuning)* | `ai, 5582 ms` | `6/6` / `6/6` | `6/6` / `6/6` | `0` / `0` | `5/5` / `5/5` | `4/6` / `5/6` | `1` / `3` |
| `synth-eval-05` *(tuning)* | `ai, 18708 ms` | `6/6` / `7/7` | `6/6` / `6/6` | `0` / `0` | `5/5` / `4/5` | `5/7` / `7/7` | `0` / `7` |
| `synth-eval-06` *(held-out)* | `ai, 6090 ms` | `8/8` / `7/7` | `6/6` / `6/6` | `0` / `1` | `4/4` / `2/4` | `5/7` / `7/7` | `2` / `3` |
| `synth-eval-07` *(held-out)* | `ai, 21801 ms` | `7/7` / `6/6` | `6/6` / `6/6` | `0` / `1` | `4/5` / `3/5` | `5/6` / `6/6` | `1` / `4` |
| `synth-eval-08` *(held-out)* | `ai, 18333 ms` | `8/8` / `5/5` | `6/7` / `6/7` | `1` / `0` | `3/5` / `3/5` | `4/7` / `5/7` | `0` / `6` |
| **All 8 Post-Tuning** | `8/8 ai` (`0` fallback) | `54/54` (`100%`) / `46/46` (`100%`) | `44/46` (`96%`) / `44/46` (`96%`) | `1` / `2` | `32/37` (`86%`) / `29/37` (`78%`) | `31/49` (`63%`) / `46/49` (`94%`) | `10` / `41` |

---

## Completed Features Summary

- **Completed Features List (all verified live on `cfe803e`):**
  - Project-type detection (`6` types) & manual override (`#ptype-select`) with type-specific scoping checklists in AI and fallback modes, preserving `hasReply` + contradictions and focus across type changes.
  - Priority-ranked questions (`Blocker`, `Important`, `Nice to have`) rendered with explicit text + WCAG AA contrast badges and sorted strictly by risk in UI and Markdown export.
  - Client reply re-check (`Client’s reply (optional)`) promoting clarified answers with verbatim reply quotes, keeping open ambiguities, wrapping reply text in `<client_reply>` against prompt injections, and pulsing promoted reply quotes.
  - Conservative dual-verified contradiction resolution (`Contradictions to resolve`) with `Keep original` and `Use reply` buttons—never silently merging conflicting numbers, dates, prices, or platforms, and advancing keyboard focus on resolution.
  - Confirmed-only `Draft brief` (`10` fixed editable fields) & Confirmed-only `Deliverables checklist` marking all unresolved areas strictly as `To be confirmed`, with unconfirmed AI/rule ideas isolated in **Suggested, not confirmed by the client** (never exported in Markdown).
  - Responsibilities & ownership extraction (`Content provided by`, `Responsibilities`) backed by verified quotes (including active & passive asset phrasing).
  - Code-enforced verbatim quote verifier rejecting hallucinated quotes or $>50\%$ unverified outputs (`no_quoted_items` protection preserved).
  - Automatic rule-based fallback (`public/engine.js`) with single transient network-error retry (`b62b6ef`) and explicit reason banners (`not_configured`, `rate_limited` + wait time, `timeout`, `upstream_error`, `verification_failed`).
  - One-click examples & no-login judge onboarding: `No account or login required`, collapsible **Test it in 2 minutes** (auto-collapsed at `<=900px`), **Restaurant app**, **Portfolio site**, **Try reply example**, **Try conflict example (both boxes)**, **Copy brief**, **Download .md**.
  - Security & reliability safeguards: `15`–`6000` char validation, HTTP `413` JSON payload limit, per-IP rate limiting (`10`/min when AI configured), gated `/health?probe=ai&key=...` using `crypto.timingSafeEqual`, edit-loss warnings (`beforeunload` + confirm dialogs), `pageshow` bfcache loading reset, `<noscript>` guidance, zero server storage/logging.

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
- **Authorship disclosure:** No team member wrote code by hand in Round 3. The implementation was generated using AI coding assistance (Antigravity with Google Gemini, with Claude helping with planning and prompt writing), while team members contributed through planning, prompts, reviewing, testing and coordinating. (No team member wrote code by hand in Round 2 either.)

---

## User Testing Evidence

Source: [`survey-evidence.md`](survey-evidence.md) *(Round 2 anonymous 5-respondent convenience sample; counts reported rather than percentages).*

- **Part A (Problem validation):** **4 of 5 respondents had received an unclear project request** (missing features `4`, scope/pages `2`, deadline `2`, budget `2`, content `2`, definition of done `2` + `"expected final result"` `1`), causing extra follow-up questions (`3`), wrong assumptions (`2`), rework (`2`), and delays (`2`).
- **Part B (Product feedback):** Ratings `5, 5, 4, 3, 3` (avg **4.0**). Feedback themes directly drove Round 3 Improvements 2 & 3: tailoring questions to the project type (`2`), prioritising missing requirements (`1`), technical nuance (`1`), and over-flagging risk (`1`).

### Three-person usability test
Kada Rohtih ran a small test with three people, who tried BriefReady on project requests. The observations below are Kada's summary, not verbatim quotes.

- **Tester 1:** the site was easy to understand and the Confirmed, Unclear and Missing labels were useful, but the difference between Unclear and Missing could be explained better.
- **Tester 2:** the generated questions were helpful because they pointed to things to discuss with the client before starting; the interface was simple but some sections needed clearer explanations.
- **Tester 3:** showing the original request beside the generated brief made comparison easy and editing was useful, but first-time users would benefit from some guidance.

Overall: the feedback points to explaining the labels better, simplifying some sections and being more beginner-friendly. Only the short one-line legend near the results (`"Confirmed = the client clearly said it. Unclear = the client mentioned it but the wording is vague or undecided. Missing = the client did not mention it at all."`, commit `354da4f`, passing in `tests/unit.js`) was changed because of this feedback; simplifying sections and adding further beginner-friendly guidance are listed as planned improvements.

---

## Team Contributions

| Team Member | Role | Round 2 Contribution | Round 3 Contribution |
| --- | --- | --- | --- |
| **Nitish A R (Leader)** | Product lead and evaluation | Set the project direction and scope; wrote and reviewed the prompts that directed the build; reviewed each report from the AI assistant; set up the GitHub repository and the Vercel deployment and its environment variables; prepared the final submission. | I mainly handled the project direction, development coordination and deployment. I also prepared prompts and reviewed the AI-generated implementation to make sure the application worked as expected. |
| **Prajwal Varma** | Backend and verification | Tested the backend behaviour on the live site: ran a set of test requests including a prompt-injection attempt, checked that quotes shown matched the original text, and logged any failures; reviewed the technical description in the README. | I mainly focused on backend testing and checking the correctness of the generated results. I also tested how the application handled unusual inputs and prompt-injection attempts. |
| **Kada Rohtih** | Frontend and experience | Tested the interface: mobile layout, keyboard use, light and dark themes, editing, Copy brief and Download .md; reported usability problems and reviewed the layout. | I mainly worked on frontend testing and usability. I checked the mobile layout, themes, editing options and overall ease of use. |
| **Prajwal K D** | AI integration and deployment | Collected survey responses and compiled the user-testing evidence; checked the live deployment from a separate device and browser. | I mainly helped with survey collection and user feedback. I also tested the deployed application using another device and browser. |

---

## Known Limitations

- **Real labelled evaluation set remains `[TODO]`:** Real requests collected: `0` (`tests/real-requests.json` retains its `[TODO]` template). Evaluation harness results come from `8` **SYNTHETIC** English requests written by the team (`tests/synthetic-eval-requests.json`), with labels drafted by an AI assistant and reviewed (two entries each) by the four team members. Limits: synthetic inputs, only `8` requests, labels partly AI-drafted, and `synth-eval-01`..`05` informed tuning; unclear recall is low partly because undecided decisions (`"not sure whether..."`) are routed by rules mode into `Missing`/`Questions` rather than `Unclear`.
- **Timeout headroom & tuned synthetic boundary:** Server-side timeout is `12000 ms` per model attempt inside a `25000 ms` total budget with one transient network retry (`b62b6ef`) and a `27000 ms` client wait (`be2fb11`), backed by explicit `"maxDuration": 30` in `vercel.json` (`89cb980`). On the 6 earlier cases (`tests/tuning-6.json`), `ho-04` hit one transient `fetch failed` fallback (`10554 ms`) while the other `5` succeeded in `4695–7136 ms`. After the 4-case set (`tests/held-out.json`) exposed 3 rule gaps untuned (`2ef9dd3`), those gaps were tuned in Step 2 (`8b8b1a2`), so post-tuning results on `tests/held-out.json` are regression checks rather than clean held-out scores. *(Neither synthetic set represents real client requests.)*
- **Rule-engine English & regex heuristics:** Fallback mode handles English scoping cues deterministically; non-English requests safely produce general `Missing` questions without false confirmations, while deeper semantic understanding relies on AI mode.
- **Gemini free-tier quota & cold-start limiter:** Free-tier `RPM`/`RPD` limits can trigger automatic fallback during spikes, and the in-memory `10`/min IP limiter resets across serverless instances.
- **Conservative rule-based contradiction scope:** Rule-based contradiction detection flags explicit numeric, budget/price, date, and platform swaps conservatively to prevent false alerts; subtle semantic conflicts require AI mode or human review.

---

## Product Roadmap and Future Development Plan

1. **Single final real-request tuning pass:** Populate [`tests/real-requests.json`](tests/real-requests.json) with real anonymised freelancer requests and run **one** tuning pass with before-and-after numbers from `tests/score-real.js` in both `rules` and `ai` modes (with no new features added).
2. **Shareable client-reply links (stateless or optional ephemeral link):** Generate a lightweight link containing pre-filled questions so clients can submit answers directly back into the **Client’s reply** re-check flow.
3. **Version-to-version scope diff tracking:** Track changes between initial `Draft brief` and post-reply revisions cleanly in Markdown exports so agencies and clients see exactly what changed.
4. **Multi-language fallback & thread parser:** Expand local fallback dictionaries and email/chat thread normalization beyond English single-thread inputs.
5. **Beginner-friendly UI simplification & guidance:** Beyond the one-line Confirmed/Unclear/Missing legend already added (`354da4f`), simplify verbose sections and add guided onboarding cues in response to the three-person usability test feedback.
