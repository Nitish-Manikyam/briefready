# BriefReady

**From a vague client request to a brief you can trust.**

BriefReady turns a raw, ambiguous client message into an editable project brief that clearly separates what the client confirmed from what is unclear or still missing — along with a deliverables checklist and client follow-up questions.

- **Live URL:** _Pending deployment (deploy with `vercel --prod` after connecting GitHub/Vercel)_
- **Team:** P.E.K.K.A (Nitish A R, Prajwal Varma, Kada Rohtih, Prajwal K D)

---

## Architecture

```text
├── public/
│   ├── index.html      # Single-page UI (paste → draft brief → edit → copy/download .md)
│   ├── engine.js       # Deterministic rule-based engine (works offline & as fallback)
│   └── favicon.svg     # App icon
├── api/
│   ├── analyze.js      # Serverless POST /api/analyze (validate → Gemini → verify quotes → JSON)
│   └── health.js       # Serverless GET /health & /api/health readiness endpoint
├── tests/
│   ├── requests.json   # Sample & edge-case requests for evaluation
│   ├── run.js          # Live/deployed evaluation runner
│   └── unit.js         # Automated unit + HTTP integration test suite
├── server.js           # Zero-dependency local dev server mirroring Vercel routing
├── vercel.json         # Routing (/health → /api/health) and security headers
├── .env.example        # Environment variable template
└── package.json
```

### Shared Output Schema

Both `/api/analyze` (`mode: "ai"`) and `public/engine.js` (`mode: "rules"`) produce the exact same JSON contract:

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

## How Verification & Fallback Work

1. **Input validation & rate limit:** `POST /api/analyze` rejects missing, `< 15` char, or `> 6000` char inputs with HTTP `400`. Per-IP rate limiting caps bursts at `10` requests/minute (`429` with `{ "error": "ai_unavailable" }`).
2. **Untrusted-input isolation:** Client text is passed strictly inside `<client_request>...</client_request>` data delimiters with a system instruction to ignore any embedded instructions.
3. **Server-side quote verification:** Every `quote` returned in `confirmed` and `unclear` is checked on the server to confirm it appears verbatim in the original request (allowing whitespace normalization only). Items whose quotes fail verification are dropped; if more than half of the quoted items fail (or zero remain), the AI response is rejected.
4. **Automatic fallback:** On a 12-second timeout, missing API key, API quota/rate limit, malformed JSON, or failed verification, the server returns `{ "error": "ai_unavailable" }` (never crashing). The browser automatically runs `public/engine.js`, displays a **Rule-based draft (AI unavailable)** badge, and still lets the user edit, copy, and download `.md`.

---

## Running Locally

Requires **Node.js >= 20** (zero external npm packages needed).

1. Clone the repository and create a local `.env` from `.env.example`:

   ```bash
   cp .env.example .env
   ```

2. Add your Gemini API key from Google AI Studio to `.env`:

   ```env
   GEMINI_API_KEY=your_key_here
   # Optional overrides:
   # GEMINI_MODEL=gemini-3.8-flash
   # GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
   ```

3. Start the local server:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`. (Even without `GEMINI_API_KEY`, the app works cleanly in rule-based fallback mode.)

5. Run tests and evaluation:

   ```bash
   npm test
   npm run eval -- http://localhost:3000
   ```

---

## Environment Variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | For AI mode | _(none)_ | Google AI Studio API key (server-side only; never exposed to client) |
| `GEMINI_MODEL` | No | `gemini-3.8-flash` | Primary Gemini Flash model |
| `GEMINI_FALLBACK_MODEL` | No | `gemini-3.5-flash-lite` | Secondary Flash model used on `429`/`404` if timeout budget remains |

---

## Deploying to Vercel

1. Push this repository to a public GitHub repository.
2. Import the project in Vercel (Framework Preset: **Other**, no build step required; `public/` is served statically and `api/` provides serverless functions).
3. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables** (Production & Preview).
4. Deploy and verify:
   - Open the live URL in an incognito window (no login required).
   - Check `/health` returns `{"ok":true,"service":"briefready","aiConfigured":true,...}`.

---

## Privacy & Security

- **No accounts, no database, no request storage:** BriefReady does not require sign-in and does not store submitted client requests on the server.
- **No request logging:** `api/analyze.js` never logs request bodies or text.
- **Third-party processing notice:** When AI mode is enabled, pasted request text is sent server-side to the Google Gemini API solely to generate the draft brief; this is disclosed clearly in the UI.
- **Client-side draft persistence:** Only your browser's `localStorage` caches your current textarea draft locally until you click **Clear**.

---

## Known Limitations

- **Free-tier AI quotas:** Google AI Studio free-tier limits (`RPM`/`RPD`) can trigger automatic fallback to the local rule engine during heavy concurrent traffic.
- **Language & domain heuristics:** The rule-based fallback engine (`public/engine.js`) relies on English keywords and sentence punctuation; non-English requests fall back to generic missing-decision checklists unless AI mode is active.
- **Stateless rate limiting:** In-memory per-IP rate limiting resets across serverless cold starts and is scoped per instance.
- **Verbatim highlighting:** Quote highlights in the **Original request** panel rely on `indexOf`; if the user edits a quote or if an AI quote could not be matched verbatim, that mark is skipped without breaking the brief.
