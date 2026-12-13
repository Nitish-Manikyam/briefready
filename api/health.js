"use strict";

const crypto = require("crypto");
const { _internal } = require("./analyze");

function isValidProbeKey(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string") return false;
  const p = provided.trim();
  const e = expected.trim();
  if (!p || !e) return false;
  const a = Buffer.from(p, "utf8");
  const b = Buffer.from(e, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim();
  const aiConfigured = Boolean(apiKey);
  const expectedProbeKey = process.env.HEALTH_PROBE_KEY && process.env.HEALTH_PROBE_KEY.trim();

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "HEAD") {
    res.end();
    return;
  }

  let wantProbe = false;
  let providedKey = "";
  try {
    const url = new URL(req.url || "/", "http://localhost");
    wantProbe = url.searchParams.get("probe") === "ai";
    providedKey = url.searchParams.get("key") || "";
  } catch {}

  if (!providedKey && req.headers && typeof req.headers["x-health-probe-key"] === "string") {
    providedKey = req.headers["x-health-probe-key"];
  }

  const payload = {
    ok: true,
    service: "briefready",
    aiConfigured,
    timestamp: new Date().toISOString()
  };

  const probeAuthorized = Boolean(expectedProbeKey) && isValidProbeKey(providedKey, expectedProbeKey);

  if (wantProbe && probeAuthorized && aiConfigured) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const probeText = "Need a 2-page static website by 20 January for $500.";
    try {
      const models = await _internal.discoverFlashModels(apiKey, controller.signal);
      const testModel = (process.env.GEMINI_MODEL && process.env.GEMINI_MODEL.trim()) || models[0] || _internal.DEFAULT_MODEL;
      const t0 = Date.now();
      let genDiag;
      try {
        let parsed;
        try {
          parsed = await _internal.callGeminiModel({
            apiKey,
            model: testModel,
            text: probeText,
            signal: controller.signal
          });
        } catch (err) {
          if (err && err.status === 400) {
            parsed = await _internal.callGeminiModel({
              apiKey,
              model: testModel,
              text: probeText,
              signal: controller.signal,
              useThinkingConfig: false
            });
          } else {
            throw err;
          }
        }
        const verified = _internal.verifyAnalysis(parsed, probeText);
        genDiag = {
          model: testModel,
          ms: Date.now() - t0,
          ok: verified.ok,
          reason: verified.ok ? "verified" : verified.reason
        };
      } catch (err) {
        genDiag = {
          model: testModel,
          ms: Date.now() - t0,
          ok: false,
          status: err && err.status ? err.status : null,
          error: err && err.message ? err.message : "unknown",
          apiError: err && err.apiError ? err.apiError : undefined
        };
      }

      payload.probe = {
        reachable: models.length > 0,
        flashModels: models.slice(0, 8),
        generateTest: genDiag
      };
    } catch (err) {
      payload.probe = {
        reachable: false,
        error: err && err.name === "AbortError" ? "timeout" : "probe_failed"
      };
    } finally {
      clearTimeout(timer);
    }
  }

  res.end(JSON.stringify(payload));
};
