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
      const [waitlist, leaderboard, pricing, stats, duels, flags, announcement, controls] = await Promise.all([
        rtdbFetch("waitlist", { authToken: dbAuth }),
        rtdbFetch("leaderboard", { authToken: dbAuth }),
        rtdbFetch("pricing", { authToken: dbAuth }),
        rtdbFetch("stats", { authToken: dbAuth }),
        rtdbFetch("duels", { authToken: dbAuth }),
        rtdbFetch("flags", { authToken: dbAuth }),
        rtdbFetch("announcement", { authToken: dbAuth }),
        rtdbFetch("controls", { authToken: dbAuth }),
      ]);
      return sendJson(res, 200, {
        ok: true,
        user: adminUser,
        waitlist: waitlist || {},
        leaderboard: leaderboard || {},
        pricing: pricing || {},
        stats: stats || {},
        duels: duels || {},
        flags: flags || {},
        announcement: announcement || null,
        controls: controls || null,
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

      if (action === "waitlist_bulk_invite") {
        const current = (await rtdbFetch("waitlist", { authToken: dbAuth })) || {};
        const patch = {};
        let updated = 0;
        for (const [id, entry] of Object.entries(current)) {
          if (entry && entry.status === "pending") {
            patch[`${id}/status`] = "invited";
            patch[`${id}/updatedAt`] = Date.now();
            updated += 1;
          }
        }
        if (updated > 0) {
          await rtdbFetch("waitlist", { method: "PATCH", body: patch, authToken: dbAuth });
        }
        return sendJson(res, 200, { ok: true, updated });
      }

      if (action === "waitlist_add") {
        const email = String(body?.email || "").trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          return sendJson(res, 400, { ok: false, error: "Valid email is required." });
        }
        const created = await rtdbFetch("waitlist", {
          method: "POST",
          body: {
            email,
            source: "admin",
            status: "pending",
            createdAt: Date.now(),
            createdAtIso: new Date().toISOString(),
          },
          authToken: dbAuth,
        });
        return sendJson(res, 201, { ok: true, id: created?.name || null });
      }

      if (action === "waitlist_delete") {
        const id = String(body?.id || "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "Missing entry id" });
        await rtdbFetch(`waitlist/${id}`, { method: "DELETE", authToken: dbAuth });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "duel_save") {
        const id = String(body?.id || "").trim();
        const d = body?.duel || {};
        const allowedStatuses = ["live", "scheduled", "completed", "flagged"];
        const payload = {
          playerA: String(d.playerA || "").trim(),
          playerB: String(d.playerB || "").trim(),
          city: String(d.city || "").trim().toUpperCase(),
          targetReps: Math.max(1, Number(d.targetReps) || 50),
          durationSec: Math.max(10, Number(d.durationSec) || 90),
          status: allowedStatuses.includes(d.status) ? d.status : "scheduled",
          verified: Boolean(d.verified),
          updatedAt: Date.now(),
        };
        if (!payload.playerA || !payload.playerB) {
          return sendJson(res, 400, { ok: false, error: "Both Player A and Player B are required." });
        }
        if (id) {
          await rtdbFetch(`duels/${id}`, { method: "PUT", body: payload, authToken: dbAuth });
          return sendJson(res, 200, { ok: true, id });
        }
        const created = await rtdbFetch("duels", { method: "POST", body: payload, authToken: dbAuth });
        return sendJson(res, 201, { ok: true, id: created?.name || null });
      }

      if (action === "duel_delete") {
        const id = String(body?.id || "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "Missing duel id" });
        await rtdbFetch(`duels/${id}`, { method: "DELETE", authToken: dbAuth });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "flag_save") {
        const id = String(body?.id || "").trim();
        const f = body?.flag || {};
        const allowedReasons = ["partial-depth", "frame-drop", "multi-person", "timing-drift"];
        const allowedSeverities = ["low", "medium", "high"];
        const allowedStatuses = ["open", "cleared", "disqualified"];
        const payload = {
          athlete: String(f.athlete || "").trim(),
          duelId: String(f.duelId || "").trim(),
          reason: allowedReasons.includes(f.reason) ? f.reason : "partial-depth",
          severity: allowedSeverities.includes(f.severity) ? f.severity : "medium",
          status: allowedStatuses.includes(f.status) ? f.status : "open",
          notes: String(f.notes || "").trim(),
          createdAt: Number(f.createdAt) || Date.now(),
        };
        if (!payload.athlete) {
          return sendJson(res, 400, { ok: false, error: "Athlete name is required." });
        }
        if (id) {
          await rtdbFetch(`flags/${id}`, { method: "PUT", body: payload, authToken: dbAuth });
          return sendJson(res, 200, { ok: true, id });
        }
        const created = await rtdbFetch("flags", { method: "POST", body: payload, authToken: dbAuth });
        return sendJson(res, 201, { ok: true, id: created?.name || null });
      }

      if (action === "flag_status") {
        const id = String(body?.id || "").trim();
        const allowedStatuses = ["open", "cleared", "disqualified"];
        const status = allowedStatuses.includes(body?.status) ? body.status : "open";
        if (!id) return sendJson(res, 400, { ok: false, error: "Missing flag id" });
        await rtdbFetch(`flags/${id}`, {
          method: "PATCH",
          body: { status, updatedAt: Date.now() },
          authToken: dbAuth,
        });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "flag_delete") {
        const id = String(body?.id || "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "Missing flag id" });
        await rtdbFetch(`flags/${id}`, { method: "DELETE", authToken: dbAuth });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "announcement_save") {
        const a = body?.data || {};
        const allowedTones = ["accent", "dark", "warning"];
        const payload = {
          enabled: Boolean(a.enabled),
          tone: allowedTones.includes(a.tone) ? a.tone : "accent",
          badge: String(a.badge || "").trim(),
          message: String(a.message || "").trim(),
          ctaLabel: String(a.ctaLabel || "").trim(),
          ctaHref: String(a.ctaHref || "").trim(),
          updatedAt: Date.now(),
        };
        await rtdbFetch("announcement", { method: "PUT", body: payload, authToken: dbAuth });
        return sendJson(res, 200, { ok: true });
      }

      if (action === "controls_save") {
        const c = body?.data || {};
        const payload = {
          waitlistOpen: Boolean(c.waitlistOpen),
          duelsLive: Boolean(c.duelsLive),
          upiPaymentsEnabled: Boolean(c.upiPaymentsEnabled),
          aiFormCheckStrict: Boolean(c.aiFormCheckStrict),
          updatedAt: Date.now(),
        };
        await rtdbFetch("controls", { method: "PUT", body: payload, authToken: dbAuth });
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
