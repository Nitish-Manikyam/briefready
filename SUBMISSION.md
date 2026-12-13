# BriefReady — Round 2 Submission

- **Team:** P.E.K.K.A (Nitish A R — Leader, Prajwal Varma, Kada Rohtih, Prajwal K D)
- **Live URL:** https://briefready-orpin-mu.vercel.app/
- **Repository URL:** https://github.com/Nitish-Manikyam/briefready

---

## Completed Features

All features below have been tested across local automated tests and the live Vercel deployment (`https://briefready-orpin-mu.vercel.app/`):

- **Confirmed-only "Draft brief" block (`public/engine.js` & `public/index.html`):** Displays a clearly visible **Draft brief** section with 9 fixed editable fields (`Project type or deliverable`, `Pages or scope`, `Key features`, `Content provided by`, `Deadline`, `Definition of done`, `Budget`, `Revisions`, `Platform or hosting`). Built strictly from `Confirmed` items; any unresolved field reads exact **`To be confirmed`**, never filled from `Unclear`, `Missing`, or assumptions.
- **No-login web interface (`public/index.html`):** Paste any client message (`15`–`6000` characters) with a live character counter, empty/short/over-length validation, privacy notice, light/dark mode support, `<noscript>` guidance, and mobile layout verified down to `375px` width.
- **Built-in sample workflows:** One-click **Restaurant app** and **Portfolio site** buttons generate complete editable drafts.
- **Serverless AI analysis endpoint (`POST /api/analyze` in `api/analyze.js`):**
  - Validates input bounds (`15`–`6000` chars) and rejects invalid payloads (`HTTP 400`).
  - Wraps pasted requests inside `<client_request>...</client_request>` data delimiters with a system instruction to ignore prompt injections.
  - Enforces a `12s` upstream timeout, per-IP rate limiting (`10` requests/minute), and never logs request text.
  - Reads `GEMINI_API_KEY` from server environment variables only, with configurable `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`.
- **Server-side verbatim quote verification:** Every `quote` returned in `confirmed` and `unclear` is verified as a substring of the original request (whitespace normalization only, then recovering the exact original substring). Unverified items are dropped; if more than half fail (or zero quoted items remain), the AI result is rejected.
- **Automatic rule-based fallback (`public/engine.js`):** When `GEMINI_API_KEY` is missing, rate-limited (`429`), timed out, malformed, or rejected by the verifier, the client automatically runs the local rule engine (flagging every vague term found in each sentence plus domain/relative-date triggers) and displays the **`Rule-based draft (AI unavailable)`** badge (or **`AI draft`** when `/api/analyze` returns `mode: "ai"`).
- **Original request highlighting:** Quotes in `confirmed` (`mark.c`) and `unclear` (`mark.u`) are highlighted in the verbatim **Original request** panel using `indexOf`, and clicking a quote reference scrolls to and pulses its highlight.
- **Inline editing & Markdown export across all sections:** Users can edit **Draft brief** fields and every item in the six sections (*Confirmed requirements*, *Unclear wording*, *Decisions still missing*, *Original request*, *Deliverables checklist*, *Questions to ask the client*), delete lines (`×`), add lines (`+ Add a line`) with live summary count updates, toggle deliverable checkboxes, copy formatted Markdown (**Copy brief**), or download **`project-brief.md`** (**Download .md**).
- **Health endpoint (`GET /health` & `GET /api/health`):** Returns `{ ok: true, service: "briefready", aiConfigured: boolean, timestamp }` without exposing secrets.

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
                                 └── buildDraftBrief(confirmed) -> 9 fixed fields ("To be confirmed" if unresolved)
```

- **Shared output schema across AI and fallback:** Both `api/analyze.js` and `public/engine.js` return `{ confirmed, unclear, missing, deliverables, questions, mode }`, feeding one unified `render()` and `buildDraftBrief(confirmed)` pipeline.
- **Structural isolation of the Draft brief:** `buildDraftBrief(confirmed)` receives only the `confirmed` array, preventing `unclear`, `missing`, or guessed `deliverables` from leaking into brief fields.
- **Code-enforced verification gate:** `verifyAnalysis()` in `api/analyze.js` verifies verbatim substring presence in code before accepting any AI output.
- **Zero external runtime dependencies:** Built purely on Node.js (`>=20`) built-in APIs for clean local startup (`scripts/dev-server.js`) and single-project Vercel deployment (`vercel.json`).
- **Privacy-first stateless design:** No user accounts, no database, and no server logging of client messages; only browser `localStorage` (`br_req`) stores the current textarea text until **Clear** is clicked.

---

## APIs, AI Models, Libraries, and Tools Used

- **APIs:** Google Gemini REST API (`generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`) via native Node `fetch` with structured output (`responseMimeType: "application/json"`, `responseSchema`).
- **AI Models (configurable via env vars):**
  - Primary: `GEMINI_MODEL` defaulting to `gemini-2.5-flash` (with automatic `GET /v1beta/models` Flash discovery fallback on `404` if needed).
  - Secondary fallback: `GEMINI_FALLBACK_MODEL` defaulting to `gemini-2.5-flash-lite` (also checks `gemini-2.0-flash`).
  - *Honest verification note:* Live `/health?probe=ai` on Vercel confirmed `aiConfigured: true` and active Flash models (`gemini-3.8-flash`, `gemini-2.5-flash`, `gemini-3.5-flash`, `gemini-3.6-flash`, `gemini-3.7-flash`, `gemini-2.5-flash-lite`, etc.), and live `AI draft` mode ran successfully on `https://briefready-orpin-mu.vercel.app/` for both sample inputs and a custom request (`mode: "ai"` with server-verified quotes). Override `GEMINI_MODEL` in Vercel to select a specific Flash model from Google AI Studio.
- **Libraries & Frameworks:** None on runtime backend or frontend (vanilla HTML5/CSS3/JS + Node.js >= 20 built-ins `http`, `fs`, `path`, `assert`). Fonts loaded via Google Fonts (`Newsreader`, `Public Sans`).
- **Tools:** Git, Vercel static/serverless layout (`vercel.json`), custom evaluation script (`tests/run.js`), unit/HTTP test suite (`tests/unit.js`), and AI assistants (**Antigravity**, **Google Gemini**, and **Claude** — used for planning, the Round 1 plan document, and writing prompts).
  - `[TODO: Nitish / Team to specify which code/doc parts were authored by team members vs assisted by AI tools]`

---

## Changes from the Round 1 Plan

1. **Backend & testing stack moved from Python/FastAPI/pytest to Node.js serverless (`api/analyze.js`, `api/health.js`) + built-in Node tests (`tests/unit.js`, `tests/run.js`):** Consolidates frontend and backend into one zero-dependency JavaScript/Node codebase suited for static + serverless deployment on Vercel.
2. **Rule engine expanded into full client-side fallback (`public/engine.js`):** Rather than running rules only as a pre-scan before AI extraction, the deterministic rule engine implements the same JSON schema so users get a complete brief when offline, unconfigured, or rate-limited.
3. **Evaluation corpus status:** `tests/requests.json` currently contains **10 SYNTHETIC test cases written for development** (not real client requests and not survey data), rather than the 15–20 real freelancer requests planned for evaluation.

---

## Round 1 Three Improvements — Honest Status

1. **Click-to-highlight verified quotes:** **Implemented** in `public/index.html`. Verified quotes from `confirmed` and `unclear` are highlighted in **Original request** using `indexOf` (`mark.c` / `mark.u` with `data-quote`), and clicking a quote reference scrolls to and pulses its highlight. *(Tested locally in rule-based fallback mode; live AI quote highlighting awaits setting `GEMINI_API_KEY`.)*
2. **Risk-ranked client questions:** **Partially implemented.** In AI mode, the system prompt instructs Gemini to order `questions` from highest blocker/risk first (scope, budget, deadline, core platform/features). In rule-based fallback mode (`public/engine.js`), questions follow a fixed deterministic order (unclear-wording questions followed by the fixed missing-decisions checklist) without dynamic risk scoring.
3. **Evaluation set of real vague requests:** **Not yet completed with real data (harness ready).** The evaluation script (`tests/run.js`) and `tests/requests.json` currently contain **10 SYNTHETIC development test cases** (not real client requests and not survey data). Batch runs in `tests/run.js` so far ran locally in rule-based fallback mode (`0` failed quotes); live AI mode has been tested interactively on both built-in samples and a custom request, and no formal AI accuracy figures are claimed. `[TODO: add real survey requests when collected and run eval against the live Gemini API]`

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

- **Live AI non-determinism & prompt edge cases:** Gemini outputs can vary slightly across runs, may over-infer qualifiers (such as labeling `"budget Rs. 30,000"` as `"fixed"` unless constrained by prompt), or treat relative timing (`"next week"`) as confirmed; server-side quote verification prevents fabricated quotes, while prompt tightening (`api/analyze.js`) guides conservative output. Batch evaluation against `tests/requests.json` on the live AI endpoint has not yet been run (`[TODO]`).
- **Free-tier rate limits:** Google AI Studio free-tier `RPM`/`RPD` caps can trigger fallback under burst judge traffic.
- **Rule-engine heuristic limits:** In fallback mode (`public/engine.js`), extraction and `buildDraftBrief()` field mapping rely on English regex patterns and can still miss phrasing variations outside those rules.
- **In-memory per-instance rate limiter:** The `10` requests/minute IP rate limiter resets across serverless cold starts and is not shared across concurrent instances.
- **Quote matching strictness:** Quotes edited in the input or paraphrased by the model are intentionally dropped on the server and skipped by `indexOf` highlighting to prevent hallucinated matches.
