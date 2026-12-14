const { getEnv, sendJson, rtdbFetch, verifyUserToken } = require("./_firebase");

const WEB_APP_URL = "https://app.repduels.octadevs.fun/";
const STATUS_PRIORITY = { active: 3, invited: 2, pending: 1 };

function getBearerToken(req) {
  const header = String(req.headers?.authorization || req.headers?.Authorization || "");
  if (!header.toLowerCase().startsWith("bearer ")) return "";
  return header.slice(7).trim();
}

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  const env = getEnv();
  if (!env.databaseUrl) {
    return sendJson(res, 503, { ok: false, error: "Database URL not configured" });
  }

  const idToken = getBearerToken(req);
  let user;
  try {
    user = await verifyUserToken(idToken);
  } catch (err) {
    return sendJson(res, err.statusCode || 401, {
      ok: false,
      error: err.message || "Unauthorized",
    });
  }

  const email = String(user.email || "").trim().toLowerCase();
  if (!email) {
    return sendJson(res, 400, { ok: false, error: "Signed-in account has no email address." });
  }

  try {
    const dbAuth = env.databaseSecret || idToken;
    const waitlist = (await rtdbFetch("waitlist", { authToken: dbAuth })) || {};

    const matches = Object.entries(waitlist)
      .filter(([, entry]) => entry && typeof entry === "object" && String(entry.email || "").trim().toLowerCase() === email)
      .map(([id, entry]) => ({
        id,
        status: String(entry.status || "pending").toLowerCase(),
        createdAt: Number(entry.createdAt) || 0,
        updatedAt: Number(entry.updatedAt) || 0,
      }))
      .sort((a, b) => {
        const pDiff = (STATUS_PRIORITY[b.status] || 0) - (STATUS_PRIORITY[a.status] || 0);
        if (pDiff !== 0) return pDiff;
        return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
      });

    if (!matches.length) {
      return sendJson(res, 200, {
        ok: true,
        email: user.email,
        found: false,
        status: "not_applied",
        accepted: false,
        webAppUrl: WEB_APP_URL,
      });
    }

    const best = matches[0];
    const accepted = best.status === "invited" || best.status === "active";

    return sendJson(res, 200, {
      ok: true,
      email: user.email,
      found: true,
      status: best.status,
      accepted,
      appliedAt: best.createdAt || null,
      updatedAt: best.updatedAt || null,
      webAppUrl: WEB_APP_URL,
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || "Failed to check beta application status",
    });
  }
};
