"use strict";

const fs = require("fs");
const path = require("path");
const { analyse } = require("../public/engine");

function normWs(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

function escapeRegExp(s) {
  return String(s || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function sleep(ms) {
  return ms > 0 ? new Promise(r => setTimeout(r, ms)) : Promise.resolve();
}

function parseArgs(argv) {
  let filePath = path.join(__dirname, "real-requests.json");
  let baseUrl = process.env.BRIEFREADY_URL || "http://localhost:3000";
  let delayMs = 13500;
  let mode = "rules"; // "rules" | "ai" | "both"
  let strict = false;

  for (const arg of argv) {
    if (arg.startsWith("--file=")) filePath = path.resolve(arg.slice("--file=".length));
    else if (arg.startsWith("--url=")) baseUrl = arg.slice("--url=".length);
    else if (arg.startsWith("--delay=")) {
      const n = Number(arg.slice("--delay=".length));
      if (!Number.isNaN(n) && n >= 0) delayMs = n;
    } else if (arg.startsWith("--mode=")) {
      const m = arg.slice("--mode=".length).toLowerCase();
      if (m === "rules" || m === "ai" || m === "both") mode = m;
    } else if (arg === "--strict") {
      strict = true;
    }
  }

  return { filePath, baseUrl: baseUrl.replace(/\/+$/, ""), delayMs, mode, strict };
}

function isTodoEntry(item) {
  if (!item || typeof item !== "object") return true;
  if (item.isTodo === true) return true;
  const t = String(item.text || "").trim();
  return !t || /^\[TODO/i.test(t) || t.length < 15;
}

function extractMatchTokens(entry) {
  if (typeof entry === "string") return [entry.trim().toLowerCase()].filter(Boolean);
  if (!entry || typeof entry !== "object") return [];
  const tokens = [];
  if (Array.isArray(entry.keywords)) {
    entry.keywords.forEach(k => {
      const c = String(k || "").trim().toLowerCase();
      if (c && !c.startsWith("[todo")) tokens.push(c);
    });
  }
  ["quote", "topic", "label", "summary"].forEach(k => {
    const c = String(entry[k] || "").trim().toLowerCase();
    if (c && !c.startsWith("[todo")) tokens.push(c);
  });
  return [...new Set(tokens)];
}

function matchesExpected(candidateStrings, expectedEntry) {
  const tokens = extractMatchTokens(expectedEntry);
  if (tokens.length === 0) return false;
  return candidateStrings.some(str => {
    const hay = normWs(str).toLowerCase();
    return tokens.some(tok => hay.includes(tok));
  });
}

function containsVaguePhrase(confirmedStr, phrase) {
  const cleanPhrase = String(phrase || "").trim();
  if (!cleanPhrase || /^\[todo/i.test(cleanPhrase)) return false;
  const normConf = normWs(confirmedStr);
  const normP = normWs(cleanPhrase);
  const escaped = escapeRegExp(normP);
  // Check whole-term boundaries where alphanumeric to avoid substring noise.
  const left = /^[A-Za-z0-9]/.test(normP) ? "\\b" : "";
  const right = /[A-Za-z0-9]$/.test(normP) ? "\\b" : "";
  return new RegExp(`${left}${escaped}${right}`, "i").test(normConf);
}

/**
 * Scores a single analysis output against a human-labelled ground-truth item:
 * (a) Confirmed grounding (verbatim quotes + expected confirmedDetails coverage)
 * (b) False confirmation count (vague/hedged items wrongly placed into Confirmed)
 * (c) Unclear + Missing gap recall and unlabeled extra gaps (over-flagging indicator)
 */
function scorePrediction(output, expected, originalText) {
  const out = output || {};
  const exp = expected || {};
  const normOrig = normWs(originalText);

  const confirmedList = Array.isArray(out.confirmed) ? out.confirmed : [];
  const unclearList = Array.isArray(out.unclear) ? out.unclear : [];
  const missingList = Array.isArray(out.missing) ? out.missing : [];

  // (a) Confirmed grounding
  let verbatimConfirmed = 0;
  for (const c of confirmedList) {
    const q = c && typeof c.quote === "string" ? c.quote.trim() : "";
    if (q && (String(originalText || "").includes(q) || normOrig.includes(normWs(q)))) {
      verbatimConfirmed++;
    }
  }
  const confirmedStrings = confirmedList.map(c => `${c && c.text || ""} ${c && c.quote || ""}`);
  const expectedConfirmed = Array.isArray(exp.confirmedDetails) ? exp.confirmedDetails : [];
  let matchedConfirmed = 0;
  for (const target of expectedConfirmed) {
    if (matchesExpected(confirmedStrings, target)) matchedConfirmed++;
  }

  // (b) False confirmations (vague or hedged items wrongly placed in Confirmed)
  const vagueOrHedged = Array.isArray(exp.vagueOrHedged) ? exp.vagueOrHedged : [];
  const falseConfirmations = [];
  for (const c of confirmedList) {
    const cStr = `${c && c.text || ""} ${c && c.quote || ""}`;
    for (const vague of vagueOrHedged) {
      if (containsVaguePhrase(cStr, vague)) {
        falseConfirmations.push({ vague, quote: c && c.quote || cStr });
      }
    }
  }

  // (c) Unclear & Missing gap match + over-flagging count
  const unclearStrings = unclearList.map(u => `${u && u.quote || ""} ${u && u.why || ""} ${u && u.question || ""}`);
  const missingStrings = missingList.map(m => `${m && m.topic || ""} ${m && m.question || ""}`);
  const allGapStrings = [...unclearStrings, ...missingStrings];

  const expUnclear = Array.isArray(exp.unclearGaps) ? exp.unclearGaps : [];
  const expMissing = Array.isArray(exp.missingGaps) ? exp.missingGaps : [];

  let matchedUnclear = 0;
  for (const ug of expUnclear) {
    if (matchesExpected(allGapStrings, ug)) matchedUnclear++;
  }
  let matchedMissing = 0;
  for (const mg of expMissing) {
    if (matchesExpected(allGapStrings, mg)) matchedMissing++;
  }

  const allExpectedGaps = [...expUnclear, ...expMissing];
  let unlabeledUnclear = 0;
  for (const us of unclearStrings) {
    if (!allExpectedGaps.some(eg => matchesExpected([us], eg))) unlabeledUnclear++;
  }
  let unlabeledMissing = 0;
  for (const ms of missingStrings) {
    if (!allExpectedGaps.some(eg => matchesExpected([ms], eg))) unlabeledMissing++;
  }

  return {
    confirmedTotal: confirmedList.length,
    verbatimConfirmed,
    expectedConfirmedTotal: expectedConfirmed.length,
    matchedConfirmed,
    falseConfirmationCount: falseConfirmations.length,
    falseConfirmations,
    expectedUnclearTotal: expUnclear.length,
    matchedUnclear,
    expectedMissingTotal: expMissing.length,
    matchedMissing,
    unlabeledUnclear,
    unlabeledMissing,
    extraUnlabeledGaps: unlabeledUnclear + unlabeledMissing,
    projectType: out.projectType || "other"
  };
}

function summarizeScores(rows) {
  const sum = key => rows.reduce((acc, r) => acc + (r.score[key] || 0), 0);
  const confirmedTotal = sum("confirmedTotal");
  const verbatimConfirmed = sum("verbatimConfirmed");
  const expectedConfirmedTotal = sum("expectedConfirmedTotal");
  const matchedConfirmed = sum("matchedConfirmed");
  const falseConfirmations = sum("falseConfirmationCount");
  const expectedUnclearTotal = sum("expectedUnclearTotal");
  const matchedUnclear = sum("matchedUnclear");
  const expectedMissingTotal = sum("expectedMissingTotal");
  const matchedMissing = sum("matchedMissing");
  const extraUnlabeledGaps = sum("extraUnlabeledGaps");

  const pct = (num, den) => (den > 0 ? `${Math.round((num / den) * 100)}%` : "n/a");

  return {
    caseCount: rows.length,
    confirmedTotal,
    verbatimConfirmed,
    verbatimRate: pct(verbatimConfirmed, confirmedTotal),
    expectedConfirmedTotal,
    matchedConfirmed,
    confirmedRecallRate: pct(matchedConfirmed, expectedConfirmedTotal),
    falseConfirmations,
    expectedUnclearTotal,
    matchedUnclear,
    expectedMissingTotal,
    matchedMissing,
    totalGapsExpected: expectedUnclearTotal + expectedMissingTotal,
    totalGapsMatched: matchedUnclear + matchedMissing,
    gapRecallRate: pct(matchedUnclear + matchedMissing, expectedUnclearTotal + expectedMissingTotal),
    extraUnlabeledGaps
  };
}

async function fetchAiAnalysis(baseUrl, text) {
  const res = await fetch(`${baseUrl}/api/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
  const json = await res.json();
  if (!res.ok || !json || json.error === "ai_unavailable") {
    return { ok: false, reason: (json && json.reason) || `http_${res.status}`, data: null };
  }
  return { ok: true, reason: null, data: json };
}

async function evaluateCases(cases, { mode = "rules", baseUrl = "http://localhost:3000", delayMs = 13500, aiFetcher = fetchAiAnalysis } = {}) {
  const readyCases = (Array.isArray(cases) ? cases : []).filter(c => !isTodoEntry(c));
  const skippedTodoCount = (Array.isArray(cases) ? cases.length : 0) - readyCases.length;

  const rulesRows = [];
  const aiRows = [];
  let aiCallsMade = 0;

  for (const item of readyCases) {
    if (mode === "rules" || mode === "both") {
      const rulesOut = analyse(item.text);
      rulesRows.push({
        id: item.id,
        label: item.label,
        score: scorePrediction(rulesOut, item.expected, item.text)
      });
    }

    if (mode === "ai" || mode === "both") {
      if (aiCallsMade > 0) await sleep(delayMs);
      aiCallsMade++;
      const res = await aiFetcher(baseUrl, item.text);
      if (res && res.ok && res.data) {
        aiRows.push({
          id: item.id,
          label: item.label,
          mode: "ai",
          score: scorePrediction(res.data, item.expected, item.text)
        });
      } else {
        const fallbackOut = analyse(item.text);
        aiRows.push({
          id: item.id,
          label: item.label,
          mode: `fallback (${(res && res.reason) || "unavailable"})`,
          score: scorePrediction(fallbackOut, item.expected, item.text)
        });
      }
    }
  }

  return {
    readyCount: readyCases.length,
    skippedTodoCount,
    rulesRows,
    rulesSummary: rulesRows.length ? summarizeScores(rulesRows) : null,
    aiRows,
    aiSummary: aiRows.length ? summarizeScores(aiRows) : null
  };
}

function printSummary(title, rows, summary) {
  console.log(`\n=== ${title} ===`);
  for (const r of rows) {
    const s = r.score;
    console.log(
      `[${r.id}] ${r.label}${r.mode ? ` (${r.mode})` : ""} | ` +
      `a) grounded=${s.verbatimConfirmed}/${s.confirmedTotal} verbatim, matched=${s.matchedConfirmed}/${s.expectedConfirmedTotal} | ` +
      `b) falseConf=${s.falseConfirmationCount} | ` +
      `c) gaps=${s.matchedUnclear + s.matchedMissing}/${s.expectedUnclearTotal + s.expectedMissingTotal}, unlabeledExtra=${s.extraUnlabeledGaps}`
    );
  }
  console.log(
    `Totals (${summary.caseCount} cases): ` +
    `verbatim=${summary.verbatimConfirmed}/${summary.confirmedTotal} (${summary.verbatimRate}), ` +
    `confirmedMatch=${summary.matchedConfirmed}/${summary.expectedConfirmedTotal} (${summary.confirmedRecallRate}), ` +
    `falseConfirmations=${summary.falseConfirmations}, ` +
    `gapMatch=${summary.totalGapsMatched}/${summary.totalGapsExpected} (${summary.gapRecallRate}), ` +
    `unlabeledExtraGaps=${summary.extraUnlabeledGaps}`
  );
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const raw = JSON.parse(fs.readFileSync(args.filePath, "utf8"));
  const cases = Array.isArray(raw) ? raw : (raw.requests || []);
  const report = await evaluateCases(cases, args);

  if (report.readyCount === 0) {
    console.log(
      `No labelled real requests found yet (${report.skippedTodoCount} [TODO] placeholder(s) in ${path.basename(args.filePath)}). ` +
      `Skipping evaluation — 0 fabricated metrics reported.`
    );
    if (args.strict) process.exitCode = 1;
    return;
  }

  if (report.skippedTodoCount > 0) {
    console.log(`Skipped ${report.skippedTodoCount} incomplete [TODO] entry(s).`);
  }
  if (report.rulesSummary) printSummary("Rule-Based Fallback", report.rulesRows, report.rulesSummary);
  if (report.aiSummary) printSummary(`Live AI Mode (${args.baseUrl})`, report.aiRows, report.aiSummary);
}

if (require.main === module) {
  main().catch(err => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = {
  isTodoEntry,
  scorePrediction,
  summarizeScores,
  evaluateCases
};
