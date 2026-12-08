const {
  getEnv,
  sendJson,
  readJsonBody,
  rtdbFetch,
  verifyAdminToken,
  DEFAULT_SEED_DATA,
} = require("./_firebase");

function getBearerToken(req) {
  const header = String(req.headers?.authorization || req.headers?.Authorization || "");
  if (!header.toLowerCase().startsWith("bearer ")) return "";
  return header.slice(7).trim();
}

module.exports = async (req, res) => {
  const env = getEnv();
  const urlObj = new URL(req.url || "/api/admin", "http://localhost");
  const queryAction = urlObj.searchParams.get("action") || "";

  if (req.method === "GET" && queryAction === "health") {
    return sendJson(res, 200, {
      ok: true,
      configured: Boolean(env.apiKey && env.databaseUrl),
    });
  }

  let body = {};
  if (req.method !== "GET" && req.method !== "HEAD") {
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
    }
  }

  const action = String(body?.action || queryAction || "").trim();

  // Server-side Firebase Auth email/password login
  if (req.method === "POST" && action === "login") {
    if (!env.apiKey) {
      return sendJson(res, 503, { ok: false, error: "FIREBASE_API_KEY is not configured." });
    }
    const email = String(body?.email || "").trim();
    const password = String(body?.password || "");
    if (!email || !password) {
      return sendJson(res, 400, { ok: false, error: "Email and password are required." });
    }

    if (env.adminEmails.length > 0 && !env.adminEmails.includes(email.toLowerCase())) {
      return sendJson(res, 403, { ok: false, error: "Account is not authorized for admin access." });
    }

    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(env.apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password, returnSecureToken: true }),
        }
      );
      const data = await resp.json();
      if (!resp.ok) {
        const code = data?.error?.message || "LOGIN_FAILED";
        const friendly =
          code === "INVALID_LOGIN_CREDENTIALS" || code === "INVALID_PASSWORD" || code === "EMAIL_NOT_FOUND"
            ? "Invalid email or password."
            : code;
        return sendJson(res, 401, { ok: false, error: friendly });
      }
      return sendJson(res, 200, {
        ok: true,
        idToken: data.idToken,
        email: data.email,
        expiresIn: Number(data.expiresIn) || 3600,
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message || "Authentication error" });
    }
  }

  // All remaining operations require a verified Firebase ID token
  const idToken = getBearerToken(req);
  let adminUser;
  try {
    adminUser = await verifyAdminToken(idToken);
  } catch (err) {
    return sendJson(res, err.statusCode || 401, { ok: false, error: err.message || "Unauthorized" });
  }

  const dbAuth = env.databaseSecret || idToken;

  try {
    if (req.method === "GET") {
      const [waitlist, leaderboard, pricing, stats] = await Promise.all([
        rtdbFetch("waitlist", { authToken: dbAuth }),
        rtdbFetch("leaderboard", { authToken: dbAuth }),
        rtdbFetch("pricing", { authToken: dbAuth }),
        rtdbFetch("stats", { authToken: dbAuth }),
      ]);
      return sendJson(res, 200, {
        ok: true,
        user: adminUser,
        waitlist: waitlist || {},
        leaderboard: leaderboard || {},
        pricing: pricing || {},
        stats: stats || {},
      });
    }

    if (req.method === "POST") {
      if (action === "waitlist_status") {
        const id = String(body?.id || "").trim();
        const allowed = ["pending", "invited", "active"];
        const status = allowed.includes(body?.status) ? body.status : "pending";
        if (!id) return sendJson(res, 400, { ok: false, error: "Missing entry id" });
        await rtdbFetch(`waitlist/${id}`, {
          method: "PATCH",
          body: { status, updatedAt: Date.now() },
          authToken: dbAuth,
        });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "waitlist_delete") {
        const id = String(body?.id || "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "Missing entry id" });
        await rtdbFetch(`waitlist/${id}`, { method: "DELETE", authToken: dbAuth });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "leaderboard_save") {
        const period = body?.period === "all" ? "all" : "week";
        const id = String(body?.id || "").trim();
        const entry = body?.entry || {};
        const payload = {
          initials: String(entry.initials || "RD").toUpperCase().slice(0, 3),
          name: String(entry.name || "").trim(),
          city: String(entry.city || "").trim().toUpperCase(),
          winPct: Math.max(0, Math.min(100, Number(entry.winPct) || 0)),
          streak: Math.max(0, Number(entry.streak) || 0),
          reps: Math.max(0, Number(entry.reps) || 0),
          updatedAt: Date.now(),
        };
        if (!payload.name) return sendJson(res, 400, { ok: false, error: "Athlete name is required" });
        if (id) {
          await rtdbFetch(`leaderboard/${period}/${id}`, {
            method: "PUT",
            body: payload,
            authToken: dbAuth,
          });
          return sendJson(res, 200, { ok: true, id });
        }
        const created = await rtdbFetch(`leaderboard/${period}`, {
          method: "POST",
          body: payload,
          authToken: dbAuth,
        });
        return sendJson(res, 201, { ok: true, id: created?.name || null });
      }

      if (action === "leaderboard_delete") {
        const period = body?.period === "all" ? "all" : "week";
        const id = String(body?.id || "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "Missing entry id" });
        await rtdbFetch(`leaderboard/${period}/${id}`, { method: "DELETE", authToken: dbAuth });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "pricing_save") {
        const tierId = String(body?.tierId || "").trim();
        if (!tierId) return sendJson(res, 400, { ok: false, error: "Missing tierId" });
        await rtdbFetch(`pricing/${tierId}`, {
          method: "PUT",
          body: body?.data || {},
          authToken: dbAuth,
        });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "stats_save") {
        await rtdbFetch("stats", {
          method: "PATCH",
          body: body?.data || {},
          authToken: dbAuth,
        });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "seed") {
        await rtdbFetch("", {
          method: "PATCH",
          body: DEFAULT_SEED_DATA,
          authToken: dbAuth,
        });
        return sendJson(res, 200, { ok: true });
      }
    }

    return sendJson(res, 400, { ok: false, error: "Unknown action or method" });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || "Admin operation failed",
    });
  }
};
