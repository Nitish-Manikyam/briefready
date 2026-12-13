"use strict";

const fs = require("fs");
const path = require("path");
const { analyse } = require("../public/engine");

function normWs(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function parseArgs(argv) {
  let baseUrl = process.env.BRIEFREADY_URL || "http://localhost:3000";
  let delayMs = 250;

  for (const arg of argv) {
    if (arg.startsWith("--delay=")) {
      const n = Number(arg.slice("--delay=".length));
      if (!Number.isNaN(n) && n >= 0) delayMs = n;
    } else if (!arg.startsWith("-")) {
      baseUrl = arg;
    }
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    delayMs
  };
}

function sleep(ms) {
  return ms > 0 ? new Promise(r => setTimeout(r, ms)) : Promise.resolve();
}

function checkQuotes(result, originalText) {
  const failed = [];
  const normOrig = normWs(originalText);

  for (const item of result.confirmed || []) {
    const q = item && item.quote;
    if (!q || (!originalText.includes(q) && !normOrig.includes(normWs(q)))) {
      failed.push({ section: "confirmed", quote: q || "(empty)" });
    }
  }
  for (const item of result.unclear || []) {
    const q = item && item.quote;
    if (!q || (!originalText.includes(q) && !normOrig.includes(normWs(q)))) {
      failed.push({ section: "unclear", quote: q || "(empty)" });
    }
  }
  return failed;
}

async function main() {
  const { baseUrl, delayMs } = parseArgs(process.argv.slice(2));
  const requestsPath = path.join(__dirname, "requests.json");
  const parsed = JSON.parse(fs.readFileSync(requestsPath, "utf8"));
  const cases = Array.isArray(parsed) ? parsed : (parsed.requests || []);

  if (parsed && parsed._note) {
    console.log(`Note: ${parsed._note}`);
  }
  console.log(`Evaluating ${cases.length} requests against ${baseUrl}/api/analyze (delay=${delayMs}ms)\n`);

  const zeroUnclearAi = [];
  const zeroMissingAi = [];
  let totalFailedQuotes = 0;
  let aiCount = 0;
  let fallbackCount = 0;
  const rows = [];

  for (let i = 0; i < cases.length; i++) {
    const item = cases[i];
    if (i > 0) await sleep(delayMs);

    const rulesData = analyse(item.text);
    const rulesCounts = {
      c: rulesData.confirmed.length,
      u: rulesData.unclear.length,
      m: rulesData.missing.length
    };

    const t0 = Date.now();
    let data;
    let statusNote = "";
    let httpStatus = null;
    try {
      const res = await fetch(`${baseUrl}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: item.text })
      });
      httpStatus = res.status;
      const json = await res.json();
      if (!res.ok || !json || json.error === "ai_unavailable") {
        statusNote = res.status === 429 ? " (rate-limited fallback)" : " (fallback)";
        data = rulesData;
        fallbackCount++;
      } else {
        data = json;
        aiCount++;
      }
    } catch (err) {
      statusNote = ` (network error fallback: ${err.message})`;
      data = rulesData;
      fallbackCount++;
    }
    const elapsedMs = Date.now() - t0;

    const confirmedCount = (data.confirmed || []).length;
    const unclearCount = (data.unclear || []).length;
    const missingCount = (data.missing || []).length;
    const failed = checkQuotes(data, item.text);
    totalFailedQuotes += failed.length;

    if (data.mode === "ai") {
      if (unclearCount === 0) zeroUnclearAi.push(`${item.id} (${item.label})`);
      if (missingCount === 0) zeroMissingAi.push(`${item.id} (${item.label})`);
    }

    rows.push({
      id: item.id,
      label: item.label,
      mode: data.mode + statusNote,
      httpStatus,
      ms: elapsedMs,
      liveCounts: `${confirmedCount}/${unclearCount}/${missingCount}`,
      rulesCounts: `${rulesCounts.c}/${rulesCounts.u}/${rulesCounts.m}`,
      failedQuotes: failed.length
    });

    console.log(
      `[${item.id}] ${item.label} | mode=${data.mode}${statusNote} | http=${httpStatus} | ms=${elapsedMs} | live(C/U/M)=${confirmedCount}/${unclearCount}/${missingCount} | rules(C/U/M)=${rulesCounts.c}/${rulesCounts.u}/${rulesCounts.m} | failedQuotes=${failed.length}`
    );
    if (failed.length > 0) {
      for (const f of failed) {
        console.log(`   FAIL (${f.section}): ${JSON.stringify(f.quote)}`);
      }
    }
  }

  console.log("\n--- Summary ---");
  console.log(`Total requests: ${cases.length} | AI: ${aiCount} | Rules fallback: ${fallbackCount}`);
  console.log(`Total failed quotes: ${totalFailedQuotes}`);
  const aiMs = rows.filter(r => r.mode === "ai").map(r => r.ms);
  if (aiMs.length > 0) {
    const avg = Math.round(aiMs.reduce((a, b) => a + b, 0) / aiMs.length);
    console.log(`AI response times (ms): min=${Math.min(...aiMs)}, avg=${avg}, max=${Math.max(...aiMs)}`);
  }
  console.log(
    "AI results with 0 unclear items:",
    zeroUnclearAi.length ? zeroUnclearAi.join(", ") : "None"
  );
  console.log(
    "AI results with 0 missing items:",
    zeroMissingAi.length ? zeroMissingAi.join(", ") : "None"
  );

  if (totalFailedQuotes > 0) {
    process.exitCode = 1;
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
