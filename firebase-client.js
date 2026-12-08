/**
 * RepDuels — Server-backed API Client & Public Page Hydrator
 * Communicates strictly with /api/public, /api/waitlist, and /api/admin.
 * Zero Firebase keys or database URLs are exposed in client-side code.
 */

const ADMIN_SESSION_KEY = "repduels_admin_session";

/* -------------------------------------------------------------------------- */
/* Default Pricing Schema & Recommended RTDB Rules (Non-secret templates)     */
/* -------------------------------------------------------------------------- */

export const DEFAULT_PRICING_TIERS = {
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
};

export const RTDB_RULES_JSON = JSON.stringify(
  {
    rules: {
      waitlist: {
        ".read": "auth != null",
        ".write": "auth != null",
        $entryId: {
          ".write": "auth != null || (!data.exists() && newData.hasChildren(['email', 'status']))",
        },
      },
      leaderboard: {
        ".read": true,
        ".write": "auth != null",
      },
      pricing: {
        ".read": true,
        ".write": "auth != null",
      },
      stats: {
        ".read": true,
        ".write": "auth != null",
      },
    },
  },
  null,
  2
);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function normalizeLeaderboard(val) {
  if (!val || typeof val !== "object") return [];
  return Object.entries(val)
    .filter(([, item]) => item && typeof item === "object")
    .map(([id, item]) => ({
      id,
      initials: String(item.initials || item.name?.slice(0, 2) || "RD").toUpperCase().slice(0, 3),
      name: String(item.name || "Unknown Athlete"),
      city: String(item.city || "").toUpperCase(),
      winPct: Number(item.winPct) || 0,
      streak: Number(item.streak) || 0,
      reps: Number(item.reps) || 0,
    }))
    .sort((a, b) => b.reps - a.reps || b.winPct - a.winPct);
}

export function normalizeWaitlist(val) {
  if (!val || typeof val !== "object") return [];
  return Object.entries(val)
    .filter(([, item]) => item && typeof item === "object")
    .map(([id, item]) => ({
      id,
      email: String(item.email || ""),
      source: String(item.source || "app.html"),
      status: String(item.status || "pending"),
      createdAt: Number(item.createdAt) || 0,
      createdAtIso: String(item.createdAtIso || ""),
    }))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

async function apiJson(url, options = {}) {
  const resp = await fetch(url, options);
  let data = null;
  try {
    data = await resp.json();
  } catch {
    data = null;
  }
  if (!resp.ok || data?.ok === false) {
    const err = new Error(data?.error || `Request failed (${resp.status})`);
    err.status = resp.status;
    throw err;
  }
  return data;
}

function getStoredSession() {
  try {
    const raw = sessionStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.idToken && parsed?.email) return parsed;
  } catch {
    /* ignore storage errors */
  }
  return null;
}

function setStoredSession(session) {
  try {
    if (session) {
      sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    } else {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
  } catch {
    /* ignore storage errors */
  }
}

const authListeners = new Set();
function notifyAuthListeners(user) {
  authListeners.forEach((cb) => {
    try {
      cb(user);
    } catch {
      /* ignore */
    }
  });
}

async function adminApiCall(method, body = null, query = "") {
  const session = getStoredSession();
  if (!session?.idToken) {
    const err = new Error("Not authenticated.");
    err.status = 401;
    throw err;
  }

  const headers = {
    Authorization: `Bearer ${session.idToken}`,
  };
  const init = { method, headers };
  if (body !== null) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }

  try {
    return await apiJson(`/api/admin${query}`, init);
  } catch (err) {
    if (err.status === 401) {
      setStoredSession(null);
      notifyAuthListeners(null);
    }
    throw err;
  }
}

/* -------------------------------------------------------------------------- */
/* Public API Helpers                                                         */
/* -------------------------------------------------------------------------- */

let publicCachePromise = null;

export function fetchPublicData(force = false) {
  if (!publicCachePromise || force) {
    publicCachePromise = apiJson("/api/public").catch(() => null);
  }
  return publicCachePromise;
}

export function submitWaitlistInvite(email, source = "app.html") {
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return Promise.reject(new Error("Please enter a valid email address."));
  }
  return apiJson("/api/waitlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: cleanEmail, source }),
  });
}

export function subscribeLeaderboard(period, cb) {
  const safePeriod = period === "all" ? "all" : "week";
  let active = true;
  fetchPublicData().then((data) => {
    if (!active) return;
    const raw = data?.leaderboard?.[safePeriod] || null;
    cb(normalizeLeaderboard(raw), data ? null : new Error("API unavailable"));
  });
  return () => {
    active = false;
  };
}

export function subscribePricing(cb) {
  let active = true;
  fetchPublicData().then((data) => {
    if (!active) return;
    cb(data?.pricing || null, data ? null : new Error("API unavailable"));
  });
  return () => {
    active = false;
  };
}

export function subscribeStats(cb) {
  let active = true;
  fetchPublicData().then((data) => {
    if (!active) return;
    cb(data?.stats || null, data ? null : new Error("API unavailable"));
  });
  return () => {
    active = false;
  };
}

/* -------------------------------------------------------------------------- */
/* Admin Auth & Health Helpers                                                */
/* -------------------------------------------------------------------------- */

export async function checkAdminHealth() {
  try {
    const res = await apiJson("/api/admin?action=health");
    return { ok: true, configured: Boolean(res?.configured) };
  } catch (err) {
    return { ok: false, configured: false, error: err };
  }
}

export async function signInAdmin(email, password) {
  const data = await apiJson("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", email, password }),
  });
  const session = { idToken: data.idToken, email: data.email };
  setStoredSession(session);
  notifyAuthListeners({ email: session.email });
  return session;
}

export async function signOutAdmin() {
  setStoredSession(null);
  notifyAuthListeners(null);
}

export function onAdminAuth(cb) {
  authListeners.add(cb);
  const current = getStoredSession();
  cb(current ? { email: current.email } : null);
  return () => authListeners.delete(cb);
}

/* -------------------------------------------------------------------------- */
/* Admin CRUD Helpers                                                         */
/* -------------------------------------------------------------------------- */

export async function fetchAdminOverview() {
  const data = await adminApiCall("GET");
  return {
    waitlist: normalizeWaitlist(data.waitlist),
    leaderboard: {
      week: normalizeLeaderboard(data.leaderboard?.week),
      all: normalizeLeaderboard(data.leaderboard?.all),
    },
    pricing: data.pricing || null,
    stats: data.stats || null,
  };
}

export function updateWaitlistStatus(id, status) {
  return adminApiCall("POST", { action: "waitlist_status", id, status });
}

export function deleteWaitlistEntry(id) {
  return adminApiCall("POST", { action: "waitlist_delete", id });
}

export function saveLeaderboardEntry(period, id, entry) {
  return adminApiCall("POST", { action: "leaderboard_save", period, id, entry });
}

export function deleteLeaderboardEntry(period, id) {
  return adminApiCall("POST", { action: "leaderboard_delete", period, id });
}

export function savePricingTier(tierId, data) {
  return adminApiCall("POST", { action: "pricing_save", tierId, data });
}

export function saveStats(data) {
  return adminApiCall("POST", { action: "stats_save", data });
}

export function seedDefaultData() {
  return adminApiCall("POST", { action: "seed" });
}

/* -------------------------------------------------------------------------- */
/* Public Page Auto-Hydration                                                 */
/* -------------------------------------------------------------------------- */

function hydrateWaitlistForm() {
  const form = document.getElementById("signupForm");
  if (!form) return;
  form.dataset.firebaseHandled = "true";

  const input = document.getElementById("email");
  const note = document.getElementById("formNote");
  const submitBtn = form.querySelector('button[type="submit"]');
  if (!input || !note) return;

  const originalNote = note.textContent;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const value = input.value.trim();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    input.classList.toggle("invalid", !valid);
    if (!valid) {
      note.textContent = "That address doesn't look right. Mind checking it?";
      note.classList.remove("success");
      input.focus();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    note.classList.remove("success");
    note.textContent = "Locking in your spot...";

    try {
      await submitWaitlistInvite(value, "app.html");
      note.textContent = "You're on the list. We'll find you a rival.";
      note.classList.add("success");
      form.reset();
    } catch (err) {
      note.textContent = err?.message || "Could not reach the arena right now. Please try again.";
      note.classList.remove("success");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  input.addEventListener("input", () => {
    input.classList.remove("invalid");
    if (!note.classList.contains("success")) {
      note.textContent = originalNote;
    }
  });
}

function hydrateLeaderboardPage(leaderboardData) {
  const board = document.querySelector(".board-full");
  if (!board || !leaderboardData) return;

  const getActivePeriod = () => {
    const activeTab = document.querySelector(".tab.active");
    return activeTab?.dataset?.tab === "all" ? "all" : "week";
  };

  ["week", "all"].forEach((period) => {
    const rows = normalizeLeaderboard(leaderboardData[period]);
    if (!rows.length) return; // Keep static HTML fallback

    const activePeriod = getActivePeriod();
    board.querySelectorAll(`.board-row[data-period="${period}"]`).forEach((el) => el.remove());

    const frag = document.createDocumentFragment();
    rows.forEach((row, idx) => {
      const rankNum = String(idx + 1).padStart(2, "0");
      const rankClass = idx === 0 ? "first" : idx === 1 ? "second" : idx === 2 ? "third" : "";
      const div = document.createElement("div");
      div.className = "board-row";
      div.dataset.period = period;
      div.hidden = period !== activePeriod;
      div.innerHTML =
        `<span class="rank ${rankClass}">${rankNum}</span>` +
        `<span class="who"><b>${escapeHtml(row.initials)}</b>${escapeHtml(row.name)} <small>${escapeHtml(row.city)}</small></span>` +
        `<span class="mono">${escapeHtml(row.winPct)}%</span>` +
        `<span class="mono">${escapeHtml(row.streak)}</span>` +
        `<span class="num">${Number(row.reps).toLocaleString("en-US")}</span>`;
      frag.appendChild(div);
    });
    board.appendChild(frag);
  });

  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const period = tab.dataset.tab === "all" ? "all" : "week";
      board.querySelectorAll(".board-row").forEach((row) => {
        row.hidden = row.dataset.period !== period;
      });
    });
  });
}

function hydratePricingPage(pricing) {
  const grid = document.querySelector(".price-grid");
  if (!grid || !pricing) return;

  const tierKeys = ["free", "weekly", "monthly", "annual", "duelpass"];
  const cards = Array.from(grid.querySelectorAll(".price-card"));
  if (!cards.length) return;

  tierKeys.forEach((key, index) => {
    const tier = pricing[key];
    const card = cards[index];
    if (!tier || !card) return;

    const tagEl = card.querySelector(".price-tag");
    const forEl = card.querySelector(".price-for");
    const currEl = card.querySelector(".price .currency");
    const amtEl = card.querySelector(".price .amount");
    const periodEl = card.querySelector(".price small");
    const subEl = card.querySelector(".price .price-sub");
    const listEl = card.querySelector("ul");

    if (tagEl && tier.tag) tagEl.textContent = tier.tag;
    if (forEl && tier.forLine) forEl.textContent = tier.forLine;
    if (currEl && tier.currency) currEl.textContent = tier.currency;
    if (amtEl && tier.amount !== undefined) amtEl.textContent = String(tier.amount);
    if (periodEl && tier.period) periodEl.textContent = tier.period;
    if (subEl && tier.subPrice !== undefined) subEl.textContent = tier.subPrice;
    if (listEl && Array.isArray(tier.features) && tier.features.length) {
      listEl.innerHTML = tier.features.map((f) => `<li>${escapeHtml(f)}</li>`).join("");
    }
  });
}

function hydrateTicker(stats) {
  const tracks = document.querySelectorAll(".ticker-track");
  if (!tracks.length || !stats?.tickerText) return;

  const parts = String(stats.tickerText)
    .split("✦")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!parts.length) return;

  const html = parts.map((p) => `${escapeHtml(p)} <i>✦</i>`).join(" ") + "&nbsp;";
  tracks.forEach((track) => {
    track.querySelectorAll("span").forEach((span) => {
      span.innerHTML = html;
    });
  });
}

async function initPublicHydration() {
  if (document.getElementById("adminConsole")) return;
  hydrateWaitlistForm();

  const data = await fetchPublicData();
  if (!data) return;
  hydrateLeaderboardPage(data.leaderboard);
  hydratePricingPage(data.pricing);
  hydrateTicker(data.stats);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPublicHydration);
} else {
  initPublicHydration();
}
