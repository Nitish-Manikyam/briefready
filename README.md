# BriefReady

**From a vague client request to a brief you can trust.**

BriefReady turns a raw, ambiguous client message into an editable **Draft brief** and **Deliverables checklist** built strictly from confirmed details (marking unresolved fields as `To be confirmed`), alongside **Confirmed requirements**, **Unclear wording**, **Decisions still missing**, highlighted **Original request**, **Suggested (unconfirmed)** ideas, and **Questions to ask the client**.

- **Live URL:** https://briefready-orpin-mu.vercel.app/
- **Repository URL:** https://github.com/Nitish-Manikyam/briefready
- **Team:** P.E.K.K.A (Nitish A R, Prajwal Varma, Kada Rohtih, Prajwal K D)

---

## How a Judge Can Test This in 2 Minutes

1. Open **https://briefready-orpin-mu.vercel.app/** (no login required) and click **Restaurant app** (or paste any project request) and wait for the **`AI draft`** badge.
2. Check **Draft brief** and **Deliverables checklist**: confirm only facts grounded in the pasted text appear (unresolved items read `To be confirmed`), click a quote reference to pulse its highlight in **Original request**, and verify unconfirmed ideas sit separately under **Suggested, not confirmed by the client**.
3. Edit any line inline, tick a deliverable, and click **Copy brief** or **Download .md** to export the edited Markdown (excluding unconfirmed suggestions). *(Optional: block `/api/analyze` in DevTools Network tab and click **Draft the brief** again to see the automatic **`Rule-based draft (AI unavailable)`** fallback.)*

---

## How It Works (The Pipeline)

1. **Paste & Validate:** The user pastes a client message (or loads one of two built-in examples) in [`public/index.html`](public/index.html). Both client and server enforce a `15`–`6000` character range, and the server limits each IP to `10` requests per minute.
2. **Untrusted-Input Framing:** [`api/analyze.js`](api/analyze.js) wraps the pasted message inside `<client_request>...</client_request>` tags with a system instruction telling the model to treat the text strictly as data and ignore embedded prompt injections.
3. **Server-Side AI Analysis:** When `GEMINI_API_KEY` is configured, `POST /api/analyze` calls Google's Gemini REST API (`v1beta/models/{model}:generateContent`) requesting structured JSON matching the shared output schema, under a 12-second timeout.
4. **Server-Side Quote Verification:** Every `quote` returned in `confirmed` and `unclear` must appear verbatim in the original text (whitespace-normalized substring check, resolved back to the original substring). Items whose quotes fail verification are dropped; if more than half fail (or zero verified quoted items remain), the AI response is rejected.
5. **Automatic Rule-Based Fallback:** If `GEMINI_API_KEY` is absent, Gemini times out/errors/rate-limits, JSON is invalid, or quote verification fails, `/api/analyze` signals fallback (`{ "error": "ai_unavailable" }` with HTTP `200`, or HTTP `429` when per-IP rate limited). The browser runs [`public/engine.js`](public/engine.js) locally and renders the brief with a **`Rule-based draft (AI unavailable)`** badge.
6. **Confirmed-Only Draft Brief, Checklist & Export:** `buildDraftBrief(confirmed)` populates 10 fixed **Draft brief** fields (including `Content provided by` and `Responsibilities`) strictly from `confirmed` items and sets unresolved fields to `"To be confirmed"`. `buildDeliverables(...)` builds the main **Deliverables checklist** solely from `confirmed` items plus `"To be confirmed"` placeholders, while moving unconfirmed AI/rule ideas into **Suggested, not confirmed by the client** (never exported by **Copy brief** / **Download .md**). Confirmed and unclear quotes are highlighted inside **Original request** using whole-word `indexOf` matching and are keyboard-accessible.

---

## Architecture

```text
├── public/
│   ├── index.html      # Accessible UI (Draft brief + Confirmed-only checklist + Suggested + export)
│   ├── engine.js       # Rule-based fallback, buildDraftBrief(confirmed), and buildDeliverables(...)
│   └── favicon.svg     # App icon
├── api/
│   ├── analyze.js      # Serverless POST /api/analyze (validate → Gemini → verify quotes → JSON)
│   └── health.js       # Serverless GET /health & /api/health (probe gated behind HEALTH_PROBE_KEY)
├── tests/
│   ├── requests.json   # 10 SYNTHETIC dev test cases (NOT real client requests or survey data)
│   ├── run.js          # Live/local evaluation runner with timing and rules-vs-AI comparison
│   └── unit.js         # Automated unit and HTTP integration test suite
├── scripts/
│   └── dev-server.js   # Zero-dependency local dev server mirroring Vercel routing
├── vercel.json         # Static public/ + api/ routing (/health → /api/health) and security headers
├── .env.example        # Environment variable placeholders
├── SUBMISSION.md       # Round 2 submission notes, live eval results, and status
├── survey-evidence.md  # Anonymous 5-respondent user testing & survey evidence
└── package.json        # Node scripts (requires Node.js >= 20 locally)
```

### Shared Output Schema

Both `/api/analyze` (`mode: "ai"`) and `public/engine.js` (`mode: "rules"`) return the same JSON structure:

```json
{
  "confirmed":    [{ "text": "", "quote": "" }],
  "unclear":      [{ "quote": "", "why": "", "question": "" }],
  "missing":      [{ "topic": "", "question": "" }],
  "deliverables": [ "" ],
  "questions":    [ "" ],
  "mode": "ai | rules"
}
```

---

## Running Locally

Requires **Node.js >= 20** (no `npm install` needed; zero external npm dependencies).

1. Create a local `.env` from `.env.example`:

   ```bash
   cp .env.example .env
   ```

2. Add your Google AI Studio key in `.env`:

   ```env
   GEMINI_API_KEY=your_key_here
   # Optional secret required to enable /health?probe=ai&key=... diagnostics:
   # HEALTH_PROBE_KEY=choose_a_random_secret
   # Optional overrides (set GEMINI_MODEL to an active model shown in Google AI Studio):
   # GEMINI_MODEL=gemini-2.5-flash
   # GEMINI_FALLBACK_MODEL=gemini-2.5-flash-lite
   ```

3. Start the local server:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`. (Without `GEMINI_API_KEY`, BriefReady serves complete briefs using the local rule-based fallback.)

5. Run automated tests and batch evaluation:

   ```bash
   npm test
   npm run eval -- http://localhost:3000
   ```

---

## How to Confirm AI Mode Works

1. Add a valid `GEMINI_API_KEY` from Google AI Studio to `.env` (locally) or to **Vercel → Project Settings → Environment Variables**.
2. Start or deploy the app and open `/health` — verify `"aiConfigured": true` in the JSON response. *(To also run live AI diagnostics via `/health?probe=ai&key=...`, set `HEALTH_PROBE_KEY` in your environment; without a matching `key`, `/health?probe=ai` returns only the normal health payload without calling Gemini.)*
3. Open the app, click **Restaurant app** (or paste a request), and click **Draft the brief**.
4. Confirm the badge above the brief reads **`AI draft`** (and if the model ID in `GEMINI_MODEL` fails on your account, set `GEMINI_MODEL` to an active model ID shown in your Google AI Studio dashboard).

---

## Environment Variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For AI mode | _(none)_ | Google AI Studio API key (server-side only; never exposed to client or committed) |
| `HEALTH_PROBE_KEY` | No (recommended in prod) | _(none)_ | Secret required on `/health?probe=ai&key=...` (or `x-health-probe-key` header) to authorize live Gemini probing; when unset or mismatched, `/health?probe=ai` returns only normal health status |
| `GEMINI_MODEL` | No | `gemini-2.5-flash` | Primary Gemini model ID (auto-discovers active Flash models on `404` if needed) |
| `GEMINI_FALLBACK_MODEL` | No | `gemini-2.5-flash-lite` | Secondary Flash-Lite model ID attempted if primary fails |

---

## Tools and Libraries Used

- **Runtime & Backend:** Node.js (`>=20` locally, Vercel Node LTS runtime in production) using built-in modules only (`http`, `fs`, `path`, `crypto`, `assert`) and native `fetch` — zero external npm runtime packages.
- **Frontend:** Vanilla HTML5, CSS3 (`rem`-scaled typography, WCAG AA verified light/dark palettes), and ES2022 JavaScript (`public/index.html`, `public/engine.js`), plus Google Fonts (`Newsreader` and `Public Sans`).
- **AI API:** Google Gemini REST API (`generativelanguage.googleapis.com/v1beta`).
- **Hosting / Deployment Target:** Vercel static hosting (`public/`) + Node.js serverless functions (`api/`).
- **Version Control & Testing:** Git, Node unit/integration tests (`tests/unit.js`), and evaluation runner (`tests/run.js`).

---

## Privacy Notes

- **No accounts and no database:** BriefReady requires no login and does not store submitted client requests on any server or database.
- **No request logging:** `api/analyze.js` never logs request text, request bodies, or API keys.
- **Third-party AI processing:** When AI mode is enabled, pasted request text is sent server-side from `/api/analyze` to the Google Gemini API solely to draft the brief (disclosed in the UI).
- **Browser `localStorage` draft convenience:** The browser saves only the current textarea input in `localStorage` (`br_req`) so accidental refreshes do not wipe your draft, and deletes it when you click **Clear**.

---

## User Testing and Survey Summary

See [survey-evidence.md](survey-evidence.md) for the full anonymous 6-question survey notes (small convenience sample; counts reported rather than percentages, no claim of statistical significance).

- **Respondents (5 total):** a freelance designer, a college project student, a web development team member, a freelance developer and a college hackathon participant. Raw responses stored by the team at: `[TODO: where the raw responses are kept, e.g. form export or screenshots]`.
- **Part A (is the problem real?):** **4 of 5 respondents had received an unclear project request** (the fifth said their college and hackathon instructions are usually clear). Missing details among those 4: required features (`4`), pages or overall scope (`2`), deadline (`2`), budget (`2`), content or materials (`2`), and what counts as done (`2`; one more wrote `"expected final result"`). Resulting consequences: had to ask several follow-up questions (`3`), made assumptions and misunderstood expectations (`2`), some work had to be redone (`2`), and project took longer than expected (`2`).
- **Part B (trying BriefReady):** **Ratings (out of 5):** `5, 5, 4, 3, 3` (average **4.0**, none rated it below 3). The two `3/5` ratings came from the respondent who had not faced the problem and from one who felt the tool did not fully grasp the technical side of the project. Feedback themes: questions or suggestions could be more specific, or tailored to the type of project (`2`); prioritise the most important missing requirements (`1`); did not fully understand the technical requirements (`1`); some flagged items may not be needed for every project (`1`).
- **Limits & planned Round 3 focus:** Only 5 people responded (each tried the tool once, and respondents may have been friendly towards the team), and no respondent's pasted request has been added to our evaluation set yet (`tests/requests.json` remains synthetic). Planned (uncompleted) Round 3 work from feedback: making priority order of client questions more visible, tailoring questions to the project type, and reviewing over-flagging risk.

---

## Known Limitations

- **Evaluation corpus is synthetic (no ground-truth accuracy %):** The 10 cases in [`tests/requests.json`](tests/requests.json) are **SYNTHETIC test cases written for development** (not real client requests and not survey data). Live `tests/run.js` (`--delay=13500`) against the deployed `dc7bfbf` endpoint completed 7/10 requests in AI mode (`3210`–`5208 ms`, avg `4157 ms`) and 3/10 (`req-05`, `req-06`, `req-09`) via rule-based fallback after hitting the 12-second server timeout (`12473`–`12580 ms`), with `0` failed quotes across all 10 cases. Server-side dropped-item count is not exposed in the `/api/analyze` response, and no accuracy percentage is claimed without a pre-labeled ground-truth set.
- **Model compatibility & latency:** Active Flash models observed on the deployed key include `gemini-2.5-flash`, `gemini-2.5-flash-lite`, `gemini-3.8-flash`, and others; `gemini-3.8-flash` rejected `thinkingLevel: "MINIMAL"` (`HTTP 400`) and timed out at `7829 ms` in an 8s direct probe, whereas `api/analyze.js` uses `gemini-2.5-flash` (`thinkingBudget: 0`) first (`~3.3–5.4s`). Override `GEMINI_MODEL` if needed.
- **Free-tier quotas:** Gemini free-tier `RPM`/`RPD` caps can trigger `429` responses under burst traffic, causing automatic fallback to the local rule engine.
- **Rule-engine heuristics:** `public/engine.js` uses English keyword/regex heuristics (`VAGUE`, `REQV`, `RESPV`, `CONCRETE_DETAIL`, `MISS`, `CONFIRMED_DELIV`), and `buildDraftBrief()` / `buildDeliverables()` rely on regex matching that can still miss phrasing variations.
- **Stateless per-instance rate limiting:** The `10` requests/minute IP limiter in `api/analyze.js` is stored in process memory and resets across serverless cold starts or separate instances.
- **Verbatim highlighting scope:** Highlighting in **Original request** uses whole-word `indexOf` on the unedited request string; quotes altered by the user or unmatchable verbatim are skipped safely.

---

## AI and Tools Disclosure

AI tools (**Antigravity**, **Google Gemini**, and **Claude** — where Claude was used for Round 2 planning, the Round 1 plan document, and writing prompts) assisted in planning, writing, and documenting parts of the code, tests, and documentation. The team reviewed and verified the work.

- `[TODO: Nitish / Team to list specifically which parts were written or modified by each team member vs assisted by AI tools]`
