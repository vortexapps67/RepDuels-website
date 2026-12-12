const { getEnv, sendJson, readJsonBody, rtdbFetch } = require("./_firebase");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  const env = getEnv();
  if (!env.databaseUrl) {
    return sendJson(res, 503, { ok: false, error: "Database URL not configured" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
  }

  const email = String(body?.email || "").trim().toLowerCase();
  const source = String(body?.source || "app.html").trim().slice(0, 64);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return sendJson(res, 400, { ok: false, error: "Please enter a valid email address." });
  }

  try {
    const result = await rtdbFetch("waitlist", {
      method: "POST",
      body: {
        email,
        source,
        status: "pending",
        createdAt: Date.now(),
        createdAtIso: new Date().toISOString(),
      },
    });
    return sendJson(res, 201, { ok: true, id: result?.name || null });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || "Failed to submit waitlist invite",
    });
  }
};
