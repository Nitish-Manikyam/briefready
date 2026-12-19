# BriefReady

**From a vague client request to a brief you can trust.**

BriefReady turns a raw, ambiguous client message into an editable **Draft brief** and **Deliverables checklist** built strictly from confirmed details (marking unresolved fields as `To be confirmed`), alongside **Confirmed requirements**, **Unclear wording**, **Decisions still missing** tailored to the project type and prioritised by **Blocker / Important / Nice to have**, highlighted **Original request**, optional **Client’s reply** re-check with conflict detection, **Suggested (unconfirmed)** ideas, and **Questions to ask the client**.

**No account or login required. Paste a request or click an example.**

- **Live URL:** https://briefready-orpin-mu.vercel.app/ *(latest app build `cfe803e` is live and verified)*
- **Repository URL:** https://github.com/Nitish-Manikyam/briefready
- **Team:** P.E.K.K.A (Nitish A R, Prajwal Varma, Kada Rohtih, Prajwal K D)

---

## How a Judge Can Test This in 2 Minutes

1. Open **https://briefready-orpin-mu.vercel.app/** (**No account or login required. Paste a request or click an example.**) and click **Restaurant app** (wait for the **`AI draft`** badge).
2. Click any quote reference or prioritised question (`Blocker` / `Important` / `Nice to have`), inspect **Draft brief** and **Deliverables checklist** (`To be confirmed` for unresolved fields; unconfirmed suggestions isolated below), change the detected project type dropdown if desired, and edit any line inline.
3. Click **Try reply example** (or **Try conflict example (both boxes)**), click **Re-check with reply** (resolve any flagged **Contradictions to resolve** with **Keep original** / **Use reply**), then click **Copy brief** or **Download .md**. *(Optional: block `/api/analyze` in DevTools Network tab to inspect the automatic **`Rule-based draft (AI unavailable)`** fallback.)*

---

## How It Works (The Pipeline)

1. **Paste, Reply & Validate:** The user pastes a client message (and optionally a client’s follow-up reply under **Client’s reply (optional)**) or uses built-in examples in [`public/index.html`](public/index.html). Both client and server enforce a `15`–`6000` character range on requests (and `6000` max on replies), reject `> 64 KB` JSON payloads with HTTP `413` JSON, and rate-limit AI-configured requests to `10` per minute per IP.
2. **Untrusted-Input Framing:** [`api/analyze.js`](api/analyze.js) wraps the request inside `<client_request>...</client_request>` tags (and optional follow-up answers inside `<client_reply>...</client_reply>`) with a system instruction treating all client text strictly as data and ignoring embedded prompt injections.
3. **Server-Side AI Analysis (Project-Type-Aware & Reply-Aware):** When `GEMINI_API_KEY` is configured, `POST /api/analyze` sends **1 single Gemini REST API call** (`v1beta/models/{model}:generateContent`) covering `<client_request>` (and `<client_reply>` when **Re-check with reply** is clicked—no double call) under a `25s` total budget (`12s` per model attempt via `AbortSignal.any` + `AbortSignal.timeout`; frontend waits `27s`). It detects one of 6 project types (`website_portfolio`, `ecommerce`, `mobile_app`, `management_system`, `event_portal`, `other`), sorts gaps and questions by priority (`Blocker`, `Important`, `Nice to have`), promotes answered reply items, and flags factual conflicts.
4. **Code-Enforced Verbatim Quote Verification:** Every `quote` returned in `confirmed` and `unclear` must appear verbatim in its claimed source (`original` or `reply`, checked with whitespace normalization and mapped back to the exact original substring). Contradictions are only kept when **both** `originalQuote` and `replyQuote` pass verbatim verification in their respective texts. Unverified items are dropped; if more than half fail (or zero verified quoted items remain), the AI response is rejected.
5. **Automatic Rule-Based Fallback with Reason Diagnostics:** If `GEMINI_API_KEY` is unconfigured (`reason: "not_configured"`, without consuming IP rate-limit quota), rate limited (`429`, `reason: "rate_limited"`, `retryAfterSec`), timed out (`timeout`), upstream error (`upstream_error`), or rejected by the verifier (`verification_failed`), `/api/analyze` returns `{ "error": "ai_unavailable", "reason": "..." }`. The browser runs [`public/engine.js`](public/engine.js) (`analyse` or `recheckWithReply`, manual `#ptype-select` re-scoping via `applyProjectType`, conservative conflict resolution via `resolveContradiction`) and displays a clear **`Rule-based draft (AI unavailable)`** badge with a contextual explanation banner.
6. **Confirmed-Only Draft Brief, Checklist, Safety & Export:** `buildDraftBrief(confirmed)` populates 10 fixed editable fields (`Project type or deliverable`, `Pages or scope`, `Key features`, `Content provided by`, `Responsibilities`, `Deadline`, `Definition of done`, `Budget`, `Revisions`, `Platform or hosting`) strictly from `confirmed` items (HTML tags stripped cleanly via `stripHtmlTags`, unresolved fields set to exact **`To be confirmed`**). `buildDeliverables(...)` isolates unconfirmed AI/rule ideas into **Suggested, not confirmed by the client** (excluded from Markdown export). Whole-word Unicode `\p{L}\p{N}_` highlighting (`mark.c` / `mark.u`), edit-loss warnings (`beforeunload` + `confirmDiscardEdits()`), `pageshow` bfcache reset, and blank-row filtering on **Copy brief** / **Download .md** protect the workflow.

---

## Architecture

```text
├── public/
│   ├── index.html          # No-login accessible UI, Judge 2-min guide, Draft brief, Reply re-check & Export
│   ├── engine.js           # Deterministic rule engine, project types, priorities, reply re-check, brief/checklist builders
│   └── favicon.svg         # App icon
├── api/
│   ├── analyze.js          # Serverless POST /api/analyze (validate → 25s/12s Gemini → verbatim verify → JSON)
│   └── health.js           # Serverless GET /health & /api/health (?probe=ai gated behind HEALTH_PROBE_KEY)
├── scripts/
│   └── dev-server.js       # Zero-dependency local HTTP dev server mirroring Vercel static + serverless routing
├── tests/
│   ├── requests.json       # 10 SYNTHETIC dev test cases (NOT real client requests or survey data)
│   ├── tuning-6.json       # 6 SYNTHETIC tuning cases (converted from earlier held-out set after live AI & rules inspection)
│   ├── held-out.json       # 4 SYNTHETIC regression checks (tested untuned on 2ef9dd3, then used for Step 2 tuning; NOT clean held-out/real data)
│   ├── synthetic-eval-source.md       # 8 SYNTHETIC English evaluation request texts written by the team
│   ├── synthetic-eval-labels-draft.json # Drafted expected labels for the 8 SYNTHETIC evaluation requests (AI-drafted, team-reviewed)
│   ├── synthetic-eval-requests.json   # Merged 8 SYNTHETIC evaluation requests (synth-eval-01..08; tuning 01..05, held-out 06..08)
│   ├── real-requests.json  # [TODO] Real anonymised labelled evaluation corpus template + labelling instructions
│   ├── run.js              # Live/local batch runner (rules vs AI quote check & latency comparison)
│   ├── run-heldout.js      # Regression runner (`node tests/run-heldout.js` runs rules mode cleanly with 0 AI calls)
│   ├── score-real.js       # Improvement 3 evaluation harness (Confirmed grounding, vague false confirmations, gap recall)
│   └── unit.js             # Automated unit and HTTP integration test suite (30 tests)
├── vercel.json             # Vercel static public/ + api/ routing (/health → /api/health, maxDuration: 30s) & security headers
├── .env.example            # Environment variable placeholders (no secrets)
├── SUBMISSION.md           # Round 3 submission summary, improvements status, test outputs, and [TODO] checklist
├── survey-evidence.md      # Anonymous 5-respondent user testing & survey evidence
└── package.json            # Node scripts (requires Node.js >= 20; zero npm dependencies)
```

### Shared Output Schema

Both `/api/analyze` (`mode: "ai"`) and `public/engine.js` (`mode: "rules"`) target the same core output shape:

```json
{
  "projectType": "website_portfolio | ecommerce | mobile_app | management_system | event_portal | other",
  "hasReply": false,
  "confirmed": [{ "text": "", "quote": "", "source": "original | reply" }],
  "promotedFromReply": [{ "text": "", "quote": "", "source": "reply" }],
  "contradictions": [{ "id": "", "topic": "", "originalQuote": "", "replyQuote": "", "question": "" }],
  "unclear": [{ "quote": "", "why": "", "question": "", "source": "original | reply", "priority": "Blocker | Important | Nice to have" }],
  "missing": [{ "topic": "", "question": "", "priority": "Blocker | Important | Nice to have" }],
  "deliverables": [""],
  "prioritizedQuestions": [{ "question": "", "priority": "Blocker | Important | Nice to have" }],
  "questions": [""],
  "mode": "ai | rules"
}
```

---

## Clone, Run, Test, and Deploy from Scratch

### Requirements
- **Node.js `>= 20`** (built-in `fetch`, `AbortSignal.any`, `AbortSignal.timeout`, and standard Node modules only — **no `npm install` needed**, zero third-party packages).
- **Git**.
- *(Optional for AI mode)* A Google AI Studio API key (`GEMINI_API_KEY`). Without a key, BriefReady runs cleanly using the rule-based fallback.

### 1. Clone and configure locally

```bash
git clone https://github.com/Nitish-Manikyam/briefready.git
cd briefready
```

Copy `.env.example` to `.env` (optional if testing only the local rule engine):
- macOS / Linux / Git Bash:
  ```bash
  cp .env.example .env
  ```
- Windows PowerShell:
  ```powershell
  Copy-Item .env.example .env
  ```

If using AI mode locally, edit `.env` (and configure the same environment variables in Vercel for deployment — **never commit `.env`**):

```env
GEMINI_API_KEY=your_google_ai_studio_key
# Optional secret required to authorize /health?probe=ai&key=... diagnostics:
# HEALTH_PROBE_KEY=choose_a_random_secret
# Optional model overrides:
# GEMINI_MODEL=gemini-2.5-flash
# GEMINI_FALLBACK_MODEL=gemini-2.5-flash-lite
```

*(Note: `npm run dev` does not automatically load `.env`; use `node --env-file=.env scripts/dev-server.js` or set `$env:GEMINI_API_KEY="..."` before starting. Set `PORT=3100` / `$env:PORT=3100` if port `3000` is occupied.)*

### 2. Start the local server

```bash
node scripts/dev-server.js
```
*(Or `npm run dev` on macOS/Linux/Git Bash, and `npm.cmd run dev` on Windows PowerShell if PowerShell blocks `npm.ps1` under `Restricted` execution policy. Verified cleanly in a fresh GitHub clone on Windows Node `v24.23.0`.)*

Open `http://localhost:3000`. Verify health at `http://localhost:3000/health` (`{ "ok": true, "service": "briefready", "aiConfigured": false|true, ... }`).

### 3. Run automated tests and evaluation harnesses

```bash
node tests/unit.js
node tests/run-heldout.js
node tests/score-real.js
```
*(Equivalent `npm` scripts: `npm test`, `npm run heldout`, `npm run score:real` — use `npm.cmd` in Windows PowerShell if `npm.ps1` execution is disabled.)*

- `npm test` (`node tests/unit.js`) runs **30 automated unit and HTTP integration checks** (rule engine, Confirmed-only brief/checklist, responsibilities, project types + priorities, client reply re-check + contradictions, single-call reply check, `12s / 25s / 27s` timeout margins & fallback, `vercel.json` `maxDuration: 30`, single transient network-error retry within `25s`, generalized unit-noun conflict matching & `<verb> <noun> from X to Y` updates, negated project-type exclusions, passive responsibilities/curly apostrophes/copy+PDFs supply, ambiguous type fallback, reply preservation across type switches, Step 3 portfolio + conflict regression, validation + HTTP `413` + rate limits + fallback reason codes, gated `/health?probe=ai`, mocked Gemini responses & dual-model fallback, emoji/Devanagari/long-line/burst resilience, Improvement 3 harness tests, browser/server retry dedupe, results legend visibility/accessibility, and general hedge/meta-invitation exclusions).
- `npm run heldout` (`node tests/run-heldout.js`) runs rules mode on the 4 SYNTHETIC regression checks (`tests/held-out.json`). These 4 cases were tested untuned on `2ef9dd3` first and then tuned against in Step 2 (`8b8b1a2`), so post-tuning runs verify regression fixes rather than clean held-out accuracy. Earlier `ho-01`–`ho-06` cases live in `tests/tuning-6.json`.
- `npm run score:real` (`node tests/score-real.js`) runs the Improvement 3 evaluation harness against `tests/real-requests.json` (skips `[TODO]` template items and refuses to report fabricated metrics until real labelled requests are supplied). Use `--file=tests/synthetic-eval-requests.json` (optionally `--ids=...`) to score the 8 SYNTHETIC English team-written evaluation requests (`synth-eval-01`..`synth-eval-08`).
- **Improvement 3 evaluation status:** Evaluation harness built; evaluated on 8 synthetic English requests; real requests collected: `0` ([`tests/real-requests.json`](tests/real-requests.json) remains `[TODO]`). **Limits:** synthetic inputs, only 8 requests, labels partly AI-drafted, and the tuning group (`synth-eval-01`..`05`) informed the single tuning pass (`cfe803e`), while held-out `synth-eval-06`..`08` stayed unseen until after tuning. Unclear recall and missing recall are reported separately (not only the combined gap figure); unclear recall is low in baseline rules mode partly because many labelled "unclear" items are undecided decisions (`"not sure whether..."`, `"haven't decided..."`) that rules mode previously placed under `Missing` or in `Questions` (improved cleanly after clause-level hedge tuning in `cfe803e`):

  | Mode & Split (`synth-eval`) | Verbatim Quotes (Before -> After) | Confirmed Recall (Before -> After) | False Confirmations (Before -> After) | Unclear Recall (Before -> After) | Missing Recall (Before -> After) | Extra Unlabeled Gaps (Before -> After) |
  |---|---|---|---|---|---|---|
  | **Rules — Tuning (`01–05`)** *(informed `cfe803e`)* | `31/31 (100%)` -> `28/28 (100%)` | `25/27 (93%)` -> `26/27 (96%)` | `4` -> `0` | `4/23 (17%)` -> `21/23 (91%)` | `28/29 (97%)` -> `28/29 (97%)` | `27` -> `28` |
  | **Rules — Held-out (`06–08`)** *(unseen during tuning)* | `20/20 (100%)` -> `18/18 (100%)` | `18/19 (95%)` -> `18/19 (95%)` | `3` -> `2` | `1/14 (7%)` -> `8/14 (57%)` | `17/20 (85%)` -> `18/20 (90%)` | `15` -> `13` |
  | **AI — Tuning (`01–05`)** *(informed `cfe803e`)* | `34/34 (100%)` -> `31/31 (100%)` | `25/27 (93%)` -> `26/27 (96%)` | `2` -> `0` | `20/23 (87%)` -> `21/23 (91%)` | `19/29 (66%)` -> `17/29 (59%)` | `6` -> `7` |
  | **AI — Held-out (`06–08`)** *(unseen during tuning)* | `24/24 (100%)` -> `23/23 (100%)` | `18/19 (95%)` -> `18/19 (95%)` | `1` -> `1` | `7/14 (50%)` -> `11/14 (79%)` | `13/20 (65%)` -> `14/20 (70%)` | `5` -> `3` |

  *(Both live AI batches ran `8/8` in `ai` mode with `0` fallbacks: `5284–7046 ms` baseline on `13ed1ec`; `5119–21801 ms` post-tuning on `cfe803e`.)*
- **Label review note:** All four team members reviewed two label entries each (`8` entries in total) from [`tests/synthetic-eval-requests.json`](tests/synthetic-eval-requests.json). The labels were drafted by an AI assistant and reviewed by the team: Nitish A R checked that Confirmed items were supported by the client's words and that unclear items were separated; Prajwal Varma checked the correctness of the labels and whether quotes matched the requests; Kada Rohtih checked from the user's perspective that the labels were easy to understand; Prajwal K D checked that important requirements were identified and missing information was highlighted. Review did not alter the drafted labels.
- `npm run eval -- http://localhost:3000 --delay=13500` (`node tests/run.js`) runs the batch rules-vs-AI comparison against the **10 SYNTHETIC dev cases** in `tests/requests.json` (wait `>= 13500 ms` between requests for Gemini free-tier RPM limits).

### How to Fill Real Requests by Hand (Improvement 3)

Once you have collected anonymised real client requests (with consent, stripping all personal names, phone numbers, emails, and business/domain names), open [`tests/real-requests.json`](tests/real-requests.json), replace the `"real-01"` `[TODO]` template inside `"requests"` with one JSON object per real request (removing `"isTodo": true`), and copy `"status": "ready"`:

1. **`text`** — Paste the anonymised request message verbatim (`15`–`6000` chars).
2. **`expected.confirmedDetails`** *(what it clearly states)* — List each concrete fact stated in `text` (either plain phrase strings like `"4-page site"`, or `{ "label": "...", "keywords": ["..."], "quote": "..." }`).
3. **`expected.unclearGaps`** & **`expected.vagueOrHedged`** *(what is unclear)* — List ambiguous/subjective/hedged phrases (e.g. `"modern design"`, `"ASAP"`, `"maybe"`). Any phrase in `vagueOrHedged` found inside `confirmed` counts as a false confirmation.
4. **`expected.missingGaps`** *(what is missing)* — List omitted scoping decisions (either topic strings like `"Budget"`, `"Deadline"`, `"Revisions"`, `"Definition of done"`, or `{ "topic": "Budget", "keywords": ["budget", "cost", "price"] }`).

Example skeleton for one filled entry (replace strings with your real data — do **not** mix synthetic tests here):

```json
{
  "id": "real-01",
  "label": "Short description",
  "source": "anonymised peer/freelancer request, with consent",
  "projectType": "website_portfolio",
  "text": "Anonymised request text here...",
  "expected": {
    "confirmedDetails": ["3 pages", "contact form"],
    "vagueOrHedged": ["modern", "soon"],
    "unclearGaps": ["modern", "soon"],
    "missingGaps": [
      { "topic": "Budget", "keywords": ["budget", "price"] },
      { "topic": "Revisions", "keywords": ["revision", "rounds"] }
    ]
  }
}
```

Then run:
```bash
node tests/score-real.js --mode=rules
node tests/score-real.js --url=https://briefready-orpin-mu.vercel.app --delay=14000 --mode=both
```

### 4. Deploy to Vercel

1. Push the repository to a public GitHub repo (`main` branch).
2. Import the repository in **Vercel → Add New Project**:
   - Framework Preset: `Other` (matches `vercel.json`)
   - Root Directory: `.`
   - Build Command: *(leave empty / `null` per `vercel.json`)*
   - Output Directory: `public` (configured in `vercel.json`, which also sets explicit `"maxDuration": 30` for `api/*.js`)
3. In **Vercel → Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY`: your Google AI Studio API key
   - `HEALTH_PROBE_KEY` *(recommended)*: random secret to authorize `/health?probe=ai&key=...` diagnostics
   - `GEMINI_MODEL` *(optional)*: e.g. `gemini-2.5-flash`
4. Deploy and follow **How to Confirm AI Mode Works** below.

---

## How to Confirm AI Mode Works

1. Ensure `GEMINI_API_KEY` is set in Vercel Environment Variables (and redeploy if just added) or in your local environment.
2. Open `/health` (e.g., `https://briefready-orpin-mu.vercel.app/health`) and verify `"aiConfigured": true` in the JSON response. *(If `HEALTH_PROBE_KEY` is set, `/health?probe=ai&key=<HEALTH_PROBE_KEY>` tests active Gemini connectivity; without a matching `key`, `/health?probe=ai` returns only normal health JSON without calling Gemini.)*
3. Open the site, click **Restaurant app** (or paste a custom request), and click **Draft the brief**.
4. Verify the status badge above the brief displays **`AI draft`** (and test reply mode with **Try reply example** → **Re-check with reply**).

---

## Environment Variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For AI mode | _(none)_ | Google AI Studio API key (server-side only; never exposed to browser or committed) |
| `HEALTH_PROBE_KEY` | Recommended in prod | _(none)_ | Secret required via `?key=...` or `x-health-probe-key` header for `/health?probe=ai` Gemini diagnostics |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Primary Gemini model ID (auto-discovers Flash models via `v1beta/models` on `404` if needed) |
| `GEMINI_FALLBACK_MODEL` | No | `gemini-2.5-flash-lite` | Secondary Flash-Lite model ID tried if primary fails |

---

## Tools and Libraries Used

- **Runtime & Backend:** Node.js (`>=20` locally, Vercel Node LTS serverless runtime), using built-in modules only (`http`, `fs`, `path`, `crypto`, `assert`, `URL`) and native `fetch` — zero external npm dependencies.
- **Frontend:** Vanilla HTML5, CSS3 (`rem`-scaled typography, WCAG AA verified light/dark palettes across all priority/source pills), ES2022 JavaScript (`public/index.html`, `public/engine.js`), and Google Fonts (`Newsreader`, `Public Sans`).
- **AI API:** Google Gemini REST API (`generativelanguage.googleapis.com/v1beta`).
- **Hosting / Deployment:** Vercel static hosting (`public/`) + Node.js serverless functions (`api/`).
- **Version Control & Testing:** Git, automated unit/HTTP suite (`tests/unit.js`), real-request scoring harness (`tests/score-real.js`), and synthetic batch runner (`tests/run.js`).

---

## Privacy Notes

- **No accounts and no database:** BriefReady requires no login and stores zero submitted requests or replies on any server or database.
- **No request logging:** `api/analyze.js` never logs request text, reply text, request bodies, or API keys.
- **Third-party AI processing:** When AI mode is enabled, pasted request text and optional client reply text are sent server-side from `/api/analyze` to the Google Gemini API solely to generate the analysis (disclosed on the page).
- **Browser `localStorage` draft convenience:** The browser stores only your current inputs in `localStorage` (`br_req` and `br_reply`) across refreshes until you click **Clear**.

---

## User Testing and Survey Summary

See [survey-evidence.md](survey-evidence.md) for the full anonymous 6-question Round 2 survey notes (small convenience sample; counts reported rather than percentages, no claim of statistical significance).

- **Respondents (5 total):** a freelance designer, a college project student, a web development team member, a freelance developer and a college hackathon participant. Raw responses collected in a form export and held by Nitish A R.
- **Part A (is the problem real?):** **4 of 5 respondents had received an unclear project request** (the fifth said their college and hackathon instructions are usually clear). Missing details among those 4: required features (`4`), pages or overall scope (`2`), deadline (`2`), budget (`2`), content or materials (`2`), and what counts as done (`2`; one more wrote `"expected final result"`). Resulting consequences: had to ask several follow-up questions (`3`), made assumptions and misunderstood expectations (`2`), some work had to be redone (`2`), and project took longer than expected (`2`).
- **Part B (trying BriefReady):** **Ratings (out of 5):** `5, 5, 4, 3, 3` (average **4.0**, none rated it below 3). Feedback highlighted two clear Round 3 improvements — making the priority order of client questions more visible, tailoring questions to the project type, and reviewing over-flagging risk — both of which were implemented in Round 3.

### Round 3 Three-person usability test
Kada Rohtih ran a small test with three people, who tried BriefReady on project requests. The observations below are Kada's summary, not verbatim quotes:
- **Tester 1:** the site was easy to understand and the `Confirmed`, `Unclear` and `Missing` labels were useful, but the difference between `Unclear` and `Missing` could be explained better.
- **Tester 2:** the generated questions were helpful because they pointed to things to discuss with the client before starting; the interface was simple but some sections needed clearer explanations.
- **Tester 3:** showing the original request beside the generated brief made comparison easy and editing was useful, but first-time users would benefit from some guidance.
- **Overall & action taken:** the feedback points to explaining the labels better, simplifying some sections and being more beginner-friendly. Only the short one-line legend near the results (`"Confirmed = the client clearly said it. Unclear = the client mentioned it but the wording is vague or undecided. Missing = the client did not mention it at all."`, commit `354da4f`, passing in `tests/unit.js`) was changed because of this feedback; simplifying sections and adding further beginner-friendly guidance are listed as planned improvements.

---

## Known Limitations

- **Real labelled evaluation corpus still `[TODO]`:** `tests/real-requests.json` provides the anonymised labelling schema, instructions, and `tests/score-real.js` scoring harness, but still contains only a `[TODO]` placeholder (real requests collected: `0`). [`tests/synthetic-eval-requests.json`](tests/synthetic-eval-requests.json) contains `8` **SYNTHETIC** English requests written by the team (not collected from clients, not translated, and no external contributors or consent records; labels drafted by an AI assistant and reviewed two entries each by the team). Limits: synthetic inputs, only `8` requests, labels partly AI-drafted, and the tuning split (`synth-eval-01`..`05`) was scored alongside held-out `synth-eval-06`..`08`. The `10` cases in [`tests/requests.json`](tests/requests.json) are also strictly **SYNTHETIC dev cases**.
- **Round 3 live-AI tuning vs held-out/regression honesty:** Deployed build `2183fc1` was evaluated live on 4 earlier **SYNTHETIC** dev cases (`4/4` `ai` mode, `7062–8543 ms`, `0` failed quotes) and tuned (`972856a`, `434efc6`, `9ad71c9`). A **6-case live-AI vs rules check** on deployed `1ba98a0` (`tests/tuning-6.json`, spaced `14s` apart) then returned `5/6` in `ai` mode (`4695–7136 ms`, `0` failed quotes) while `ho-04` hit a transient `fetch failed` network error at `10554 ms` and fell back to `rules`; inspecting those gaps led to **general** rules fixes (`d4d8106`, `2ef9dd3`) plus a transient network-error retry (`b62b6ef`), UI reply-preservation/focus fixes (`f422c39`), and explicit `30s` `maxDuration` in `vercel.json` (`89cb980`). All 6 seen cases were archived as **SYNTHETIC tuning data** (`tests/tuning-6.json`), and a **4-case SYNTHETIC held-out set** (`tests/held-out.json`, `ho2-01`–`ho2-04`) was initially run strictly untuned on `2ef9dd3` (`0` failed quotes; exposing 3 honest rules gaps). Those 3 general rules gaps were then explicitly **tuned** in Step 2 (`8b8b1a2`), so post-tuning runs of `tests/held-out.json` are **regression checks only — no clean held-out score is claimed for them**. On the live `c54057f` deployment, a `3`-call **SYNTHETIC** live sanity check confirmed `AI draft` mode on the conflict example (`2/2` conflicts resolved cleanly) and on a reply re-check + `#ptype-select` switch (`0` extra API calls on switch), while Check 3's browser request hit `net::ERR_CONNECTION_RESET` and triggered the `Rule-based draft (AI unavailable)` fallback cleanly with `0` console errors. *(None of the synthetic sets represent real client requests or the Improvement 3 evaluation.)*
- **Free-tier Gemini rate limits & latency:** Free-tier `RPM`/`RPD` limits can return HTTP `429` or time out under concurrent judge usage; BriefReady automatically falls back to `public/engine.js` (`Rule-based draft (AI unavailable)` with clear retry/reason notices).
- **Rule-engine English heuristic boundaries:** `public/engine.js` targets English client phrasing; non-English requests (verified cleanly with Devanagari and emoji-only inputs) degrade safely into Missing/Unclear scoping prompts without hallucinating `Confirmed` facts, though multi-language parsing requires future rules or AI mode.
- **Stateless per-instance IP limiter:** The `10` requests/minute rate limit in `api/analyze.js` lives in serverless process memory and resets across cold starts or multiple instances.
- **Verbatim highlighting scope:** Quotes altered by manual text editing or paraphrased by AI are rejected by the server verifier and skipped safely by whole-word highlighting in **Original request** / **Client’s reply**.

---

## AI and Tools Disclosure

No team member wrote code by hand in Round 2 or Round 3. The implementation was generated using AI coding assistance (Antigravity with Google Gemini, with Claude helping with planning and prompt writing), while team members contributed through planning, prompts, reviewing, testing and coordinating.
