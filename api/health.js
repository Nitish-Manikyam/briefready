"use strict";

const { _internal } = require("./analyze");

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

  res.statusCode = 200;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "HEAD") {
    res.end();
    return;
  }

  let wantProbe = false;
  try {
    const url = new URL(req.url || "/", "http://localhost");
    wantProbe = url.searchParams.get("probe") === "ai";
  } catch {}

  const payload = {
    ok: true,
    service: "briefready",
    aiConfigured,
    timestamp: new Date().toISOString()
  };

  if (wantProbe && aiConfigured) {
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
