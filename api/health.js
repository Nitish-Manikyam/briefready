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

  const url = new URL(req.url || "/", "http://localhost");
  const wantProbe = url.searchParams.get("probe") === "ai";
  const payload = {
    ok: true,
    service: "briefready",
    aiConfigured,
    timestamp: new Date().toISOString()
  };

  if (wantProbe && aiConfigured) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const models = await _internal.discoverFlashModels(apiKey, controller.signal);
      payload.probe = {
        reachable: models.length > 0,
        flashModels: models.slice(0, 6)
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
