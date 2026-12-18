"use strict";

const fs = require("fs");
const path = require("path");
const engine = require("../public/engine");
const { _internal } = require("../api/analyze");

function sleep(ms) {
  return ms > 0 ? new Promise(r => setTimeout(r, ms)) : Promise.resolve();
}

function parseArgs(argv) {
  let withAi = false;
  let baseUrl = process.env.BRIEFREADY_URL || "https://briefready-orpin-mu.vercel.app";
  let delayMs = 14000;
  for (const arg of argv) {
    if (arg === "--with-ai") withAi = true;
    else if (arg.startsWith("--url=")) baseUrl = arg.slice("--url=".length).replace(/\/+$/, "");
    else if (arg.startsWith("--delay=")) {
      const n = Number(arg.slice("--delay=".length));
      if (!Number.isNaN(n) && n >= 0) delayMs = n;
    }
  }
  return { withAi, baseUrl, delayMs };
}

function countFailedQuotes(data, orig, reply) {
  const { findVerifiedQuote } = _internal;
  let bad = 0;
  for (const c of data.confirmed || []) {
    const src = c && c.source === "reply" ? reply : orig;
    if (!findVerifiedQuote(c && c.quote, src)) bad++;
  }
  for (const u of data.unclear || []) {
    const src = u && u.source === "reply" ? reply : orig;
    if (!findVerifiedQuote(u && u.quote, src)) bad++;
  }
  for (const con of data.contradictions || []) {
    if (!findVerifiedQuote(con && con.originalQuote, orig) || !findVerifiedQuote(con && con.replyQuote, reply)) {
      bad++;
    }
  }
  return bad;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const raw = JSON.parse(fs.readFileSync(path.join(__dirname, "held-out.json"), "utf8"));
  const cases = Array.isArray(raw.cases) ? raw.cases : [];

  console.log(`=== SYNTHETIC REGRESSION CHECKS (${cases.length} cases, ${opts.withAi ? `rules + live AI @ ${opts.baseUrl}` : "rules mode only — post-tuning check, not clean held-out"}) ===`);

  for (let i = 0; i < cases.length; i++) {
    const c = cases[i];
    const hasReply = Boolean(c.reply && c.reply.trim());
    const rulesOut = hasReply
      ? engine.recheckWithReply(c.text, c.reply)
      : engine.analyse(c.text);

    const rulesBrief = engine.buildDraftBrief(rulesOut.confirmed, rulesOut.contradictions);
    const rulesDeliv = engine.buildDeliverables(rulesOut.confirmed, rulesOut.unclear, rulesOut.missing, []);
    const briefSummary = Object.fromEntries(rulesBrief.map(f => [f.label, f.value]));

    const rulesFailedQ = countFailedQuotes(rulesOut, c.text, c.reply || "");
    const cTopics = (rulesOut.contradictions || []).map(x => `${x.topic}(${x.originalQuote} vs ${x.replyQuote})`);
    const promoted = (rulesOut.promotedFromReply || []).map(p => p.quote);

    console.log(`\n[${c.id}] ${c.label}`);
    console.log(
      `  Rules: type=${rulesOut.projectType} (expected=${c.expectedType}) | ` +
      `C=${(rulesOut.confirmed || []).length}, P=${promoted.length}, ` +
      `Conflicts=${(rulesOut.contradictions || []).length} (expected=${c.expectedConflicts}), ` +
      `U=${(rulesOut.unclear || []).length}, M=${(rulesOut.missing || []).length}, ` +
      `Q=${(rulesOut.questions || []).length}, failedQuotes=${rulesFailedQ}`
    );
    if (cTopics.length) console.log(`  Conflict details: ${cTopics.join(" ; ")}`);
    if (promoted.length) console.log(`  Promoted quotes: ${promoted.join(" | ")}`);
    console.log(`  Deliverables: ${rulesDeliv.confirmedChecklist.map(d => d.text).join("; ") || "(none confirmed)"}`);
    console.log(`  Key Brief -> ProjectType: "${briefSummary["Project type or deliverable"]}" | Content: "${briefSummary["Content provided by"]}" | Deadline: "${briefSummary["Deadline"]}" | Budget: "${briefSummary["Budget"]}" | Revisions: "${briefSummary["Revisions"]}"`);

    if (opts.withAi) {
      if (i > 0) await sleep(opts.delayMs);
      const t0 = Date.now();
      const body = hasReply ? { text: c.text, reply: c.reply } : { text: c.text };
      const resp = await fetch(`${opts.baseUrl}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const json = await resp.json();
      const ms = Date.now() - t0;
      if (!resp.ok || !json || json.error === "ai_unavailable") {
        console.log(`  AI (${ms} ms): fallback (${(json && json.reason) || `http_${resp.status}`})`);
      } else {
        const aiFailed = countFailedQuotes(json, c.text, c.reply || "");
        const aiC = (json.contradictions || []).length;
        const aiP = (json.promotedFromReply || []).length;
        console.log(
          `  AI (${ms} ms): mode=${json.mode}, type=${json.projectType}, ` +
          `C=${(json.confirmed || []).length}, P=${aiP}, Conflicts=${aiC}, U=${(json.unclear || []).length}, ` +
          `M=${(json.missing || []).length}, failedQuotes=${aiFailed}`
        );
      }
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
