/**
 * RepDuels — Operate-mode Admin Console Controller
 * Communicates strictly with /api/admin via ./firebase-client.js.
 */

import {
  onAdminAuth,
  signInAdmin,
  signOutAdmin,
  checkAdminHealth,
  fetchAdminOverview,
  updateWaitlistStatus,
  deleteWaitlistEntry,
  saveLeaderboardEntry,
  deleteLeaderboardEntry,
  savePricingTier,
  saveStats,
  seedDefaultData,
  DEFAULT_PRICING_TIERS,
  RTDB_RULES_JSON,
} from "./firebase-client.js";

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDate(iso, ts) {
  const d = iso ? new Date(iso) : ts ? new Date(ts) : null;
  if (!d || Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function setAlert(el, message, type = "") {
  if (!el) return;
  el.textContent = message || "";
  el.classList.remove("is-error", "is-success");
  if (type === "error") el.classList.add("is-error");
  if (type === "success") el.classList.add("is-success");
  el.hidden = !message;
}

/* -------------------------------------------------------------------------- */
/* State                                                                      */
/* -------------------------------------------------------------------------- */

const state = {
  configured: false,
  online: false,
  waitlist: [],
  leaderboard: { week: [], all: [] },
  activePeriod: "week",
  pricing: null,
  stats: null,
};

/* -------------------------------------------------------------------------- */
/* Connection & KPIs                                                          */
/* -------------------------------------------------------------------------- */

function updateConnectionUI({ ok, configured }) {
  state.online = Boolean(ok);
  state.configured = Boolean(configured);

  const badge = $("adminConnBadge");
  const kpiDb = $("kpiDbStatus");

  if (badge) {
    badge.classList.remove("is-online", "is-offline", "is-loading");
    if (ok && configured) {
      badge.classList.add("is-online");
      badge.dataset.state = "connected";
      badge.textContent = "API ONLINE";
    } else if (ok && !configured) {
      badge.classList.add("is-offline");
      badge.dataset.state = "error";
      badge.textContent = "ENV MISSING";
    } else {
      badge.classList.add("is-offline");
      badge.dataset.state = "offline";
      badge.textContent = "API OFFLINE";
    }
  }

  if (kpiDb) {
    kpiDb.textContent = ok && configured ? "ONLINE" : ok ? "UNCONFIGURED" : "OFFLINE";
  }
}

function updateKpis() {
  const kpiWaitlist = $("kpiWaitlist");
  const kpiAthletes = $("kpiAthletes");
  const kpiReps = $("kpiReps");

  if (kpiWaitlist) {
    kpiWaitlist.textContent = String(state.waitlist.length);
  }
  if (kpiAthletes) {
    const activeRows = state.leaderboard[state.activePeriod] || [];
    const fallbackCount = state.stats?.athletesCount || "0";
    kpiAthletes.textContent = activeRows.length ? String(activeRows.length) : String(fallbackCount);
  }
  if (kpiReps) {
    if (state.stats?.repsLogged) {
      kpiReps.textContent = String(state.stats.repsLogged);
    } else {
      const totalAll = (state.leaderboard.all || []).reduce((acc, r) => acc + (Number(r.reps) || 0), 0);
      kpiReps.textContent = totalAll ? totalAll.toLocaleString("en-US") : "0";
    }
  }
}

async function refreshAdminData() {
  const data = await fetchAdminOverview();
  state.waitlist = data.waitlist || [];
  state.leaderboard = data.leaderboard || { week: [], all: [] };
  state.pricing = data.pricing || null;
  state.stats = data.stats || null;

  renderWaitlist();
  renderLeaderboardTable();
  renderPricingEditor();
  hydrateSiteStatsForm(state.stats);
  updateKpis();
}

/* -------------------------------------------------------------------------- */
/* Tabs                                                                       */
/* -------------------------------------------------------------------------- */

function initTabs() {
  const tabButtons = Array.from(document.querySelectorAll(".admin-tab[data-admin-tab]"));
  const panels = {
    waitlist: $("tabWaitlist"),
    leaderboard: $("tabLeaderboard"),
    pricing: $("tabPricing"),
    site: $("tabSite"),
  };

  const selectTab = (name) => {
    tabButtons.forEach((btn) => {
      const isActive = btn.dataset.adminTab === name;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });
    Object.entries(panels).forEach(([key, panel]) => {
      if (panel) panel.hidden = key !== name;
    });
  };

  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => selectTab(btn.dataset.adminTab));
  });

  selectTab("waitlist");
}

/* -------------------------------------------------------------------------- */
/* Waitlist Tab                                                               */
/* -------------------------------------------------------------------------- */

function getFilteredWaitlist() {
  const query = ($("waitlistSearch")?.value || "").trim().toLowerCase();
  const statusFilter = $("waitlistStatusFilter")?.value || "all";

  return state.waitlist.filter((item) => {
    if (statusFilter !== "all" && item.status !== statusFilter) return false;
    if (query) {
      const hay = `${item.email} ${item.source}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

function renderWaitlist() {
  const tbody = $("waitlistTableBody");
  if (!tbody) return;

  const rows = getFilteredWaitlist();
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="admin-empty">No waitlist entries match the current filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((item) => {
      const status = ["pending", "invited", "active"].includes(item.status) ? item.status : "pending";
      return `
        <tr data-id="${escapeHtml(item.id)}">
          <td><strong>${escapeHtml(item.email)}</strong></td>
          <td><code>${escapeHtml(item.source)}</code></td>
          <td>${escapeHtml(formatDate(item.createdAtIso, item.createdAt))}</td>
          <td><span class="admin-badge is-${status}" data-status="${status}">${escapeHtml(status.toUpperCase())}</span></td>
          <td>
            <div class="admin-actions admin-row-actions">
              <select class="admin-select admin-btn-sm" data-action="status" data-id="${escapeHtml(item.id)}" aria-label="Change status for ${escapeHtml(item.email)}">
                <option value="pending" ${status === "pending" ? "selected" : ""}>pending</option>
                <option value="invited" ${status === "invited" ? "selected" : ""}>invited</option>
                <option value="active" ${status === "active" ? "selected" : ""}>active</option>
              </select>
              <button type="button" class="admin-btn admin-btn-danger admin-btn-sm" data-action="delete" data-id="${escapeHtml(item.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function exportWaitlistCsv() {
  const rows = getFilteredWaitlist();
  const header = ["id", "email", "source", "status", "createdAtIso"];
  const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    header.join(","),
    ...rows.map((r) => [r.id, r.email, r.source, r.status, r.createdAtIso].map(csvEscape).join(",")),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `repduels-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function initWaitlistEvents() {
  $("waitlistSearch")?.addEventListener("input", renderWaitlist);
  $("waitlistStatusFilter")?.addEventListener("change", renderWaitlist);
  $("waitlistExportBtn")?.addEventListener("click", exportWaitlistCsv);

  const tbody = $("waitlistTableBody");
  if (!tbody) return;

  tbody.addEventListener("change", async (e) => {
    const select = e.target.closest('select[data-action="status"]');
    if (!select) return;
    const id = select.dataset.id;
    const status = select.value;
    select.disabled = true;
    try {
      await updateWaitlistStatus(id, status);
      await refreshAdminData();
    } catch (err) {
      alert("Failed to update status: " + (err?.message || err));
    } finally {
      select.disabled = false;
    }
  });

  tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest('button[data-action="delete"]');
    if (!btn) return;
    const id = btn.dataset.id;
    if (!id) return;
    btn.disabled = true;
    try {
      await deleteWaitlistEntry(id);
      await refreshAdminData();
    } catch (err) {
      alert("Failed to delete entry: " + (err?.message || err));
      btn.disabled = false;
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Leaderboard Tab                                                            */
/* -------------------------------------------------------------------------- */

function renderLeaderboardTable() {
  const tbody = $("lbTableBody");
  if (!tbody) return;

  const rows = state.leaderboard[state.activePeriod] || [];
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="admin-empty">No athletes in "${escapeHtml(state.activePeriod)}" board yet. Add one above or seed default data.</td></tr>`;
    return;
  }

  tbody.innerHTML = rows
    .map((row, idx) => {
      const rank = String(idx + 1).padStart(2, "0");
      return `
        <tr data-id="${escapeHtml(row.id)}">
          <td><strong>${rank}</strong></td>
          <td><code>${escapeHtml(row.initials)}</code> ${escapeHtml(row.name)} <small>${escapeHtml(row.city)}</small></td>
          <td>${escapeHtml(row.winPct)}%</td>
          <td>${escapeHtml(row.streak)}</td>
          <td>${Number(row.reps).toLocaleString("en-US")}</td>
          <td>
            <div class="admin-actions admin-row-actions">
              <button type="button" class="admin-btn admin-btn-sm" data-action="edit" data-id="${escapeHtml(row.id)}">Edit</button>
              <button type="button" class="admin-btn admin-btn-danger admin-btn-sm" data-action="delete" data-id="${escapeHtml(row.id)}">Delete</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

function resetLeaderboardForm() {
  const form = $("lbForm");
  if (form) form.reset();
  if ($("lbEditId")) $("lbEditId").value = "";
  if ($("lbSubmitBtn")) $("lbSubmitBtn").textContent = "Save athlete";
}

function initLeaderboardEvents() {
  document.querySelectorAll(".admin-period-btn[data-period]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const period = btn.dataset.period === "all" ? "all" : "week";
      state.activePeriod = period;
      document.querySelectorAll(".admin-period-btn[data-period]").forEach((b) => {
        b.classList.toggle("active", b.dataset.period === period);
      });
      resetLeaderboardForm();
      renderLeaderboardTable();
      updateKpis();
    });
  });

  $("lbCancelBtn")?.addEventListener("click", resetLeaderboardForm);

  $("lbForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = $("lbSubmitBtn");
    const editId = $("lbEditId")?.value.trim() || "";
    const name = $("lbName")?.value.trim() || "";
    const initials = ($("lbInitials")?.value.trim() || name.slice(0, 2)).toUpperCase();
    const city = $("lbCity")?.value.trim().toUpperCase() || "";
    const winPct = Number($("lbWinPct")?.value || 0);
    const streak = Number($("lbStreak")?.value || 0);
    const reps = Number($("lbReps")?.value || 0);

    if (!name) return;
    if (submitBtn) submitBtn.disabled = true;

    try {
      await saveLeaderboardEntry(state.activePeriod, editId || null, {
        initials,
        name,
        city,
        winPct,
        streak,
        reps,
      });
      resetLeaderboardForm();
      await refreshAdminData();
    } catch (err) {
      alert("Failed to save athlete: " + (err?.message || err));
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  $("lbTableBody")?.addEventListener("click", async (e) => {
    const editBtn = e.target.closest('button[data-action="edit"]');
    if (editBtn) {
      const id = editBtn.dataset.id;
      const row = (state.leaderboard[state.activePeriod] || []).find((r) => r.id === id);
      if (!row) return;
      if ($("lbEditId")) $("lbEditId").value = row.id;
      if ($("lbInitials")) $("lbInitials").value = row.initials;
      if ($("lbName")) $("lbName").value = row.name;
      if ($("lbCity")) $("lbCity").value = row.city;
      if ($("lbWinPct")) $("lbWinPct").value = String(row.winPct);
      if ($("lbStreak")) $("lbStreak").value = String(row.streak);
      if ($("lbReps")) $("lbReps").value = String(row.reps);
      if ($("lbSubmitBtn")) $("lbSubmitBtn").textContent = "Update athlete";
      $("lbName")?.focus();
      return;
    }

    const delBtn = e.target.closest('button[data-action="delete"]');
    if (delBtn) {
      const id = delBtn.dataset.id;
      if (!id) return;
      delBtn.disabled = true;
      try {
        await deleteLeaderboardEntry(state.activePeriod, id);
        await refreshAdminData();
      } catch (err) {
        alert("Failed to delete athlete: " + (err?.message || err));
        delBtn.disabled = false;
      }
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Pricing (INR) Tab                                                          */
/* -------------------------------------------------------------------------- */

function renderPricingEditor() {
  const grid = $("pricingEditorGrid");
  if (!grid) return;

  const tierOrder = ["free", "weekly", "monthly", "annual", "duelpass"];
  const source = state.pricing || DEFAULT_PRICING_TIERS;

  grid.innerHTML = tierOrder
    .map((tierId) => {
      const defaults = DEFAULT_PRICING_TIERS[tierId];
      const tier = { ...defaults, ...(source[tierId] || {}) };
      const featuresText = Array.isArray(tier.features) ? tier.features.join("\n") : "";
      return `
        <form class="admin-card admin-pricing-card" data-tier-form="${escapeHtml(tierId)}">
          <div class="admin-toolbar">
            <strong>${escapeHtml(tier.tag || tierId.toUpperCase())}</strong>
            <code>/pricing/${escapeHtml(tierId)}</code>
          </div>
          <div class="admin-form-grid">
            <div class="admin-field">
              <label>Tier Tag</label>
              <input class="admin-input" name="tag" value="${escapeHtml(tier.tag)}" required />
            </div>
            <div class="admin-field">
              <label>Subtitle</label>
              <input class="admin-input" name="forLine" value="${escapeHtml(tier.forLine)}" />
            </div>
            <div class="admin-field">
              <label>Currency</label>
              <input class="admin-input" name="currency" value="${escapeHtml(tier.currency || "₹")}" />
            </div>
            <div class="admin-field">
              <label>Amount (INR)</label>
              <input class="admin-input" name="amount" value="${escapeHtml(tier.amount)}" required />
            </div>
            <div class="admin-field">
              <label>Period</label>
              <input class="admin-input" name="period" value="${escapeHtml(tier.period)}" />
            </div>
            <div class="admin-field">
              <label>Sub-price note</label>
              <input class="admin-input" name="subPrice" value="${escapeHtml(tier.subPrice || "")}" placeholder="~₹83–₹108/mo" />
            </div>
          </div>
          <div class="admin-field">
            <label>Features (one per line)</label>
            <textarea class="admin-textarea" name="features" rows="4">${escapeHtml(featuresText)}</textarea>
          </div>
          <div class="admin-actions">
            <button type="submit" class="admin-btn admin-btn-primary admin-btn-sm">Save ${escapeHtml(tierId)}</button>
            <span class="admin-alert" data-tier-note hidden></span>
          </div>
        </form>
      `;
    })
    .join("");
}

function initPricingEvents() {
  const grid = $("pricingEditorGrid");
  if (!grid) return;

  grid.addEventListener("submit", async (e) => {
    const form = e.target.closest("form[data-tier-form]");
    if (!form) return;
    e.preventDefault();

    const tierId = form.dataset.tierForm;
    const submitBtn = form.querySelector('button[type="submit"]');
    const noteEl = form.querySelector("[data-tier-note]");
    const fd = new FormData(form);
    const features = String(fd.get("features") || "")
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    const defaults = DEFAULT_PRICING_TIERS[tierId] || {};
    const payload = {
      ...defaults,
      tag: String(fd.get("tag") || "").trim(),
      forLine: String(fd.get("forLine") || "").trim(),
      currency: String(fd.get("currency") || "₹").trim(),
      amount: String(fd.get("amount") || "").trim(),
      period: String(fd.get("period") || "").trim(),
      subPrice: String(fd.get("subPrice") || "").trim(),
      features,
    };

    if (submitBtn) submitBtn.disabled = true;
    setAlert(noteEl, "Saving...");
    try {
      await savePricingTier(tierId, payload);
      setAlert(noteEl, "Saved to RTDB.", "success");
    } catch (err) {
      setAlert(noteEl, err?.message || "Save failed.", "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Site & Seed Tab                                                            */
/* -------------------------------------------------------------------------- */

function hydrateSiteStatsForm(stats) {
  if (!stats) return;
  if ($("siteSeason")) $("siteSeason").value = stats.season ?? "01";
  if ($("siteAthletesCount")) $("siteAthletesCount").value = stats.athletesCount ?? "12,483";
  if ($("siteRepsLogged")) $("siteRepsLogged").value = stats.repsLogged ?? "48,920";
  if ($("siteBetaWave")) $("siteBetaWave").value = stats.betaWave ?? "WAVE 03";
  if ($("siteTickerText")) $("siteTickerText").value = stats.tickerText ?? "";
}

function initSiteEvents() {
  const rulesEl = $("rtdbRulesCode");
  if (rulesEl) rulesEl.textContent = RTDB_RULES_JSON;

  $("copyRulesBtn")?.addEventListener("click", async () => {
    const btn = $("copyRulesBtn");
    try {
      await navigator.clipboard.writeText(RTDB_RULES_JSON);
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = prev;
        }, 1800);
      }
    } catch {
      alert("Clipboard copy failed. Select the rules text and copy manually.");
    }
  });

  $("siteStatsForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("siteStatsSaveBtn");
    const note = $("siteStatsNote");
    if (btn) btn.disabled = true;
    setAlert(note, "Saving site stats...");

    try {
      await saveStats({
        season: $("siteSeason")?.value.trim() || "01",
        athletesCount: $("siteAthletesCount")?.value.trim() || "12,483",
        repsLogged: $("siteRepsLogged")?.value.trim() || "48,920",
        betaWave: $("siteBetaWave")?.value.trim() || "WAVE 03",
        tickerText: $("siteTickerText")?.value.trim() || "",
      });
      await refreshAdminData();
      setAlert(note, "Site stats & ticker updated.", "success");
    } catch (err) {
      setAlert(note, err?.message || "Failed to save stats.", "error");
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  $("seedDataBtn")?.addEventListener("click", async () => {
    const btn = $("seedDataBtn");
    const note = $("seedStatusNote");
    if (btn) btn.disabled = true;
    setAlert(note, "Seeding default data to RTDB...");

    try {
      await seedDefaultData();
      await refreshAdminData();
      setAlert(note, "Default stats, 5 INR pricing tiers, and leaderboards seeded to RTDB.", "success");
    } catch (err) {
      setAlert(note, err?.message || "Seed failed. Check Firebase Auth & RTDB rules.", "error");
    } finally {
      if (btn) btn.disabled = false;
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Auth & Boot                                                                */
/* -------------------------------------------------------------------------- */

function initAuth() {
  const authGate = $("adminAuthGate");
  const consoleEl = $("adminConsole");
  const userEmailEl = $("adminUserEmail");
  const signOutBtn = $("adminSignOutBtn");
  const loginForm = $("adminLoginForm");
  const loginBtn = $("adminLoginBtn");
  const loginError = $("adminLoginError");

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("adminEmail")?.value.trim() || "";
    const password = $("adminPassword")?.value || "";
    setAlert(loginError, "");
    if (loginBtn) loginBtn.disabled = true;

    try {
      await signInAdmin(email, password);
      loginForm.reset();
    } catch (err) {
      setAlert(loginError, err?.message || "Sign-in failed.", "error");
    } finally {
      if (loginBtn) loginBtn.disabled = false;
    }
  });

  signOutBtn?.addEventListener("click", async () => {
    await signOutAdmin();
  });

  onAdminAuth(async (user) => {
    if (user) {
      if (authGate) authGate.hidden = true;
      if (consoleEl) consoleEl.hidden = false;
      if (userEmailEl) userEmailEl.textContent = user.email || "Admin";
      if (signOutBtn) signOutBtn.hidden = false;
      try {
        await refreshAdminData();
      } catch (err) {
        setAlert(loginError, err?.message || "Failed to load admin data.", "error");
      }
    } else {
      if (authGate) authGate.hidden = false;
      if (consoleEl) consoleEl.hidden = true;
      if (userEmailEl) userEmailEl.textContent = "";
      if (signOutBtn) signOutBtn.hidden = true;
    }
  });
}

async function initAdmin() {
  initTabs();
  initWaitlistEvents();
  initLeaderboardEvents();
  initPricingEvents();
  initSiteEvents();
  initAuth();
  renderPricingEditor();

  const health = await checkAdminHealth();
  updateConnectionUI(health);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAdmin);
} else {
  initAdmin();
}
