/* RepDuels — Clean Minimalist Interactions */
(function () {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --- Immediate Preloader Failsafe --- */
  (function initPreloaderNow() {
    const preloader = $("#preloader");
    if (!preloader) {
      document.documentElement.classList.remove("intro");
      document.body.classList.add("loaded");
      return;
    }
    const fill = $("#preloaderFill");
    const pct = $("#preloaderPct");
    const stripe = $("#preloaderStripe");
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      document.documentElement.classList.remove("intro");
      document.body.classList.add("loaded");
      preloader.classList.add("done");
      setTimeout(() => { try { preloader.remove(); } catch (_) {} }, 900);
    };
    if (reduced || !fill || !pct) {
      finish();
      return;
    }
    const start = performance.now();
    const duration = 800;
    const step = (now) => {
      try {
        const p = Math.min((now - start) / duration, 1);
        const value = Math.round((1 - Math.pow(1 - p, 3)) * 100);
        fill.style.width = value + "%";
        pct.textContent = String(value).padStart(2, "0");
        if (stripe) stripe.style.transform = "scaleX(" + value / 100 + ")";
        if (p < 1) { requestAnimationFrame(step); return; }
        finish();
      } catch (_) {
        finish();
      }
    };
    requestAnimationFrame(step);
    setTimeout(finish, 2500);
  })();

  /* --- Lenis Smooth Scroll --- */
  let lenis = null;
  try {
    if (typeof Lenis !== "undefined" && !reduced) {
      lenis = new Lenis({
        autoRaf: true,
        anchors: true,
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.15,
      });
    }
  } catch (e) {
    console.warn("[RepDuels] Lenis failed to initialize:", e);
    lenis = null;
  }

  /* --- Ambient Cursor Glow --- */
  if (window.matchMedia("(pointer: fine)").matches && !reduced) {
    window.addEventListener("pointermove", (event) => {
      document.body.style.setProperty("--mx", event.clientX + "px");
      document.body.style.setProperty("--my", event.clientY + "px");
    }, { passive: true });
  }

  /* --- Scroll Progress & Header --- */
  const header = $(".site-header");
  const progressBar = document.createElement("div");
  progressBar.className = "scroll-progress";
  progressBar.id = "scrollProgress";
  document.body.appendChild(progressBar);

  function updateProgress() {
    const current = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.width = (max > 0 ? (current / max) * 100 : 0) + "%";
    document.documentElement.style.setProperty("--scroll", String(current));
    if (header) header.classList.toggle("scrolled", current > 18);
    updateParallax();
    updateTrace(current);
    updateSequence(current);
  }

  const parallaxItems = $$("[data-parallax]");
  if (lenis) lenis.on("scroll", updateProgress);
  else window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();

  /* --- Parallax Elements --- */
  function updateParallax() {
    if (reduced || !parallaxItems.length) return;
    const half = window.innerHeight / 2;
    parallaxItems.forEach(el => {
      const rect = el.getBoundingClientRect();
      const speed = parseFloat(el.dataset.parallax || "-0.04");
      const offset = (rect.top + rect.height / 2 - half) * speed;
      el.style.setProperty("--py", offset.toFixed(1) + "px");
    });
  }

  /* --- Hero Trace Animation --- */
  const heroSection = $(".home-hero");
  const heroVisual = $(".hero-visual");
  function updateTrace(current) {
    if (reduced || !heroSection || !heroVisual) return;
    const distance = Math.max(1, heroSection.offsetHeight);
    const p = Math.min(1, Math.max(0, (current + window.innerHeight * 0.55) / distance));
    heroVisual.style.setProperty("--trace", p.toFixed(3));
  }

  /* --- Duel Scroll Sequence --- */
  const duelSection = $(".duel-scroll");
  const duelSticky = $(".duel-sticky");
  const duelSteps = $$(".duel-step");
  const duelButtons = $$("[data-duel-jump]");
  const duelCopy = $(".duel-copy");
  const duelLiveYou = $(".duel-live-you");
  const duelLiveThem = $(".duel-live-them");
  const duelTime = $(".duel-time");
  const duelForm = $(".duel-form");
  const arenaReps = $(".arena-reps");
  const consoleStatus = $(".console-status");
  let lastDuelStep = -1;

  function sequenceEnabled() {
    return !reduced && duelSection && window.innerWidth > 980;
  }

  function updateSequence(current) {
    if (!sequenceEnabled()) return;
    const top = duelSection.offsetTop;
    const distance = Math.max(1, duelSection.offsetHeight - window.innerHeight);
    const p = Math.min(1, Math.max(0, (current - top) / distance));
    duelSticky.style.setProperty("--duel-progress", p.toFixed(4));

    const step = Math.min(3, Math.floor(p * 4));
    if (step !== lastDuelStep) {
      lastDuelStep = step;
      duelSteps.forEach((el, i) => el.classList.toggle("active", i === step));
      duelButtons.forEach((el, i) => el.classList.toggle("active", i === step));
      if (duelCopy) duelCopy.dataset.step = String(step + 1).padStart(2, "0");
      if (consoleStatus) consoleStatus.textContent = ["CONNECTING", "LOCKED IN", "COUNTING", "VERIFIED"][step];
    }

    const you = Math.round(p * 42);
    const them = Math.round(p * 38);
    if (duelLiveYou) duelLiveYou.textContent = String(you).padStart(2, "0");
    if (duelLiveThem) duelLiveThem.textContent = String(them).padStart(2, "0");
    if (arenaReps) arenaReps.textContent = String(you);
    if (duelTime) {
      const left = Math.max(0, Math.round(90 - p * 90));
      duelTime.textContent = String(Math.floor(left / 60)).padStart(2, "0") + ":" + String(left % 60).padStart(2, "0");
    }
    if (duelForm) duelForm.textContent = Math.round(100 - p * 4) + "%";
    if (duelSticky) {
      duelSticky.style.setProperty("--you-bar", (you / 50).toFixed(3));
      duelSticky.style.setProperty("--them-bar", (them / 50).toFixed(3));
    }
  }

  duelButtons.forEach(button => {
    button.addEventListener("click", () => {
      if (!sequenceEnabled()) return;
      const index = Number(button.dataset.duelJump);
      const top = duelSection.offsetTop;
      const distance = Math.max(1, duelSection.offsetHeight - window.innerHeight);
      const target = top + distance * (index === 3 ? 1 : index / 4 + 0.02);
      if (lenis) lenis.scrollTo(target, { duration: 0.9 });
      else window.scrollTo({ top: target, behavior: "smooth" });
    });
  });

  /* --- Scroll-triggered Entrances --- */
  $$(".page-hero .rise, .home-hero .rise").forEach(el => el.classList.add("in"));

  if (!reduced && "IntersectionObserver" in window) {
    const targets = Array.from(new Set($$(
      ".rise, .section .section-label, .section h2, .section .lede, .step, " +
      ".feature-preview > div, .detail-steps article, .feature-rows article, " +
      ".rules-list > div, .fact-list > div, .board, .chart-panel, .price-card, .faq-group, " +
      ".cta-inner > *, .price-teaser > div, .compare-table"
    )));

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.style.transitionDelay = entry.target.dataset.delay + "ms";
        entry.target.classList.add("in");
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.01, rootMargin: "0px 0px 40px 0px" });

    targets.forEach((el, i) => {
      if (el.classList.contains("in")) return;
      el.dataset.delay = String((i % 4) * 70);
      el.classList.add("rise");
      observer.observe(el);
    });
  } else {
    $$(".rise").forEach(el => el.classList.add("in"));
  }

  /* --- Score Count-up on Match Card --- */
  let countersStarted = false;
  function startCounters() {
    if (countersStarted || reduced) return;
    countersStarted = true;
    $$(".fighter strong").forEach(el => {
      const target = parseInt(el.textContent.trim(), 10);
      if (!Number.isFinite(target)) return;
      el.textContent = "0";
      const start = performance.now();
      const duration = 1200;
      const frame = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(target * eased));
        if (p < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
  }

  /* --- Preloader --- */
  const preloader = $("#preloader");
  if (preloader) {
    const fill = $("#preloaderFill");
    const pct = $("#preloaderPct");
    const stripe = $("#preloaderStripe");

    const clear = () => {
      document.documentElement.classList.remove("intro");
      document.body.classList.add("loaded");
      if (lenis) lenis.start();
      startCounters();
    };

    const finishPreloader = () => {
      clear();
      preloader.classList.add("done");
      setTimeout(() => { try { preloader.remove(); } catch (_) {} }, 900);
    };

    if (reduced || !fill || !pct) {
      // Skip animation if reduced motion or elements missing
      finishPreloader();
    } else {
      // Native scroll remains enabled
      const start = performance.now();
      const duration = 800;

      const step = (now) => {
        try {
          const p = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - p, 3);
          const value = Math.round(eased * 100);
          if (fill) fill.style.width = value + "%";
          if (pct) pct.textContent = String(value).padStart(2, "0");
          if (stripe) stripe.style.transform = "scaleX(" + value / 100 + ")";

          if (p < 1) { requestAnimationFrame(step); return; }
          finishPreloader();
        } catch (e) {
          console.warn("[RepDuels] Preloader error:", e);
          finishPreloader();
        }
      };
      requestAnimationFrame(step);

      // Safety timeout: force finish after 3 seconds
      setTimeout(finishPreloader, 3000);
    }
  } else {
    document.documentElement.classList.remove("intro");
    document.body.classList.add("loaded");
    startCounters();
  }

  /* --- Mobile Menu --- */
  const toggle = $("#menuToggle");
  const links = $("#navLinks");
  if (toggle && links) {
    function closeMenu() { links.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
    toggle.addEventListener("click", () => { const open = links.classList.toggle("open"); toggle.setAttribute("aria-expanded", String(open)); });
    $$("#navLinks a").forEach(link => link.addEventListener("click", closeMenu));
    window.addEventListener("resize", () => { if (window.innerWidth > 900) closeMenu(); });
  }

  /* --- Leaderboard Tabs --- */
  const tabs = $$(".tab");
  if (tabs.length) {
    const rows = $$(".board-row");
    const select = (period) => {
      tabs.forEach(tab => { const active = tab.dataset.tab === period; tab.classList.toggle("active", active); tab.setAttribute("aria-selected", String(active)); });
      rows.forEach(row => { row.hidden = row.dataset.period !== period; });
    };
    tabs.forEach(tab => tab.addEventListener("click", () => select(tab.dataset.tab)));
    select("week");
  }

  /* --- Pricing Cycle --- */
  const billingButtons = $$(".billing-btn");
  if (billingButtons.length) {
    billingButtons.forEach(button => {
      button.addEventListener("click", () => {
        const cycle = button.dataset.cycle;
        billingButtons.forEach(btn => btn.classList.toggle("active", btn === button));
        $$(".amount").forEach(amount => { if (amount.dataset[cycle] !== undefined) amount.textContent = amount.dataset[cycle]; });
        $$(".price small").forEach(small => { if (small.classList.contains("period")) small.textContent = cycle === "annual" ? "/ mo, billed yearly" : "/ month"; });
      });
    });
  }

  /* --- FAQ Accordion --- */
  $$(".faq-q").forEach(question => {
    question.addEventListener("click", () => {
      const item = question.closest(".faq-item");
      const shouldOpen = !item.classList.contains("open");
      $$(".faq-item").forEach(other => { other.classList.remove("open"); $(".faq-q", other).setAttribute("aria-expanded", "false"); });
      if (shouldOpen) { item.classList.add("open"); question.setAttribute("aria-expanded", "true"); }
    });
  });

  /* --- Mobile Navigation Dock --- */
  (function initMobileDock() {
    if (document.getElementById("mobileDock")) return;
    const path = window.location.pathname.split("/").pop() || "index.html";
    const items = [
      { href: "index.html", label: "Home" },
      { href: "features.html", label: "Features" },
      { href: "leaderboard.html", label: "Board" },
      { href: "pricing.html", label: "Pricing" },
      { href: "app.html", label: "App", accent: true },
    ];
    const dock = document.getElementById("mobileDock");
    if (!dock) return;
    dock.innerHTML = items.map(item => {
      const isActive = path === item.href || (path === "" && item.href === "index.html");
      const cls = ["mobile-dock-item", isActive ? "active" : "", item.accent ? "accent" : ""].filter(Boolean).join(" ");
      return `<a class="${cls}" href="${item.href}"><span>${item.label}</span></a>`;
    }).join("");
  })();

  /* --- Auth Modal & User State --- */
  let currentUser = null;

  const authModal = $("#authModal");
  const authBackdrop = $("#authBackdrop");
  const authModalClose = $("#authModalClose");
  const authTabs = $$(".auth-tab");
  const signinForm = $("#signinForm");
  const signupForm = $("#signupForm");
  const switchToSignup = $("#switchToSignup");
  const googleSignIn = $("#googleSignIn");
  const forgotPasswordLink = $("#forgotPasswordLink");

  // Toast system
  const toastContainer = $("#toastContainer");
  function showToast(message, type = "default") {
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    toastContainer.appendChild(toast);
    setTimeout(() => { toast.style.animation = "slideIn 0.3s ease-out reverse"; setTimeout(() => toast.remove(), 300); }, 4000);
  }

  function escapeHtml(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function openAuthModal(tab = "signin") {
    authModal.hidden = false;
    authBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => { authModal.classList.add("open"); authBackdrop.classList.add("open"); }, 10);
    switchAuthTab(tab);
  }

  function closeAuthModal() {
    authModal.classList.remove("open");
    authBackdrop.classList.remove("open");
    document.body.style.overflow = "";
    setTimeout(() => { authModal.hidden = true; authBackdrop.hidden = true; }, 300);
    signinForm.reset();
    signupForm.reset();
    $$(".form-input").forEach(el => el.classList.remove("error"));
  }

  function switchAuthTab(tab) {
    authTabs.forEach(t => { const active = t.dataset.tab === tab; t.classList.toggle("active", active); t.setAttribute("aria-selected", String(active)); });
    if (tab === "signin") { signinForm.hidden = false; signupForm.hidden = true; }
    else { signinForm.hidden = true; signupForm.hidden = false; }
  }

  authTabs.forEach(tab => tab.addEventListener("click", () => switchAuthTab(tab.dataset.tab)));
  authModalClose?.addEventListener("click", closeAuthModal);
  authBackdrop?.addEventListener("click", closeAuthModal);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !authModal.hidden) closeAuthModal(); });

  switchToSignup?.addEventListener("click", e => { e.preventDefault(); switchAuthTab("signup"); });

  // Handle auth forms
  async function handleSignIn(e) {
    e.preventDefault();
    const btn = signinForm.querySelector('button[type="submit"]');
    const email = $("#signinEmail").value.trim();
    const password = $("#signinPassword").value;
    if (!email || !password) return;

    btn.classList.add("loading");
    try {
      const { signInUser } = await import("./firebase-client.js");
      await signInUser(email, password);
      closeAuthModal();
      showToast("Welcome back!", "success");
    } catch (err) {
      showToast(err.message || "Sign in failed", "error");
    } finally {
      btn.classList.remove("loading");
    }
  }

  async function handleSignUp(e) {
    e.preventDefault();
    const btn = signupForm.querySelector('button[type="submit"]');
    const displayName = $("#signupDisplayName").value.trim();
    const email = $("#signupEmail").value.trim();
    const password = $("#signupPassword").value;
    if (!displayName || !email || !password) return;

    btn.classList.add("loading");
    try {
      const { signUpUser } = await import("./firebase-client.js");
      await signUpUser(email, password, displayName);
      closeAuthModal();
      showToast("Account created! Welcome to RepDuels.", "success");
    } catch (err) {
      showToast(err.message || "Sign up failed", "error");
    } finally {
      btn.classList.remove("loading");
    }
  }

  async function handleGoogleSignIn() {
    const btn = googleSignIn;
    btn.classList.add("loading");
    try {
      const { signInWithGoogle } = await import("./firebase-client.js");
      await signInWithGoogle();
      closeAuthModal();
      showToast("Signed in with Google!", "success");
    } catch (err) {
      showToast(err.message || "Google sign in failed", "error");
    } finally {
      btn.classList.remove("loading");
    }
  }

  async function handleForgotPassword(e) {
    e.preventDefault();
    const email = $("#signinEmail").value.trim();
    if (!email) { showToast("Enter your email first", "warning"); return; }
    try {
      const { sendPasswordReset } = await import("./firebase-client.js");
      await sendPasswordReset(email);
      showToast("Password reset email sent!", "success");
    } catch (err) { showToast(err.message || "Failed to send reset email", "error"); }
  }

  signinForm?.addEventListener("submit", handleSignIn);
  signupForm?.addEventListener("submit", handleSignUp);
  googleSignIn?.addEventListener("click", handleGoogleSignIn);
  forgotPasswordLink?.addEventListener("click", handleForgotPassword);

  // Listen for auth state changes
  if (typeof onAuthStateChange === "function") {
    onAuthStateChange(user => {
      currentUser = user;
      updateUIForAuth(user);
    });
  } else {
    // Fallback: check stored session
    import("./firebase-client.js")
      .then(({ getCurrentUser }) => {
        const user = getCurrentUser();
        if (user) updateUIForAuth(user);
      })
      .catch(() => {});
  }

  function updateUIForAuth(user) {
    const dashboard = $("#userDashboard");
    const userDisplayName = $("#userDisplayName");
    const userStreak = $("#userStreak");
    const userTotalReps = $("#userTotalReps");
    const userElo = $("#userElo");

    if (user) {
      if (dashboard) dashboard.hidden = false;
      if (userDisplayName) userDisplayName.textContent = user.displayName || "Athlete";
      // In a real app, fetch user stats from Firestore
      if (userStreak) userStreak.textContent = "7";
      if (userTotalReps) userTotalReps.textContent = "342";
      if (userElo) userElo.textContent = "1,247";
    } else {
      if (dashboard) dashboard.hidden = true;
    }
  }

  // Expose openAuthModal globally for CTA buttons
  window.openAuthModal = openAuthModal;

  // Add auth triggers to CTA buttons
  $$('a[href="app.html"]').forEach(link => {
    link.addEventListener("click", e => {
      if (!currentUser) {
        e.preventDefault();
        openAuthModal("signup");
      }
    });
  });

  // Footer year
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();