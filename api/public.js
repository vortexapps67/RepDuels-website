const { getEnv, sendJson, rtdbFetch } = require("./_firebase");

module.exports = async (req, res) => {
  if (req.method !== "GET") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  const env = getEnv();
  if (!env.databaseUrl) {
    return sendJson(res, 503, { ok: false, error: "Database URL not configured" });
  }

  try {
    const [statsRes, leaderboardRes, pricingRes, annRes, controlsRes] = await Promise.allSettled([
      rtdbFetch("stats"),
      rtdbFetch("leaderboard"),
      rtdbFetch("pricing"),
      rtdbFetch("announcement"),
      rtdbFetch("controls"),
    ]);

    return sendJson(res, 200, {
      ok: true,
      stats: statsRes.status === "fulfilled" ? statsRes.value : null,
      leaderboard: leaderboardRes.status === "fulfilled" ? leaderboardRes.value : null,
      pricing: pricingRes.status === "fulfilled" ? pricingRes.value : null,
      announcement: annRes.status === "fulfilled" ? annRes.value : null,
      controls: controlsRes.status === "fulfilled" ? controlsRes.value : null,
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, {
      ok: false,
      error: err.message || "Failed to load public data",
    });
  }
};
