/**
 * RepDuels — Firebase Client SDK Wrapper
 * Handles user auth (email/password + Google), waitlist, and public data hydration.
 * All Firebase config loaded from environment via Vercel edge functions.
 */

const ADMIN_SESSION_KEY = "repduels_admin_session";
const USER_SESSION_KEY = "repduels_user_session";

/* -------------------------------------------------------------------------- */
/* Default Pricing Schema (fallback)                                           */
/* -------------------------------------------------------------------------- */

export const DEFAULT_PRICING_TIERS = {
  free: { order: 1, tag: "FREE TIER", forLine: "Best for: Casual challengers.", currency: "₹", amount: "0", period: "/ month", subPrice: "", ctaLabel: "Start free", featured: false, features: ["3 live duels per day", "Standard matchmaking", "Public India & global leaderboards", "Basic rep & streak stats"] },
  weekly: { order: 2, tag: "WEEKLY STARTER", forLine: "Best for: Weekend challenges & testing.", currency: "₹", amount: "49", period: "/ week", subPrice: "", ctaLabel: "Get Weekly Starter", featured: false, features: ["7 days of unlimited duels", "Private friend rooms", "Great low-friction impulse buy via UPI"] },
  monthly: { order: 3, tag: "MONTHLY PRO", forLine: "Best for: Regular competitors.", currency: "₹", amount: "149 – ₹199", period: "/ mo", subPrice: "", ctaLabel: "Get Monthly Pro", featured: false, features: ["Unlimited live pushup duels", "Custom private rooms (duel friends directly)", "AI form check & rep-tracking verification", "Priority matchmaking & streak freezes"] },
  annual: { order: 4, tag: "ANNUAL PRO", forLine: "Best for: Serious athletes.", currency: "₹", amount: "999 – ₹1,299", period: "/ yr", subPrice: "~₹83–₹108/mo", ctaLabel: "Start 7-day free trial", featured: true, badge: "MOST POPULAR", features: ["Save ~45% over monthly", "Everything in Monthly Pro", "Full training history & AI analytics", "Private tournaments & exclusive badges", "7-day free trial"] },
  duelpass: { order: 5, tag: "DUEL PASS / LIFETIME", forLine: "Best for: Power users & early adopters.", currency: "₹", amount: "2,499", period: "/ one-time", subPrice: "", ctaLabel: "Get Duel Pass", featured: false, features: ["Lifetime access to all Pro features", '"Founding Dueller" profile halo & badge'] },
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getApiBase() {
  return ""; // Same origin for Vercel functions
}

async function apiJson(path, options = {}) {
  const resp = await fetch(`${getApiBase()}${path}`, options);
  let data = null;
  try { data = await resp.json(); } catch { data = null; }
  if (!resp.ok || data?.ok === false) {
    const err = new Error(data?.error || `Request failed (${resp.status})`);
    err.status = resp.status;
    throw err;
  }
  return data;
}

export function getStoredAdminSession() {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.idToken && parsed?.email) return parsed;
  } catch { }
  return null;
}

function setStoredAdminSession(session) {
  try {
    if (session) localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch { }
}

function getStoredUserSession() {
  try {
    const raw = localStorage.getItem(USER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.uid && parsed?.email) return parsed;
  } catch { }
  return null;
}

function setStoredUserSession(session) {
  try {
    if (session) localStorage.setItem(USER_SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(USER_SESSION_KEY);
  } catch { }
}

const authListeners = new Set();
function notifyAuthListeners(user) {
  authListeners.forEach(cb => { try { cb(user); } catch { } });
}

/* -------------------------------------------------------------------------- */
/* Public API Helpers                                                          */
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

/* -------------------------------------------------------------------------- */
/* User Authentication                                                         */
/* -------------------------------------------------------------------------- */

let firebaseApp = null;
let firebaseAuth = null;
let googleProvider = null;
let initPromise = null;

async function initFirebaseClient() {
  if (window.__repduels_firebase?.firebaseAuth) return window.__repduels_firebase;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const config = await apiJson("/api/firebase-config").catch(() => null);
    if (!config?.apiKey) {
      initPromise = null;
      throw new Error("Firebase is not configured yet. Please check your environment variables.");
    }

    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
    const {
      getAuth,
      signInWithEmailAndPassword,
      createUserWithEmailAndPassword,
      signInWithPopup,
      GoogleAuthProvider,
      signOut,
      onAuthStateChanged,
      updateProfile,
      sendPasswordResetEmail,
    } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");

    firebaseApp = initializeApp(config);
    firebaseAuth = getAuth(firebaseApp);
    googleProvider = new GoogleAuthProvider();
    googleProvider.setCustomParameters({ prompt: "select_account" });

    onAuthStateChanged(firebaseAuth, async (user) => {
      if (user) {
        const token = await user.getIdToken();
        const session = { uid: user.uid, email: user.email, displayName: user.displayName, photoURL: user.photoURL, token };
        setStoredUserSession(session);
        notifyAuthListeners(session);
      } else {
        setStoredUserSession(null);
        notifyAuthListeners(null);
      }
    });

    window.__repduels_firebase = {
      firebaseAuth,
      signInWithEmailAndPassword,
      createUserWithEmailAndPassword,
      signInWithPopup,
      GoogleAuthProvider,
      signOut,
      updateProfile,
      sendPasswordResetEmail,
      googleProvider,
    };
    return window.__repduels_firebase;
  })();

  return initPromise;
}

export async function signInUser(email, password) {
  await initFirebaseClient();
  const { signInWithEmailAndPassword, firebaseAuth } = window.__repduels_firebase;
  const result = await signInWithEmailAndPassword(firebaseAuth, email, password);
  const token = await result.user.getIdToken();
  const session = { uid: result.user.uid, email: result.user.email, displayName: result.user.displayName, photoURL: result.user.photoURL, token };
  setStoredUserSession(session);
  notifyAuthListeners(session);
  return session;
}

export async function signUpUser(email, password, displayName) {
  await initFirebaseClient();
  const { createUserWithEmailAndPassword, updateProfile, firebaseAuth } = window.__repduels_firebase;
  const result = await createUserWithEmailAndPassword(firebaseAuth, email, password);
  if (displayName) {
    await updateProfile(result.user, { displayName });
  }
  const token = await result.user.getIdToken();
  const session = { uid: result.user.uid, email: result.user.email, displayName: displayName || result.user.displayName, photoURL: result.user.photoURL, token };
  setStoredUserSession(session);
  notifyAuthListeners(session);
  return session;
}

export async function signInWithGoogle() {
  await initFirebaseClient();
  const { signInWithPopup, googleProvider, firebaseAuth } = window.__repduels_firebase;
  const result = await signInWithPopup(firebaseAuth, googleProvider);
  const token = await result.user.getIdToken();
  const session = { uid: result.user.uid, email: result.user.email, displayName: result.user.displayName, photoURL: result.user.photoURL, token };
  setStoredUserSession(session);
  notifyAuthListeners(session);
  return session;
}

export async function signOutUser() {
  await initFirebaseClient();
  const { signOut, firebaseAuth } = window.__repduels_firebase;
  await signOut(firebaseAuth);
  setStoredUserSession(null);
  notifyAuthListeners(null);
}

export function getCurrentUser() {
  return getStoredUserSession();
}

export function onAuthStateChange(cb) {
  authListeners.add(cb);
  const current = getStoredUserSession();
  cb(current);
  initFirebaseClient().catch(() => {});
  return () => authListeners.delete(cb);
}

export async function fetchBetaStatus() {
  await initFirebaseClient().catch(() => {});
  let token = "";
  if (firebaseAuth?.currentUser) {
    token = await firebaseAuth.currentUser.getIdToken();
  } else {
    token = getStoredUserSession()?.token || "";
  }
  if (!token) {
    throw new Error("Please sign in first to check your beta application status.");
  }
  return apiJson("/api/beta-status", {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function sendPasswordReset(email) {
  await initFirebaseClient();
  const { sendPasswordResetEmail, firebaseAuth } = window.__repduels_firebase;
  await sendPasswordResetEmail(firebaseAuth, email);
}

/* -------------------------------------------------------------------------- */
/* Admin Auth                                                                  */
/* -------------------------------------------------------------------------- */

export async function signInAdmin(email, password) {
  const data = await apiJson("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", email, password }),
  });
  const session = { idToken: data.idToken, email: data.email };
  setStoredAdminSession(session);
  notifyAuthListeners({ email: session.email, isAdmin: true });
  return session;
}

export async function signOutAdmin() {
  setStoredAdminSession(null);
  notifyAuthListeners(null);
}

export function onAdminAuth(cb) {
  authListeners.add(cb);
  const current = getStoredAdminSession();
  cb(current ? { email: current.email, isAdmin: true } : null);
  return () => authListeners.delete(cb);
}

/* -------------------------------------------------------------------------- */
/* Admin CRUD (unchanged)                                                      */
/* -------------------------------------------------------------------------- */

async function adminApiCall(method, body = null, query = "") {
  const session = getStoredAdminSession();
  if (!session?.idToken) throw new Error("Not authenticated.");

  const headers = { Authorization: `Bearer ${session.idToken}` };
  const init = { method, headers };
  if (body !== null) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  try {
    return await apiJson(`/api/admin${query}`, init);
  } catch (err) {
    if (err.status === 401) { setStoredAdminSession(null); notifyAuthListeners(null); }
    throw err;
  }
}

export async function fetchAdminOverview() {
  const data = await adminApiCall("GET");
  return { waitlist: normalizeWaitlist(data.waitlist), leaderboard: { week: normalizeLeaderboard(data.leaderboard?.week), all: normalizeLeaderboard(data.leaderboard?.all) }, pricing: data.pricing, stats: data.stats, duels: normalizeDuels(data.duels), flags: normalizeFlags(data.flags), announcement: data.announcement, controls: data.controls };
}

export function normalizeLeaderboard(val) {
  if (!val || typeof val !== "object") return [];
  return Object.entries(val).filter(([, item]) => item && typeof item === "object").map(([id, item]) => ({ id, initials: String(item.initials || item.name?.slice(0, 2) || "RD").toUpperCase().slice(0, 3), name: String(item.name || "Unknown Athlete"), city: String(item.city || "").toUpperCase(), winPct: Number(item.winPct) || 0, streak: Number(item.streak) || 0, reps: Number(item.reps) || 0 })).sort((a, b) => b.reps - a.reps || b.winPct - a.winPct);
}

export function normalizeWaitlist(val) {
  if (!val || typeof val !== "object") return [];
  return Object.entries(val).filter(([, item]) => item && typeof item === "object").map(([id, item]) => ({ id, email: String(item.email || ""), source: String(item.source || "app.html"), status: String(item.status || "pending"), createdAt: Number(item.createdAt) || 0, createdAtIso: String(item.createdAtIso || "") })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function normalizeDuels(val) {
  if (!val || typeof val !== "object") return [];
  return Object.entries(val).filter(([, item]) => item && typeof item === "object").map(([id, item]) => ({ id, playerA: String(item.playerA || ""), playerB: String(item.playerB || ""), city: String(item.city || "").toUpperCase(), targetReps: Number(item.targetReps) || 50, durationSec: Number(item.durationSec) || 90, status: String(item.status || "scheduled"), verified: Boolean(item.verified), updatedAt: Number(item.updatedAt) || 0 })).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export function normalizeFlags(val) {
  if (!val || typeof val !== "object") return [];
  return Object.entries(val).filter(([, item]) => item && typeof item === "object").map(([id, item]) => ({ id, athlete: String(item.athlete || ""), duelId: String(item.duelId || ""), reason: String(item.reason || "partial-depth"), severity: String(item.severity || "medium"), status: String(item.status || "open"), notes: String(item.notes || ""), createdAt: Number(item.createdAt) || 0 })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// Admin mutations (abbreviated - full set in admin.js)
export function updateWaitlistStatus(id, status) { return adminApiCall("POST", { action: "waitlist_status", id, status }); }
export function waitlistBulkInvite() { return adminApiCall("POST", { action: "waitlist_bulk_invite" }); }
export function waitlistQuickAdd(email) { return adminApiCall("POST", { action: "waitlist_add", email }); }
export function deleteWaitlistEntry(id) { return adminApiCall("POST", { action: "waitlist_delete", id }); }
export function saveDuel(id, duel) { return adminApiCall("POST", { action: "duel_save", id, duel }); }
export function deleteDuel(id) { return adminApiCall("POST", { action: "duel_delete", id }); }
export function saveFlag(id, flag) { return adminApiCall("POST", { action: "flag_save", id, flag }); }
export function updateFlagStatus(id, status) { return adminApiCall("POST", { action: "flag_status", id, status }); }
export function deleteFlag(id) { return adminApiCall("POST", { action: "flag_delete", id }); }
export function saveAnnouncement(data) { return adminApiCall("POST", { action: "announcement_save", data }); }
export function saveControls(data) { return adminApiCall("POST", { action: "controls_save", data }); }
export function saveLeaderboardEntry(period, id, entry) { return adminApiCall("POST", { action: "leaderboard_save", period, id, entry }); }
export function deleteLeaderboardEntry(period, id) { return adminApiCall("POST", { action: "leaderboard_delete", period, id }); }
export function savePricingTier(tierId, data) { return adminApiCall("POST", { action: "pricing_save", tierId, data }); }
export function saveStats(data) { return adminApiCall("POST", { action: "stats_save", data }); }
export function seedDefaultData() { return adminApiCall("POST", { action: "seed" }); }

/* -------------------------------------------------------------------------- */
/* Public Page Auto-Hydration                                                  */
/* -------------------------------------------------------------------------- */

function hydrateWaitlistForm() {
  const form = document.getElementById("signupForm");
  if (!form || form.dataset.firebaseHandled === "true") return;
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
    if (!valid) { note.textContent = "That address doesn't look right. Mind checking it?"; note.classList.remove("success"); input.focus(); return; }

    if (submitBtn) submitBtn.disabled = true;
    note.classList.remove("success", "error");
    note.textContent = "Locking in your spot...";

    try {
      await submitWaitlistInvite(value, "app.html");
      note.textContent = "You're on the list. We'll find you a rival.";
      note.classList.add("success");
      form.reset();
    } catch (err) {
      note.textContent = err?.message || "Could not reach the arena right now. Please try again.";
      note.classList.add("error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  input.addEventListener("input", () => {
    input.classList.remove("invalid");
    if (!note.classList.contains("success")) note.textContent = originalNote;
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
    if (!rows.length) return;

    const activePeriod = getActivePeriod();
    board.querySelectorAll(`.board-row[data-period="${period}"]`).forEach(el => el.remove());

    const frag = document.createDocumentFragment();
    rows.forEach((row, idx) => {
      const rankNum = String(idx + 1).padStart(2, "0");
      const rankClass = idx === 0 ? "first" : idx === 1 ? "second" : idx === 2 ? "third" : "";
      const div = document.createElement("div");
      div.className = "board-row";
      div.dataset.period = period;
      div.hidden = period !== activePeriod;
      div.innerHTML = `<span class="rank ${rankClass}">${rankNum}</span><span class="who"><b>${escapeHtml(row.initials)}</b>${escapeHtml(row.name)} <small>${escapeHtml(row.city)}</small></span><span class="mono">${escapeHtml(row.winPct)}%</span><span class="mono">${escapeHtml(row.streak)}</span><span class="num">${Number(row.reps).toLocaleString("en-US")}</span>`;
      frag.appendChild(div);
    });
    board.appendChild(frag);
  });

  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      const period = tab.dataset.tab === "all" ? "all" : "week";
      board.querySelectorAll(".board-row").forEach(row => { row.hidden = row.dataset.period !== period; });
    });
  });
}

function hydratePricingPage(pricing) {
  const grid = document.querySelector(".price-grid");
  if (!grid || !pricing) return;

  const cards = Array.from(grid.querySelectorAll(".price-card"));
  if (!cards.length) return;

  // pricing.html renders 3 cards (FREE, PRO, ELITE).
  // Support both {free, pro, elite} and the 5-key RTDB schema {free, weekly, monthly, annual, duelpass}.
  const hasThreeTierSchema = Boolean(pricing.pro || pricing.elite);
  const mappings = hasThreeTierSchema
    ? [
        { card: cards[0], tier: pricing.free, fixed: true },
        { card: cards[1], tier: pricing.pro, annualTier: pricing.proAnnual, fixed: false },
        { card: cards[2], tier: pricing.elite, annualTier: pricing.eliteAnnual, fixed: false },
      ]
    : [
        { card: cards[0], tier: pricing.free, fixed: true },
        { card: cards[1], tier: pricing.monthly || pricing.weekly, annualTier: pricing.annual, fixed: false },
      ];

  mappings.forEach(({ card, tier, annualTier, fixed }) => {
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
    if (amtEl && tier.amount !== undefined) {
      const monthlyAmt = String(tier.amount);
      const annualAmt = annualTier && annualTier.amount !== undefined
        ? String(annualTier.amount)
        : (tier.annualAmount !== undefined ? String(tier.annualAmount) : monthlyAmt);
      amtEl.textContent = monthlyAmt;
      amtEl.dataset.monthly = monthlyAmt;
      amtEl.dataset.annual = annualAmt;
    }
    if (periodEl && tier.period) {
      periodEl.textContent = tier.period;
      if (fixed) {
        periodEl.dataset.fixed = "true";
      } else {
        periodEl.dataset.monthly = tier.period;
        periodEl.dataset.annual = (annualTier && annualTier.period) ? annualTier.period : "/ yr";
      }
    }
    if (subEl && tier.subPrice !== undefined) subEl.textContent = tier.subPrice;
    if (listEl && Array.isArray(tier.features) && tier.features.length) {
      listEl.innerHTML = tier.features.map(f => `<li>${escapeHtml(f)}</li>`).join("");
    }
  });
}

function hydrateTicker(stats) {
  const tracks = document.querySelectorAll(".ticker-track");
  if (!tracks.length || !stats?.tickerText) return;
  const parts = String(stats.tickerText).split("✦").map(s => s.trim()).filter(Boolean);
  if (!parts.length) return;
  const html = parts.map(p => `${escapeHtml(p)} <i>✦</i>`).join(" ") + "&nbsp;";
  tracks.forEach(track => { track.querySelectorAll("span").forEach(span => { span.innerHTML = html; }); });
}

function hydrateAnnouncement(ann) {
  const existingBar = document.querySelector(".site-announcement");
  if (!ann || !ann.enabled || !ann.message) {
    if (existingBar) existingBar.hidden = true;
    return;
  }

  const tone = ["accent", "dark", "warning"].includes(ann.tone) ? ann.tone : "accent";
  const bar = existingBar || document.createElement("div");
  bar.className = `site-announcement is-${tone}`;
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Site announcement");

  const badgeHtml = ann.badge ? `<span class="site-announcement-badge">${escapeHtml(ann.badge)}</span>` : "";
  const ctaHtml = ann.ctaLabel && ann.ctaHref ? `<a class="site-announcement-cta" href="${escapeHtml(ann.ctaHref)}">${escapeHtml(ann.ctaLabel)} <span aria-hidden="true">↗</span></a>` : "";

  bar.innerHTML = `<div class="container site-announcement-inner">${badgeHtml}<span class="site-announcement-msg">${escapeHtml(ann.message)}</span>${ctaHtml}</div>`;
  bar.hidden = false;

  if (!existingBar) {
    const header = document.querySelector(".site-header");
    if (header && header.parentNode) header.parentNode.insertBefore(bar, header);
    else document.body.prepend(bar);
  }
}

async function initPublicHydration() {
  if (document.getElementById("adminConsole")) return;
  hydrateWaitlistForm();
  const data = await fetchPublicData();
  if (!data) return;
  hydrateLeaderboardPage(data.leaderboard);
  hydratePricingPage(data.pricing);
  hydrateTicker(data.stats);
  hydrateAnnouncement(data.announcement);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPublicHydration);
} else {
  initPublicHydration();
}