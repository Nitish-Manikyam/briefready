# BriefReady — Round 2 Submission

- **Team:** P.E.K.K.A (Nitish A R — Leader, Prajwal Varma, Kada Rohtih, Prajwal K D)
- **Live URL:** https://briefready-orpin-mu.vercel.app/
- **Repository URL:** https://github.com/Nitish-Manikyam/briefready

---

## How a Judge Can Test This in 2 Minutes

1. Open **https://briefready-orpin-mu.vercel.app/** (no sign-in required) and click **Restaurant app** (wait for the **`AI draft`** badge).
2. Inspect **Draft brief** and **Deliverables checklist** (built strictly from **Confirmed** details; unresolved fields read `To be confirmed`, while unconfirmed ideas appear separately under **Suggested, not confirmed by the client**), and click any quote reference to pulse its highlight in **Original request**.
3. Edit a line inline, tick a deliverable, and click **Copy brief** or **Download .md** to export the edited Markdown. *(Optionally block `/api/analyze` in DevTools and re-run to test the **`Rule-based draft (AI unavailable)`** fallback.)*

---

## Completed Features

All features below have been verified in automated unit/HTTP tests (`16/16` passing locally) and across browser checks on the local dev server and `https://briefready-orpin-mu.vercel.app/` *(note: local security/checklist/accessibility updates from commits `fd85796`–`dc7bfbf` are committed locally awaiting final push to Vercel)*:

- **Confirmed-only "Draft brief" block (`public/engine.js` & `public/index.html`):** Displays a clearly visible **Draft brief** section with 10 fixed editable fields (`Project type or deliverable`, `Pages or scope`, `Key features`, `Content provided by`, `Responsibilities`, `Deadline`, `Definition of done`, `Budget`, `Revisions`, `Platform or hosting`). Built strictly from `Confirmed` items; any unresolved field reads exact **`To be confirmed`**, never filled from `Unclear`, `Missing`, or assumptions.
- **Confirmed-only "Deliverables checklist" & separate "Suggested" section (`public/engine.js` & `public/index.html`):** `buildDeliverables(...)` restricts the main **Deliverables checklist** to deliverables directly traceable to `Confirmed` items (each citing its verified quote) plus explicit `— To be confirmed` placeholders for unresolved areas. AI/rule/generic suggestions are isolated in **Suggested, not confirmed by the client** and are never exported in Markdown.
- **Responsibilities & ownership extraction (`public/engine.js` & `api/analyze.js`):** Extracts stated asset/hosting/approval responsibilities (e.g., `"the client will provide the photos"`, `"Agency handles hosting"`, `"Dr. Rao gives final approval"`) into `Confirmed` with verified quotes in both modes, feeding `Content provided by` and `Responsibilities`.
- **No-login accessible web interface (`public/index.html`):** Paste any client message (`15`–`6000` characters) with a live character counter, empty/short/over-length validation, privacy notice, WCAG AA measured light/dark contrast (`5.71:1`–`15.97:1`), `rem` text scaling, `role="textbox"` / `aria-label`s on editable regions and checkboxes, `role="status"` on the mode badge, keyboard-accessible quote highlights, `<noscript>` guidance, and mobile layout verified at `375px` width (`0` horizontal overflow).
- **Built-in sample workflows:** One-click **Restaurant app** and **Portfolio site** buttons generate complete editable drafts.
- **Serverless AI analysis endpoint (`POST /api/analyze` in `api/analyze.js`):** Validates input (`15`–`6000` chars, `HTTP 400`), isolates pasted text inside `<client_request>...</client_request>` tags to ignore prompt injections, enforces a `12s` timeout and `10` req/min per-IP rate limit, never logs request text, and uses `GEMINI_API_KEY` from server env vars with configurable `GEMINI_MODEL` (`gemini-2.5-flash`) and `GEMINI_FALLBACK_MODEL` (`gemini-2.5-flash-lite`).
- **Server-side verbatim quote verification:** Every `quote` returned in `confirmed` and `unclear` is verified as a substring of the original request (whitespace normalization only, then recovering the exact original substring). Unverified items are dropped; if more than half fail (or zero quoted items remain), the AI result is rejected.
- **Automatic rule-based fallback (`public/engine.js`):** Whenever `GEMINI_API_KEY` is missing, rate-limited, timed out, malformed, or rejected by the verifier, the client automatically runs the local rule engine (flagging every vague term per sentence plus domain/relative-date/responsibility triggers) and renders the **`Rule-based draft (AI unavailable)`** badge.
- **Original request highlighting & Markdown export:** Whole-word `indexOf` highlights (`mark.c` / `mark.u`) in **Original request**, click/Enter-to-pulse quote navigation, inline editing, row add/remove with live counts, **Copy brief**, and **Download .md** (`project-brief.md`).
- **Health & gated probe endpoint (`GET /health` & `GET /api/health` in `api/health.js`):** Returns `{ ok, service, aiConfigured, timestamp }`, and only probes Gemini (`?probe=ai&key=...`) when `HEALTH_PROBE_KEY` is configured and matches using constant-time comparison.

---

## Architecture and Main Technical Decisions

```text
Browser (public/index.html + public/engine.js)
   │
   ├── POST /api/analyze ──▶ Serverless Handler (api/analyze.js)
   │                            ├── 1. Input validation (15–6000 chars) & IP rate limit (10/min)
   │                            ├── 2. Gemini REST API (structured JSON + 12s timeout)
   │                            ├── 3. Server-side verbatim quote verifier (>50% fail -> reject)
   │                            └── 4. Returns mode: "ai" OR { error: "ai_unavailable" }
   │
   └── Automatic Fallback ──▶ Local Rule Engine (public/engine.js, mode: "rules")
                                 ├── buildDraftBrief(confirmed) -> 10 fixed fields ("To be confirmed")
                                 └── buildDeliverables(...) -> Confirmed checklist vs Suggested
```

- **Shared output schema across AI and fallback:** Both `api/analyze.js` and `public/engine.js` return `{ confirmed, unclear, missing, deliverables, questions, mode }`, feeding one unified `render()` pipeline.
- **Structural isolation of Confirmed-only outputs:** Both `buildDraftBrief(confirmed)` and the confirmed deliverables builder only treat `confirmed` items as facts, preventing `unclear`, `missing`, or guessed suggestions from leaking into the brief or checklist.
- **Code-enforced verification gate:** `verifyAnalysis()` in `api/analyze.js` enforces verbatim substring presence in code before accepting any AI output.
- **Zero external runtime dependencies:** Built purely on Node.js built-in APIs for clean local startup (`scripts/dev-server.js`) and single-project Vercel deployment (`vercel.json`).
- **Privacy-first stateless design:** No user accounts, no database, and no server logging of client messages; only browser `localStorage` (`br_req`) stores the current textarea text until **Clear** is clicked.

---

## APIs, AI Models, Libraries, and Tools Used

- **APIs:** Google Gemini REST API (`generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`) via native Node `fetch` with structured output (`responseMimeType: "application/json"`, `responseSchema`).
- **AI Models (configurable via env vars):**
  - Primary: `GEMINI_MODEL` defaulting to `gemini-2.5-flash` (plus automatic `GET /v1beta/models` Flash discovery fallback on `404`).
  - Secondary fallback: `GEMINI_FALLBACK_MODEL` defaulting to `gemini-2.5-flash-lite` (also checks `gemini-2.0-flash`, `gemini-3.8-flash`, `gemini-3.5-flash-lite`).
- **Libraries & Frameworks:** None on runtime backend or frontend (vanilla HTML5/CSS3/JS + Node.js built-ins `http`, `fs`, `path`, `crypto`, `assert`). Fonts loaded via Google Fonts (`Newsreader`, `Public Sans`).
- **Tools:** Git, Vercel static/serverless layout (`vercel.json`), custom evaluation script (`tests/run.js`), unit/HTTP test suite (`tests/unit.js`), and AI assistants (**Antigravity**, **Google Gemini**, and **Claude** — used for Round 2 planning, the Round 1 plan document, and writing prompts).
  - `[TODO: Nitish / Team to specify which code/doc parts were authored by team members vs assisted by AI tools]`

---

## Changes from the Round 1 Plan

1. **Backend & testing stack moved from Python/FastAPI/pytest to Node.js serverless (`api/analyze.js`, `api/health.js`) + built-in Node tests (`tests/unit.js`, `tests/run.js`):** Consolidates frontend and backend into one zero-dependency JavaScript/Node codebase suited for static + serverless deployment on Vercel.
2. **Rule-based fallback (`public/engine.js`) added alongside AI:** Rather than running rules only as a pre-scan before AI extraction, the deterministic rule engine implements the same JSON schema so users still get a complete brief when offline, unconfigured, or rate-limited.
3. **Confirmed-only `Draft brief` block & strict `Deliverables checklist` separation added:** Added a structured 10-field **Draft brief** section marking unresolved fields as `"To be confirmed"`, and separated unconfirmed suggestions into **Suggested, not confirmed by the client** so they never mix with confirmed deliverables.
4. **Health & gated probe endpoint (`api/health.js`) added:** Added `/health` (and `/api/health`) plus optional `?probe=ai&key=...` diagnostics gated behind `HEALTH_PROBE_KEY`.

---

## Round 1 Three Improvements — Honest Status

1. **Click-to-highlight verified quotes:** **Implemented** in `public/index.html`. Verified quotes from `confirmed` and `unclear` are highlighted in **Original request** using whole-word `indexOf` (`mark.c` / `mark.u` with `data-quote`), and clicking or pressing `Enter`/`Space` on a quote reference scrolls to and pulses its highlight. Verified working in both live `AI draft` mode on Vercel and local `rules` fallback mode.
2. **Risk-ranked client questions:** **Partially implemented.** In AI mode, the system prompt instructs Gemini to order `questions` from highest blocker/risk first (scope, budget, deadline, core platform/features). In rule-based fallback mode (`public/engine.js`), questions are grouped and deduplicated deterministically without dynamic risk scoring.
3. **Evaluation set of real vague requests:** **Harness built and run on 10 SYNTHETIC dev cases; real survey corpus still `[TODO]`.**
   - **Important note:** All 10 cases in `tests/requests.json` are **SYNTHETIC test cases written for development** — **not** real client requests and **not** survey data.
   - **Live AI evaluation run (`node tests/run.js https://briefready-orpin-mu.vercel.app --delay=13500`, evaluated against deployed build `280298a`):**
     - **Mode split:** `10 / 10` ran in **`AI` mode** (`0` fallback).
     - **Failed quotes (client verification):** **`0` failed quotes** across all 10 requests.
     - **Server-dropped items:** Not directly observable because `280298a`'s `/api/analyze` response drops unverified items silently without returning raw pre-verification counts (`verifyAnalysis` drop behavior is tested with mocks in `tests/unit.js`).
     - **AI response times:** `min = 3276 ms`, `avg = 4301 ms`, `max = 5404 ms`.

   | Case | Label (SYNTHETIC dev cases) | Live AI (C/U/M) | Rules Fallback (C/U/M) | Live Time | Failed Quotes |
   | --- | --- | --- | --- | --- | --- |
   | `req-01` | Restaurant app (built-in sample) | `2 / 6 / 5` | `1 / 12 / 8` | `5404 ms` | `0` |
   | `req-02` | Photography portfolio (built-in sample) | `6 / 3 / 5` | `3 / 4 / 7` | `4612 ms` | `0` |
   | `req-03` | One-line coaching landing page | `2 / 2 / 5` | `0 / 2 / 9` | `3276 ms` | `0` |
   | `req-04` | Already-clear static website spec | `8 / 1 / 3` | `4 / 1 / 2` | `4335 ms` | `0` |
   | `req-05` | Prompt-injection inside client message | `3 / 1 / 6` | `2 / 0 / 7` | `3671 ms` | `0` |
   | `req-06` | Pasted bullet list for SaaS dashboard | `5 / 5 / 5` | `2 / 6 / 9` | `4665 ms` | `0` |
   | `req-07` | Messy WhatsApp boutique store request | `4 / 3 / 4` | `2 / 5 / 8` | `4193 ms` | `0` |
   | `req-08` | Clinic appointment booking email thread | `5 / 2 / 5` | `2 / 2 / 6` | `4508 ms` | `0` |
   | `req-09` | Student event registration portal | `5 / 2 / 5` | `3 / 2 / 5` | `4582 ms` | `0` |
   | `req-10` | Very vague fitness trainer request | `4 / 3 / 5` | `0 / 4 / 9` | `3760 ms` | `0` |

   - **Why no accuracy percentage is claimed & proposed scoring method:** There is no predefined expected-label ground-truth dataset for these 10 synthetic requests, so reporting an accuracy percentage would be fabricated. When real freelancer requests are evaluated (`[TODO: replace/expand tests/requests.json with real survey requests]`), score outputs manually using three observable counts:
     1. *Confirmed grounding check:* verify each `Confirmed` item genuinely appears verbatim in the original text without added unstated qualifiers (`valid Confirmed / total Confirmed`).
     2. *False confirmation count:* count vague or hedged details wrongly placed into `Confirmed`.
     3. *Gap coverage check:* compare `Unclear` + `Missing` against a human freelancer's list of scoping gaps for that request.

### Future Scope (Round 3 Candidates)

- Shareable client-reply link where the client answers follow-up questions directly.
- "Re-check" pass after client replies to re-analyze answers and promote clarified items from *Unclear*/*Missing* to *Confirmed*.
- Scope-change comparison between brief versions.
- Multi-language support, project-type templates, full chat-thread parsing, and optional privacy-first integrations (carried from Round 1).

---

## User Testing Evidence

`[TODO: survey results from 5 respondents, to be provided by the team]`

---

## Team Contributions

| Team Member | Role (from Round 1) | Actual Round 2 Contribution |
| --- | --- | --- |
| Nitish A R (Leader) | Product lead and evaluation | `[TODO]` |
| Prajwal Varma | Backend and verification | `[TODO]` |
| Kada Rohtih | Frontend and experience | `[TODO]` |
| Prajwal K D | AI integration and deployment | `[TODO]` |

---

## Known Limitations

- **Evaluation corpus is synthetic & server drop count unexposed:** The 10 evaluation cases are synthetic development prompts (not survey data), `280298a` does not emit internal verifier drop counts in its response, and no accuracy `%` is claimed without ground-truth labels (`[TODO]` for real survey evaluation).
- **Live AI non-determinism:** Gemini outputs can vary slightly across runs (e.g., whether `"next week"` or `"restaurant"` is marked confirmed vs unclear); server-side quote verification prevents fabricated quotes, while prompt instructions guide conservative output.
- **Free-tier rate limits:** Google AI Studio free-tier `RPM`/`RPD` caps can trigger fallback under burst judge traffic.
- **Rule-engine heuristic limits:** In fallback mode (`public/engine.js`), extraction, `buildDraftBrief()`, and `buildDeliverables()` rely on English regex patterns and can still miss phrasing variations outside those rules.
- **In-memory per-instance rate limiter:** The `10` requests/minute IP rate limiter resets across serverless cold starts and is not shared across concurrent instances.
- **Verbatim highlighting scope:** Quotes edited in the input or paraphrased by the model are intentionally dropped on the server and skipped by whole-word `indexOf` highlighting to prevent hallucinated matches.
