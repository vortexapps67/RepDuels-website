/* RepDuels Admin Console */
(function () {
  "use strict";

  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));

  let currentView = "overview";
  let adminModalMode = null;
  let adminModalData = null;

  /* --- DOM Elements --- */
  const adminLogin = $("#adminLogin");
  const adminDashboard = $("#adminDashboard");
  const adminLoginForm = $("#adminLoginForm");
  const adminSignOut = $("#adminSignOut");
  const adminUserEmail = $("#adminUserEmail");
  const adminNavItems = $$(".admin-nav-item");
  const adminViews = $$(".admin-view");
  const adminModal = $("#adminModal");
  const adminModalBackdrop = $("#adminModalBackdrop");
  const adminModalClose = $("#adminModalClose");
  const adminModalCancel = $("#adminModalCancel");
  const adminModalSubmit = $("#adminModalSubmit");
  const adminModalForm = $("#adminModalForm");
  const adminModalTitle = $("#adminModalTitle");

  /* --- Toast --- */
  function showToast(message, type = "default") {
    const container = $("#toastContainer") || (() => { const c = document.createElement("div"); c.id = "toastContainer"; c.className = "toast-container"; document.body.appendChild(c); return c; })();
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => { toast.style.animation = "slideIn 0.3s ease-out reverse"; setTimeout(() => toast.remove(), 300); }, 4000);
  }

  /* --- Auth --- */
  async function checkAuth() {
    const { getStoredAdminSession, onAdminAuth } = await import("./firebase-client.js");
    onAdminAuth(user => {
      if (!user) {
        adminDashboard.hidden = true;
        adminLogin.hidden = false;
      }
    });
    const session = getStoredAdminSession();
    if (session) {
      showDashboard(session.email);
      return true;
    }
    return false;
  }

  function showDashboard(email) {
    adminLogin.hidden = true;
    adminDashboard.hidden = false;
    if (adminUserEmail) adminUserEmail.textContent = email;
    loadView(currentView);
  }

  async function doAdminLogin(email, password) {
    const btn = adminLoginForm.querySelector('button[type="submit"]');
    btn.classList.add("loading");
    try {
      const { signInAdmin } = await import("./firebase-client.js");
      await signInAdmin(email, password);
      showDashboard(email);
    } catch (err) {
      showToast(err.message || "Login failed", "error");
    } finally {
      btn.classList.remove("loading");
    }
  }

  async function doAdminSignOut() {
    try {
      const { signOutAdmin } = await import("./firebase-client.js");
      await signOutAdmin();
      adminDashboard.hidden = true;
      adminLogin.hidden = false;
      adminLoginForm.reset();
    } catch (err) {
      showToast(err.message || "Sign out failed", "error");
    }
  }

  /* --- View Management --- */
  function loadView(view) {
    currentView = view;
    adminViews.forEach(v => v.hidden = true);
    const target = $("#view-" + view);
    if (target) target.hidden = false;
    adminNavItems.forEach(item => item.classList.toggle("active", item.dataset.view === view));
    switch (view) {
      case "overview": loadOverview(); break;
      case "waitlist": loadWaitlist(); break;
      case "leaderboard": loadLeaderboard(); break;
      case "pricing": loadPricing(); break;
      case "duels": loadDuels(); break;
      case "flags": loadFlags(); break;
      case "announcement": loadAnnouncement(); break;
      case "controls": loadControls(); break;
    }
  }

  /* --- Data Loading --- */
  async function loadOverview() {
    const { fetchAdminOverview } = await import("./firebase-client.js");
    try {
      const data = await fetchAdminOverview();
      const stats = $("#overviewStats");
      if (stats) {
        const waitlistCount = data.waitlist?.length || 0;
        const invitedCount = data.waitlist?.filter(w => w.status === "invited").length || 0;
        const leaderboardCount = (data.leaderboard?.week?.length || 0) + (data.leaderboard?.all?.length || 0);
        const duelsCount = data.duels?.length || 0;
        stats.innerHTML = `
          <div class="card card-padded"><div class="display display-3 mono text-primary">${waitlistCount}</div><div class="caption text-muted">Waitlist Signups</div></div>
          <div class="card card-padded"><div class="display display-3 mono text-success">${invitedCount}</div><div class="caption text-muted">Invited</div></div>
          <div class="card card-padded"><div class="display display-3 mono text-secondary">${leaderboardCount}</div><div class="caption text-muted">Leaderboard Entries</div></div>
          <div class="card card-padded"><div class="display display-3 mono">${duelsCount}</div><div class="caption text-muted">Duels</div></div>
        `;
      }
    } catch (err) { showToast("Failed to load overview: " + err.message, "error"); }
  }

  async function loadWaitlist() {
    const { fetchAdminOverview, updateWaitlistStatus, deleteWaitlistEntry } = await import("./firebase-client.js");
    try {
      const data = await fetchAdminOverview();
      const tbody = $("#waitlistTable");
      if (!tbody) return;
      tbody.innerHTML = (data.waitlist || []).map(w => `
        <tr>
          <td>${escapeHtml(w.email)}</td>
          <td>${escapeHtml(w.source)}</td>
          <td><span class="badge ${escapeHtml(w.status)}">${escapeHtml(w.status)}</span></td>
          <td>${w.createdAtIso || new Date(w.createdAt).toLocaleString()}</td>
          <td>
            <button class="action-btn ${w.status === "invited" ? "status" : "edit"}" data-action="${w.status === "invited" ? "clear" : "invite"}" data-id="${w.id}">${w.status === "invited" ? "Clear" : "Invite"}</button>
            <button class="action-btn delete" data-action="delete" data-id="${w.id}">Delete</button>
          </td>
        </tr>
      `).join("");
      tbody.querySelectorAll(".action-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
          const action = btn.dataset.action;
          const id = btn.dataset.id;
          try {
            if (action === "invite") { await updateWaitlistStatus(id, "invited"); showToast("Invited!"); loadWaitlist(); }
            else if (action === "clear") { await updateWaitlistStatus(id, "pending"); showToast("Cleared"); loadWaitlist(); }
            else if (action === "delete") { if (confirm("Delete this entry?")) { await deleteWaitlistEntry(id); showToast("Deleted"); loadWaitlist(); } }
          } catch (err) {
            showToast(err.message || "Waitlist action failed", "error");
          }
        });
      });
    } catch (err) { showToast("Failed to load waitlist: " + err.message, "error"); }
  }

  async function loadLeaderboard() {
    const { fetchAdminOverview, saveLeaderboardEntry, deleteLeaderboardEntry } = await import("./firebase-client.js");
    const periodSelect = $("#leaderboardPeriod");
    const currentPeriod = periodSelect?.value || "week";
    try {
      const data = await fetchAdminOverview();
      const tbody = $("#leaderboardTable");
      if (!tbody) return;
      const rows = data.leaderboard?.[currentPeriod] || [];
      tbody.innerHTML = rows.map((r, i) => `
        <tr>
          <td>${String(i + 1).padStart(2, "0")}</td>
          <td>${escapeHtml(r.initials)}</td>
          <td>${escapeHtml(r.name)}</td>
          <td>${escapeHtml(r.city)}</td>
          <td>${escapeHtml(r.winPct)}%</td>
          <td>${escapeHtml(r.streak)}</td>
          <td>${Number(r.reps).toLocaleString()}</td>
          <td><button class="action-btn delete" data-action="delete" data-id="${r.id}" data-period="${currentPeriod}">Delete</button></td>
        </tr>
      `).join("");
      tbody.querySelectorAll(".action-btn.delete").forEach(btn => {
        btn.addEventListener("click", async () => {
          if (confirm("Delete this entry?")) {
            try {
              await deleteLeaderboardEntry(btn.dataset.period, btn.dataset.id);
              showToast("Deleted");
              loadLeaderboard();
            } catch (err) {
              showToast(err.message || "Failed to delete entry", "error");
            }
          }
        });
      });
    } catch (err) { showToast("Failed to load leaderboard: " + err.message, "error"); }
  }

  async function loadPricing() {
    const { fetchAdminOverview, savePricingTier } = await import("./firebase-client.js");
    const container = $("#pricingTiers");
    if (!container) return;
    try {
      const data = await fetchAdminOverview();
      const pricing = data.pricing || {};
      const tierKeys = ["free", "weekly", "monthly", "annual", "duelpass"];
      container.innerHTML = tierKeys.map(key => {
        const tier = pricing[key] || {};
        return `
          <div class="pricing-tier-card ${tier.featured ? "featured" : ""}" data-tier="${key}">
            <div class="pricing-tier-header">
              <span class="pricing-tier-tag">${escapeHtml(tier.tag || key.toUpperCase())}</span>
              ${tier.featured ? '<span class="pricing-tier-featured">FEATURED</span>' : ""}
            </div>
            <div class="pricing-tier-fields">
              <div class="form-group"><label class="form-label">Tag</label><input class="form-input" name="tag" value="${escapeHtml(tier.tag || "")}" /></div>
              <div class="form-group"><label class="form-label">For Line</label><input class="form-input" name="forLine" value="${escapeHtml(tier.forLine || "")}" /></div>
              <div class="form-row"><div class="form-group"><label class="form-label">Currency</label><input class="form-input" name="currency" value="${escapeHtml(tier.currency || "₹")}" /></div><div class="form-group"><label class="form-label">Amount</label><input class="form-input" name="amount" value="${escapeHtml(tier.amount || "")}" /></div></div>
              <div class="form-row"><div class="form-group"><label class="form-label">Period</label><input class="form-input" name="period" value="${escapeHtml(tier.period || "")}" /></div><div class="form-group"><label class="form-label">Sub Price</label><input class="form-input" name="subPrice" value="${escapeHtml(tier.subPrice || "")}" /></div></div>
              <div class="form-group"><label class="form-label">CTA Label</label><input class="form-input" name="ctaLabel" value="${escapeHtml(tier.ctaLabel || "")}" /></div>
              <div class="form-group"><label class="checkbox-wrapper"><input type="checkbox" name="featured" ${tier.featured ? "checked" : ""} /><span class="checkbox-box"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="checkbox-label">Featured</span></label></div>
              <div class="form-group"><label class="form-label">Features (one per line)</label><textarea class="form-input" name="features" rows="5">${escapeHtml(Array.isArray(tier.features) ? tier.features.join("\n") : (typeof tier.features === "string" ? tier.features : ""))}</textarea></div>
              <div class="pricing-tier-actions">
                <button class="btn btn-primary btn-sm" data-action="save" data-tier="${key}">Save</button>
              </div>
            </div>
          </div>
        `;
      }).join("");

      container.querySelectorAll("button[data-action='save']").forEach(btn => {
        btn.addEventListener("click", async () => {
          const card = btn.closest(".pricing-tier-card");
          const tierId = card.dataset.tier;
          const obj = {};
          card.querySelectorAll("[name]").forEach(el => {
            if (el.type === "checkbox") {
              obj[el.name] = Boolean(el.checked);
            } else if (el.name === "features") {
              obj.features = el.value.split("\n").map(f => f.trim()).filter(Boolean);
            } else {
              obj[el.name] = el.value;
            }
          });
          try {
            await savePricingTier(tierId, obj);
            showToast(`${tierId} saved!`);
          } catch (err) { showToast(err.message || "Failed to save pricing tier", "error"); }
        });
      });
    } catch (err) { showToast("Failed to load pricing: " + err.message, "error"); }
  }

  async function loadDuels() {
    const { fetchAdminOverview, saveDuel, deleteDuel } = await import("./firebase-client.js");
    try {
      const data = await fetchAdminOverview();
      const tbody = $("#duelsTable");
      if (!tbody) return;
      tbody.innerHTML = (data.duels || []).map(d => `
        <tr>
          <td>${escapeHtml(d.id)}</td>
          <td>${escapeHtml(d.playerA)}</td>
          <td>${escapeHtml(d.playerB)}</td>
          <td>${escapeHtml(d.city)}</td>
          <td>${escapeHtml(d.targetReps)}</td>
          <td>${escapeHtml(d.durationSec)}s</td>
          <td><span class="badge ${d.status}">${escapeHtml(d.status)}</span></td>
          <td>${d.verified ? "✓" : "✗"}</td>
          <td>${new Date(d.updatedAt).toLocaleString()}</td>
          <td>
            <button class="action-btn edit" data-action="edit" data-id="${d.id}">Edit</button>
            <button class="action-btn delete" data-action="delete" data-id="${d.id}">Delete</button>
          </td>
        </tr>
      `).join("");
      tbody.querySelectorAll(".action-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
          if (btn.dataset.action === "delete") {
            if (confirm("Delete this duel?")) {
              try {
                await deleteDuel(btn.dataset.id);
                showToast("Deleted");
                loadDuels();
              } catch (err) {
                showToast(err.message || "Failed to delete duel", "error");
              }
            }
          } else {
            openDuelModal(btn.dataset.id).catch(err => showToast(err.message || "Failed to load duel", "error"));
          }
        });
      });
    } catch (err) { showToast("Failed to load duels: " + err.message, "error"); }
  }

  async function loadFlags() {
    const { fetchAdminOverview, updateFlagStatus, deleteFlag } = await import("./firebase-client.js");
    try {
      const data = await fetchAdminOverview();
      const tbody = $("#flagsTable");
      if (!tbody) return;
      tbody.innerHTML = (data.flags || []).map(f => `
        <tr>
          <td>${escapeHtml(f.id)}</td>
          <td>${escapeHtml(f.athlete)}</td>
          <td>${escapeHtml(f.duelId)}</td>
          <td>${escapeHtml(f.reason)}</td>
          <td>${escapeHtml(f.severity)}</td>
          <td><span class="badge ${f.status}">${escapeHtml(f.status)}</span></td>
          <td>${escapeHtml(f.notes)}</td>
          <td>${new Date(f.createdAt).toLocaleString()}</td>
          <td>
            <select class="action-btn status" data-action="status" data-id="${f.id}"><option value="open" ${f.status==="open"?"selected":""}>Open</option><option value="cleared" ${f.status==="cleared"?"selected":""}>Cleared</option><option value="disqualified" ${f.status==="disqualified"?"selected":""}>DQ</option></select>
            <button class="action-btn delete" data-action="delete" data-id="${f.id}">Delete</button>
          </td>
        </tr>
      `).join("");
      tbody.querySelectorAll(".action-btn").forEach(el => {
        if (el.tagName === "SELECT") {
          el.addEventListener("change", async () => {
            try {
              await updateFlagStatus(el.dataset.id, el.value);
              showToast("Status updated");
            } catch (err) {
              showToast(err.message || "Failed to update flag status", "error");
            }
          });
        } else {
          el.addEventListener("click", async () => {
            if (confirm("Delete this flag?")) {
              try {
                await deleteFlag(el.dataset.id);
                showToast("Deleted");
                loadFlags();
              } catch (err) {
                showToast(err.message || "Failed to delete flag", "error");
              }
            }
          });
        }
      });
    } catch (err) { showToast("Failed to load flags: " + err.message, "error"); }
  }

  async function loadAnnouncement() {
    const { fetchAdminOverview, saveAnnouncement } = await import("./firebase-client.js");
    try {
      const data = await fetchAdminOverview();
      const ann = data.announcement || {};
      $("#annEnabled").checked = !!ann.enabled;
      $("#annTone").value = ann.tone || "accent";
      $("#annBadge").value = ann.badge || "";
      $("#annMessage").value = ann.message || "";
      $("#annCtaLabel").value = ann.ctaLabel || "";
      $("#annCtaHref").value = ann.ctaHref || "";
    } catch (err) { showToast("Failed to load announcement: " + err.message, "error"); }
  }

  async function loadControls() {
    const { fetchAdminOverview, saveControls } = await import("./firebase-client.js");
    try {
      const data = await fetchAdminOverview();
      const c = data.controls || {};
      $("#ctrlWaitlist").checked = !!c.waitlistOpen;
      $("#ctrlDuels").checked = !!c.duelsLive;
      $("#ctrlUPI").checked = !!c.upiPaymentsEnabled;
      $("#ctrlAI").checked = !!c.aiFormCheckStrict;
    } catch (err) { showToast("Failed to load controls: " + err.message, "error"); }
  }

  /* --- Modals --- */
  function openModal(title, html, onSubmit) {
    adminModalTitle.textContent = title;
    adminModalForm.innerHTML = html;
    adminModal.hidden = false;
    adminModalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => { adminModal.classList.add("open"); adminModalBackdrop.classList.add("open"); }, 10);
    adminModalSubmit.onclick = async () => {
      const formData = new FormData(adminModalForm);
      const data = Object.fromEntries(formData);
      adminModalSubmit.classList.add("loading");
      try { await onSubmit(data); closeModal(); showToast("Saved!"); loadView(currentView); } catch (err) { showToast(err.message, "error"); }
      adminModalSubmit.classList.remove("loading");
    };
  }

  function closeModal() {
    adminModal.classList.remove("open");
    adminModalBackdrop.classList.remove("open");
    document.body.style.overflow = "";
    setTimeout(() => { adminModal.hidden = true; adminModalBackdrop.hidden = true; }, 300);
  }

  async function openDuelModal(id) {
    const { fetchAdminOverview, saveDuel } = await import("./firebase-client.js");
    const data = await fetchAdminOverview();
    const duel = data.duels?.find(d => d.id === id);
    if (!duel) return;
    openModal("Edit Duel", `
      <input type="hidden" name="id" value="${escapeHtml(duel.id)}" />
      <div class="form-row"><div class="form-group"><label class="form-label">Player A</label><input class="form-input" name="playerA" value="${escapeHtml(duel.playerA)}" required /></div><div class="form-group"><label class="form-label">Player B</label><input class="form-input" name="playerB" value="${escapeHtml(duel.playerB)}" required /></div></div>
      <div class="form-row"><div class="form-group"><label class="form-label">City</label><input class="form-input" name="city" value="${escapeHtml(duel.city)}" /></div><div class="form-group"><label class="form-label">Target Reps</label><input class="form-input" name="targetReps" type="number" value="${duel.targetReps}" min="1" /></div></div>
      <div class="form-row"><div class="form-group"><label class="form-label">Duration (sec)</label><input class="form-input" name="durationSec" type="number" value="${duel.durationSec}" min="10" /></div><div class="form-group"><label class="form-label">Status</label><select class="form-input" name="status"><option value="live" ${duel.status==="live"?"selected":""}>Live</option><option value="scheduled" ${duel.status==="scheduled"?"selected":""}>Scheduled</option><option value="completed" ${duel.status==="completed"?"selected":""}>Completed</option><option value="flagged" ${duel.status==="flagged"?"selected":""}>Flagged</option></select></div></div>
      <div class="form-group"><label class="checkbox-wrapper"><input type="checkbox" name="verified" ${duel.verified?"checked":""} /><span class="checkbox-box"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="checkbox-label">Verified</span></label></div>
    `, async (data) => {
      const obj = {
        playerA: data.playerA, playerB: data.playerB, city: data.city,
        targetReps: Number(data.targetReps), durationSec: Number(data.durationSec),
        status: data.status, verified: data.verified === "on"
      };
      await saveDuel(data.id, obj);
    });
  }

  /* --- Event Listeners --- */
  const sidebar = $(".admin-sidebar");
  const sidebarToggle = $("#adminSidebarToggle");
  sidebarToggle?.addEventListener("click", () => {
    const open = sidebar?.classList.toggle("open");
    sidebarToggle.setAttribute("aria-expanded", String(!!open));
  });

  adminLoginForm?.addEventListener("submit", e => { e.preventDefault(); doAdminLogin(adminLoginForm.email.value.trim(), adminLoginForm.password.value); });
  adminSignOut?.addEventListener("click", doAdminSignOut);
  adminNavItems.forEach(item => item.addEventListener("click", () => {
    loadView(item.dataset.view);
    if (sidebar?.classList.contains("open")) {
      sidebar.classList.remove("open");
      sidebarToggle?.setAttribute("aria-expanded", "false");
    }
  }));
  adminModalClose?.addEventListener("click", closeModal);
  adminModalCancel?.addEventListener("click", closeModal);
  adminModalBackdrop?.addEventListener("click", closeModal);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !adminModal.hidden) closeModal(); });

  $("#btnSeedData")?.addEventListener("click", async () => {
    if (!confirm("Seed default data? This will overwrite existing data.")) return;
    try {
      const { seedDefaultData } = await import("./firebase-client.js");
      await seedDefaultData();
      showToast("Seeded!");
      loadOverview();
    } catch (err) {
      showToast(err.message || "Failed to seed data", "error");
    }
  });
  $("#btnRefreshOverview")?.addEventListener("click", loadOverview);
  $("#btnWaitlistQuickAdd")?.addEventListener("click", async () => {
    const email = $("#waitlistQuickAddEmail").value.trim();
    if (!email) return;
    try {
      const { waitlistQuickAdd } = await import("./firebase-client.js");
      await waitlistQuickAdd(email);
      showToast("Added");
      $("#waitlistQuickAddEmail").value = "";
      loadWaitlist();
    } catch (err) {
      showToast(err.message || "Failed to add waitlist entry", "error");
    }
  });
  $("#btnWaitlistBulkInvite")?.addEventListener("click", async () => {
    try {
      const { waitlistBulkInvite } = await import("./firebase-client.js");
      const res = await waitlistBulkInvite();
      showToast(`Invited ${res.updated} users`);
      loadWaitlist();
    } catch (err) {
      showToast(err.message || "Failed to bulk invite", "error");
    }
  });
  $("#btnRefreshWaitlist")?.addEventListener("click", loadWaitlist);
  $("#leaderboardPeriod")?.addEventListener("change", loadLeaderboard);
  $("#btnLeaderboardAdd")?.addEventListener("click", () => openModal("Add Leaderboard Entry", `
    <div class="form-row"><div class="form-group"><label class="form-label">Period</label><select class="form-input" name="period"><option value="week">Week</option><option value="all">All Time</option></select></div><div class="form-group"><label class="form-label">Initials</label><input class="form-input" name="initials" maxlength="3" required /></div></div>
    <div class="form-group"><label class="form-label">Name</label><input class="form-input" name="name" required /></div>
    <div class="form-row"><div class="form-group"><label class="form-label">City</label><input class="form-input" name="city" /></div><div class="form-group"><label class="form-label">Win %</label><input class="form-input" name="winPct" type="number" min="0" max="100" value="0" /></div></div>
    <div class="form-row"><div class="form-group"><label class="form-label">Streak</label><input class="form-input" name="streak" type="number" min="0" value="0" /></div><div class="form-group"><label class="form-label">Reps</label><input class="form-input" name="reps" type="number" min="0" value="0" /></div></div>
  `, async (data) => { const { saveLeaderboardEntry } = await import("./firebase-client.js"); await saveLeaderboardEntry(data.period, "", { initials: data.initials.toUpperCase(), name: data.name, city: data.city.toUpperCase(), winPct: Number(data.winPct), streak: Number(data.streak), reps: Number(data.reps) }); }));
  $("#btnRefreshLeaderboard")?.addEventListener("click", loadLeaderboard);
  $("#btnDuelAdd")?.addEventListener("click", () => openModal("Add Duel", `
    <div class="form-row"><div class="form-group"><label class="form-label">Player A</label><input class="form-input" name="playerA" required /></div><div class="form-group"><label class="form-label">Player B</label><input class="form-input" name="playerB" required /></div></div>
    <div class="form-row"><div class="form-group"><label class="form-label">City</label><input class="form-input" name="city" /></div><div class="form-group"><label class="form-label">Target Reps</label><input class="form-input" name="targetReps" type="number" min="1" value="50" /></div></div>
    <div class="form-row"><div class="form-group"><label class="form-label">Duration (sec)</label><input class="form-input" name="durationSec" type="number" min="10" value="90" /></div><div class="form-group"><label class="form-label">Status</label><select class="form-input" name="status"><option value="scheduled">Scheduled</option><option value="live">Live</option><option value="completed">Completed</option></select></div></div>
    <div class="form-group"><label class="checkbox-wrapper"><input type="checkbox" name="verified" /><span class="checkbox-box"><svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg></span><span class="checkbox-label">Verified</span></label></div>
  `, async (data) => { const { saveDuel } = await import("./firebase-client.js"); await saveDuel("", { playerA: data.playerA, playerB: data.playerB, city: data.city.toUpperCase(), targetReps: Number(data.targetReps), durationSec: Number(data.durationSec), status: data.status, verified: data.verified === "on" }); }));
  $("#btnRefreshDuels")?.addEventListener("click", loadDuels);
  $("#btnAnnDisable")?.addEventListener("click", async () => {
    try {
      const { saveAnnouncement } = await import("./firebase-client.js");
      await saveAnnouncement({ enabled: false });
      showToast("Disabled");
      loadAnnouncement();
    } catch (err) {
      showToast(err.message || "Failed to disable announcement", "error");
    }
  });
  $("#announcementForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const { saveAnnouncement } = await import("./firebase-client.js");
      const formData = new FormData(e.target);
      const obj = Object.fromEntries(formData);
      obj.enabled = obj.enabled === "on";
      await saveAnnouncement(obj);
      showToast("Saved");
    } catch (err) {
      showToast(err.message || "Failed to save announcement", "error");
    }
  });
  $("#controlsForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const { saveControls } = await import("./firebase-client.js");
      const obj = {};
      e.target.querySelectorAll("input[type='checkbox'][name]").forEach(el => {
        obj[el.name] = Boolean(el.checked);
      });
      await saveControls(obj);
      showToast("Saved");
    } catch (err) {
      showToast(err.message || "Failed to save controls", "error");
    }
  });

  /* --- Init --- */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { checkAuth(); });
  } else {
    checkAuth();
  }

  function escapeHtml(str) { return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
})();