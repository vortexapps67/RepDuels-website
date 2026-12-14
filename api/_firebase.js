/**
 * Shared server-side Firebase REST helpers for Vercel Serverless Functions.
 * Zero npm dependencies; uses Node 20+ built-in fetch and process.env.
 */

function getEnv() {
  const apiKey = String(process.env.FIREBASE_API_KEY || "").trim();
  const databaseUrl = String(process.env.FIREBASE_DATABASE_URL || "").trim().replace(/\/+$/, "");
  const databaseSecret = String(process.env.FIREBASE_DATABASE_SECRET || "").trim();
  const adminEmails = String(
    process.env.ADMIN_EMAILS ||
      "akshanshsinha890@gmail.com,ctrlquest18@gmail.com,aaravgaming006@gmail.com"
  )
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  return { apiKey, databaseUrl, databaseSecret, adminEmails };
}

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string") {
    return req.body ? JSON.parse(req.body) : {};
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

async function rtdbFetch(path, { method = "GET", body, authToken } = {}) {
  const env = getEnv();
  if (!env.databaseUrl) {
    const err = new Error("FIREBASE_DATABASE_URL is not configured.");
    err.statusCode = 503;
    throw err;
  }

  const cleanPath = String(path || "").replace(/^\/+|\/+$/g, "");
  const token = authToken || env.databaseSecret || "";
  const qs = token ? `?auth=${encodeURIComponent(token)}` : "";
  const url = `${env.databaseUrl}/${cleanPath ? `${cleanPath}.json` : ".json"}${qs}`;

  const init = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (body !== undefined) {
    init.body = JSON.stringify(body);
  }

  const resp = await fetch(url, init);
  const text = await resp.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!resp.ok) {
    const msg = data?.error || `RTDB request failed (${resp.status})`;
    const err = new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
    err.statusCode = resp.status;
    throw err;
  }

  return data;
}

async function verifyUserToken(idToken) {
  const env = getEnv();
  if (!env.apiKey) {
    const err = new Error("FIREBASE_API_KEY is not configured.");
    err.statusCode = 503;
    throw err;
  }
  if (!idToken) {
    const err = new Error("Missing Bearer token.");
    err.statusCode = 401;
    throw err;
  }

  const resp = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(env.apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    }
  );
  const data = await resp.json();
  if (!resp.ok || !Array.isArray(data?.users) || !data.users.length) {
    const err = new Error(data?.error?.message || "Invalid or expired session.");
    err.statusCode = 401;
    throw err;
  }

  const user = data.users[0];
  return {
    uid: user.localId,
    email: user.email || "",
    displayName: user.displayName || "",
    emailVerified: Boolean(user.emailVerified),
  };
}

async function verifyAdminToken(idToken) {
  const env = getEnv();
  const user = await verifyUserToken(idToken);
  const email = String(user.email || "").toLowerCase();
  if (env.adminEmails.length > 0 && !env.adminEmails.includes(email)) {
    const err = new Error("Account is not in ADMIN_EMAILS allowlist.");
    err.statusCode = 403;
    throw err;
  }

  return { uid: user.uid, email: user.email || "" };
}

const DEFAULT_SEED_DATA = {
  stats: {
    season: "01",
    athletesCount: "12,483",
    repsLogged: "48,920",
    betaWave: "WAVE 03",
    tickerText:
      "SEASON 01 ✦ 48,920 REPS LOGGED ✦ NO HALF REPS ✦ NEW DUELS EVERY MINUTE ✦ FIND A RIVAL ✦ PUSHUP DUELS",
  },
  pricing: {
    free: {
      order: 1,
      tag: "FREE TIER",
      forLine: "Best for: Casual challengers.",
      currency: "₹",
      amount: "0",
      period: "/ month",
      subPrice: "",
      ctaLabel: "Start free",
      featured: false,
      features: [
        "3 live duels per day",
        "Standard matchmaking",
        "Public India & global leaderboards",
        "Basic rep & streak stats",
      ],
    },
    weekly: {
      order: 2,
      tag: "WEEKLY STARTER",
      forLine: "Best for: Weekend challenges & testing.",
      currency: "₹",
      amount: "49",
      period: "/ week",
      subPrice: "",
      ctaLabel: "Get Weekly Starter",
      featured: false,
      features: [
        "7 days of unlimited duels",
        "Private friend rooms",
        "Great low-friction impulse buy via UPI",
      ],
    },
    monthly: {
      order: 3,
      tag: "MONTHLY PRO",
      forLine: "Best for: Regular competitors.",
      currency: "₹",
      amount: "149 – ₹199",
      period: "/ mo",
      subPrice: "",
      ctaLabel: "Get Monthly Pro",
      featured: false,
      features: [
        "Unlimited live pushup duels",
        "Custom private rooms (duel friends directly)",
        "AI form check & rep-tracking verification",
        "Priority matchmaking & streak freezes",
      ],
    },
    annual: {
      order: 4,
      tag: "ANNUAL PRO",
      forLine: "Best for: Serious athletes.",
      currency: "₹",
      amount: "999 – ₹1,299",
      period: "/ yr",
      subPrice: "~₹83–₹108/mo",
      ctaLabel: "Start 7-day free trial",
      featured: true,
      badge: "MOST POPULAR",
      features: [
        "Save ~45% over monthly",
        "Everything in Monthly Pro",
        "Full training history & AI analytics",
        "Private tournaments & exclusive badges",
        "7-day free trial",
      ],
    },
    duelpass: {
      order: 5,
      tag: "DUEL PASS / LIFETIME",
      forLine: "Best for: Power users & early adopters.",
      currency: "₹",
      amount: "2,499",
      period: "/ one-time",
      subPrice: "",
      ctaLabel: "Get Duel Pass",
      featured: false,
      features: [
        "Lifetime access to all Pro features",
        '"Founding Dueller" profile halo & badge',
      ],
    },
  },
  leaderboard: {
    week: {
      "wk-01": { initials: "AR", name: "Alex Rivera", city: "TOKYO", winPct: 92, streak: 14, reps: 1284 },
      "wk-02": { initials: "JD", name: "Jordan Lee", city: "AUSTIN", winPct: 88, streak: 9, reps: 1196 },
      "wk-03": { initials: "MK", name: "Marcus Kane", city: "LONDON", winPct: 85, streak: 21, reps: 1140 },
      "wk-04": { initials: "NP", name: "Nina Park", city: "SEOUL", winPct: 82, streak: 6, reps: 1088 },
      "wk-05": { initials: "SO", name: "Sam Okafor", city: "LAGOS", winPct: 79, streak: 11, reps: 1042 },
      "wk-06": { initials: "LT", name: "Lena Torres", city: "MADRID", winPct: 77, streak: 4, reps: 998 },
      "wk-07": { initials: "DH", name: "Dev Hart", city: "TORONTO", winPct: 74, streak: 8, reps: 954 },
      "wk-08": { initials: "YW", name: "Yuki Watanabe", city: "OSAKA", winPct: 71, streak: 3, reps: 911 },
    },
    all: {
      "all-01": { initials: "MK", name: "Marcus Kane", city: "LONDON", winPct: 94, streak: 21, reps: 48920 },
      "all-02": { initials: "AR", name: "Alex Rivera", city: "TOKYO", winPct: 91, streak: 14, reps: 46315 },
      "all-03": { initials: "NP", name: "Nina Park", city: "SEOUL", winPct: 89, streak: 6, reps: 44870 },
      "all-04": { initials: "JD", name: "Jordan Lee", city: "AUSTIN", winPct: 86, streak: 9, reps: 42560 },
      "all-05": { initials: "SO", name: "Sam Okafor", city: "LAGOS", winPct: 83, streak: 11, reps: 40105 },
      "all-06": { initials: "LT", name: "Lena Torres", city: "MADRID", winPct: 80, streak: 4, reps: 37440 },
      "all-07": { initials: "DH", name: "Dev Hart", city: "TORONTO", winPct: 78, streak: 8, reps: 35802 },
      "all-08": { initials: "YW", name: "Yuki Watanabe", city: "OSAKA", winPct: 75, streak: 3, reps: 33190 },
    },
  },
  duels: {
    "duel-01": {
      playerA: "Alex Rivera",
      playerB: "Marcus Kane",
      city: "TOKYO / LONDON",
      targetReps: 50,
      durationSec: 90,
      status: "live",
      verified: true,
      updatedAt: 1765170000000,
    },
    "duel-02": {
      playerA: "Nina Park",
      playerB: "Jordan Lee",
      city: "SEOUL / AUSTIN",
      targetReps: 60,
      durationSec: 120,
      status: "scheduled",
      verified: true,
      updatedAt: 1765169000000,
    },
    "duel-03": {
      playerA: "Dev Hart",
      playerB: "Sam Okafor",
      city: "TORONTO / LAGOS",
      targetReps: 50,
      durationSec: 90,
      status: "completed",
      verified: true,
      updatedAt: 1765168000000,
    },
  },
  flags: {
    "flag-01": {
      athlete: "Guest #409",
      duelId: "duel-904",
      reason: "partial-depth",
      severity: "medium",
      status: "open",
      notes: "Elbow angle did not break 90 deg on reps 31-34.",
      createdAt: 1765170000000,
    },
    "flag-02": {
      athlete: "Rival #118",
      duelId: "duel-882",
      reason: "frame-drop",
      severity: "low",
      status: "cleared",
      notes: "Temporary 2s camera stutter; verified clean on replay.",
      createdAt: 1765165000000,
    },
  },
  announcement: {
    enabled: false,
    tone: "accent",
    badge: "WAVE 03",
    message: "Season 01 India & Global beta invites are rolling out now.",
    ctaLabel: "Join Waitlist",
    ctaHref: "app.html",
  },
  controls: {
    waitlistOpen: true,
    duelsLive: true,
    upiPaymentsEnabled: true,
    aiFormCheckStrict: true,
  },
};

module.exports = {
  getEnv,
  sendJson,
  readJsonBody,
  rtdbFetch,
  verifyUserToken,
  verifyAdminToken,
  DEFAULT_SEED_DATA,
};
