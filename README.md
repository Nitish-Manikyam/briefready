# BriefReady

**From a vague client request to a brief you can trust.**

BriefReady turns a raw, ambiguous client message into an editable **Draft brief** built strictly from confirmed details (marking unresolved fields as `To be confirmed`), alongside **Confirmed requirements**, **Unclear wording**, **Decisions still missing**, highlighted **Original request**, a **Deliverables checklist**, and **Questions to ask the client**.

- **Live URL:** https://briefready-orpin-mu.vercel.app/
- **Repository URL:** https://github.com/Nitish-Manikyam/briefready
- **Team:** P.E.K.K.A (Nitish A R, Prajwal Varma, Kada Rohtih, Prajwal K D)

---

## How It Works (The Pipeline)

1. **Paste & Validate:** The user pastes a client message (or loads one of two built-in examples) in [`public/index.html`](public/index.html). Both client and server enforce a `15`–`6000` character range, and the server limits each IP to `10` requests per minute.
2. **Untrusted-Input Framing:** [`api/analyze.js`](api/analyze.js) wraps the pasted message inside `<client_request>...</client_request>` tags with a system instruction telling the model to treat the text strictly as data and ignore embedded prompt injections.
3. **Server-Side AI Analysis:** When `GEMINI_API_KEY` is configured, `POST /api/analyze` calls Google's Gemini REST API (`v1beta/models/{model}:generateContent`) requesting structured JSON matching the shared output schema, under a 12-second timeout.
4. **Server-Side Quote Verification:** Every `quote` returned in `confirmed` and `unclear` must appear verbatim in the original text (whitespace-normalized substring check, resolved back to the original substring). Items whose quotes fail verification are dropped; if more than half fail (or zero verified quoted items remain), the AI response is rejected.
5. **Automatic Rule-Based Fallback:** If `GEMINI_API_KEY` is absent, Gemini times out/errors/rate-limits, JSON is invalid, or quote verification fails, `/api/analyze` signals fallback (`{ "error": "ai_unavailable" }` with HTTP `200`, or HTTP `429` when per-IP rate limited). The browser runs [`public/engine.js`](public/engine.js) locally and renders the brief with a **Rule-based draft (AI unavailable)** badge.
6. **Confirmed-Only Draft Brief, Highlighting & Export:** `buildDraftBrief(confirmed)` populates the 9 fixed **Draft brief** fields strictly from `confirmed` items and sets every unresolved field to exact `"To be confirmed"`. Confirmed and unclear quotes are highlighted inside **Original request** via `indexOf` (clicking a quote reference pulses its highlight). Every section is editable inline, and **Copy brief** / **Download .md** export the edited Markdown.

---

## Architecture

```text
├── public/
│   ├── index.html      # Single-page UI (Draft brief + 6 editable sections + Markdown export)
│   ├── engine.js       # Rule-based fallback engine & buildDraftBrief(confirmed) builder
│   └── favicon.svg     # App icon
├── api/
│   ├── analyze.js      # Serverless POST /api/analyze (validate → Gemini → verify quotes → JSON)
│   └── health.js       # Serverless GET /health & /api/health readiness endpoint
├── tests/
│   ├── requests.json   # 10 SYNTHETIC dev test cases (NOT real client requests or survey data)
│   ├── run.js          # Evaluation runner against /api/analyze
│   └── unit.js         # Unit and HTTP integration test suite
├── scripts/
│   └── dev-server.js   # Zero-dependency local dev server mirroring Vercel routing
├── vercel.json         # Static public/ + api/ routing (/health → /api/health) and headers
├── .env.example        # Environment variable placeholders
├── SUBMISSION.md       # Round 2 submission notes and status
└── package.json        # Node scripts and engine constraint (>=20.0.0)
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

- **Runtime & Backend:** Node.js (`>=20.0.0`) using built-in modules only (`http`, `fs`, `path`, `assert`) and native `fetch` — zero external npm runtime packages.
- **Frontend:** Vanilla HTML5, CSS3, and ES2022 JavaScript (`public/index.html`, `public/engine.js`), plus Google Fonts (`Newsreader` and `Public Sans`).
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

## Known Limitations

- **Live AI verification status:** Live `AI draft` mode (`POST /api/analyze` returning `mode: "ai"` with verified quotes) has been verified on `https://briefready-orpin-mu.vercel.app/` across both built-in samples and a custom request (`gemini-2.5-flash` / `gemini-3.8-flash` active on `/health?probe=ai`), while the 10-case batch runner (`tests/run.js`) has so far only been executed against the local rule-based fallback on **SYNTHETIC test cases written for development** (not real client requests and not survey data). No formal accuracy percentage claims are made.
- **Model compatibility note:** `/health?probe=ai` confirmed active Flash models including `gemini-3.8-flash` and `gemini-2.5-flash` on the deployed Google AI Studio key; `gemini-3.8-flash` rejects `thinkingLevel: "MINIMAL"` (`HTTP 400`), so `api/analyze.js` uses `thinkingBudget: 0` on `2.5` and `thinkingLevel: "LOW"` on `3.x` with automatic `400` retry fallback. Override `GEMINI_MODEL` with any active model shown in Google AI Studio.
- **Free-tier quotas:** Gemini free-tier `RPM`/`RPD` caps can trigger `429` responses under burst traffic, causing automatic fallback to the local rule engine.
- **Rule-engine heuristics:** `public/engine.js` uses English keyword/regex heuristics (`VAGUE`, `REQV`, `CONCRETE_DETAIL`, `MISS`, `DELIV`), and `buildDraftBrief()` maps confirmed items to the 9 fixed fields via regexes that can still miss phrasing variations.
- **Stateless per-instance rate limiting:** The `10` requests/minute IP limiter in `api/analyze.js` is stored in process memory and resets across serverless cold starts or separate instances.
- **Verbatim highlighting scope:** Highlighting in **Original request** uses `indexOf` on the unedited request string; quotes altered by the user or unmatchable verbatim are skipped safely.

---

## AI and Tools Disclosure

AI tools (**Antigravity**, **Google Gemini**, and **Claude** — where Claude was used for Round 2 planning, the Round 1 plan document, and writing prompts) assisted in planning, writing, and documenting parts of the code, tests, and documentation. The team reviewed and verified the work.

- `[TODO: Nitish / Team to list specifically which parts were written or modified by each team member vs assisted by AI tools]`
