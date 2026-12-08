/* RepDuels — shared interactions */
(function () {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Lenis smooth scroll */
  let lenis = null;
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

  /* Scroll progress + parallax offset */
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  document.body.appendChild(progress);

  function updateProgress() {
    const current = lenis ? lenis.scroll : window.scrollY;
    const max = lenis ? lenis.limit : document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? (current / max) * 100 : 0) + "%";
    document.documentElement.style.setProperty("--scroll", String(current));
  }

  if (lenis) {
    lenis.on("scroll", updateProgress);
  } else {
    window.addEventListener("scroll", updateProgress, { passive: true });
  }
  window.addEventListener("resize", updateProgress);
  updateProgress();

  /* Scroll-triggered entrances with stagger */
  $$(".page-hero .rise, .home-hero .rise").forEach((el) => el.classList.add("in"));

  if (!reduced && "IntersectionObserver" in window) {
    const targets = Array.from(new Set($$(
      ".rise, .section .section-label, .section h2, .section .lede, .step, " +
      ".feature-preview > div, .detail-steps article, .feature-rows article, " +
      ".rules-list > div, .fact-list > div, .board, .chart-panel, .price-card, .faq-group, " +
      ".cta-inner > *, .price-teaser > div, .compare-table"
    )));

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.style.transitionDelay = entry.target.dataset.delay + "ms";
          entry.target.classList.add("in");
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.01, rootMargin: "0px 0px 40px 0px" }
    );

    targets.forEach((el, i) => {
      if (el.classList.contains("in")) return;
      el.dataset.delay = String((i % 4) * 70);
      el.classList.add("rise");
      observer.observe(el);
    });
  } else {
    $$(".rise").forEach((el) => el.classList.add("in"));
  }

  /* Score count-up on the match card */
  let countersStarted = false;
  function startCounters() {
    if (countersStarted || reduced) return;
    countersStarted = true;
    $$(".fighter strong").forEach((el) => {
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

  /* Preloader */
  const preloader = $("#preloader");
  if (preloader) {
    const clear = () => {
      document.documentElement.classList.remove("intro");
      document.body.classList.add("loaded");
      if (lenis) lenis.start();
      startCounters();
    };

    if (reduced) {
      clear();
      preloader.remove();
    } else {
      if (lenis) lenis.stop();
      const fill = $("#preloaderFill");
      const pct = $("#preloaderPct");
      const stripe = $("#preloaderStripe");
      const start = performance.now();
      const duration = 800;

      const step = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        const value = Math.round(eased * 100);
        if (fill) fill.style.width = value + "%";
        if (pct) pct.textContent = String(value).padStart(2, "0");
        if (stripe) stripe.style.transform = "scaleX(" + value / 100 + ")";

        if (p < 1) {
          requestAnimationFrame(step);
          return;
        }
        clear();
        preloader.classList.add("done");
        setTimeout(() => preloader.remove(), 900);
      };
      requestAnimationFrame(step);
    }
  } else {
    document.documentElement.classList.remove("intro");
    document.body.classList.add("loaded");
    startCounters();
  }

  /* Mobile menu */
  const toggle = $("#menuToggle");
  const links = $("#navLinks");

  if (toggle && links) {
    function closeMenu() {
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    $$("#navLinks a").forEach((link) => link.addEventListener("click", closeMenu));
    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  /* Leaderboard tabs */
  const tabs = $$(".tab");
  if (tabs.length) {
    const rows = $$(".board-row");
    const select = (period) => {
      tabs.forEach((tab) => {
        const active = tab.dataset.tab === period;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      rows.forEach((row) => { row.hidden = row.dataset.period !== period; });
    };
    tabs.forEach((tab) => tab.addEventListener("click", () => select(tab.dataset.tab)));
    select("week");
  }

  /* Pricing cycle */
  const billingButtons = $$(".billing-btn");
  if (billingButtons.length) {
    billingButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const cycle = button.dataset.cycle;
        billingButtons.forEach((btn) => btn.classList.toggle("active", btn === button));
        $$(".amount").forEach((amount) => {
          if (amount.dataset[cycle] !== undefined) amount.textContent = amount.dataset[cycle];
        });
        $$(".price small").forEach((small) => {
          if (small.classList.contains("period")) {
            small.textContent = cycle === "annual" ? "/ mo, billed yearly" : "/ month";
          }
        });
      });
    });
  }

  /* FAQ accordion — one section open at a time */
  $$(".faq-q").forEach((question) => {
    question.addEventListener("click", () => {
      const item = question.closest(".faq-item");
      const shouldOpen = !item.classList.contains("open");
      $$(".faq-item").forEach((other) => {
        other.classList.remove("open");
        $(".faq-q", other).setAttribute("aria-expanded", "false");
      });
      if (shouldOpen) {
        item.classList.add("open");
        question.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* Invite form */
  const form = $("#signupForm");
  if (form) {
    const input = $("#email");
    const note = $("#formNote");
    const original = note.textContent;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (form.dataset.firebaseManaged === "true" || form.hasAttribute("data-firebase-form") || document.querySelector('script[src*="firebase-client"]')) {
        return;
      }
      const value = input.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      input.classList.toggle("invalid", !valid);
      if (!valid) {
        note.textContent = "That address doesn't look right. Mind checking it?";
        note.classList.remove("success");
        input.focus();
        return;
      }
      note.textContent = "You're on the list. We'll find you a rival.";
      note.classList.add("success");
      form.reset();
    });

    input.addEventListener("input", () => {
      input.classList.remove("invalid");
      if (!note.classList.contains("success")) note.textContent = original;
    });
  }

  /* Cookie consent banner */
  const COOKIE_KEY = "repduels_cookie_consent";
  function readCookieConsent() {
    try { return localStorage.getItem(COOKIE_KEY); } catch (e) { return null; }
  }
  function saveCookieConsent(choice) {
    try {
      localStorage.setItem(COOKIE_KEY, JSON.stringify({
        choice,
        updatedAt: new Date().toISOString(),
      }));
    } catch (e) { /* storage blocked */ }
  }
  function showCookieBanner() {
    let banner = $("#cookieBanner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "cookieBanner";
      banner.className = "cookie-banner";
      banner.setAttribute("role", "dialog");
      banner.setAttribute("aria-label", "Cookie preferences");
      banner.innerHTML =
        '<div class="cookie-banner-inner">' +
          '<div class="cookie-banner-copy">' +
            "<strong>Cookies &amp; local storage</strong>" +
            '<p>RepDuels uses essential storage for your session and optional analytics to improve duel reliability. <a href="privacy.html">Read privacy policy</a>.</p>' +
          "</div>" +
          '<div class="cookie-banner-actions">' +
            '<button type="button" class="cookie-btn cookie-btn-ghost" data-cookie-choice="essential">Essential only</button>' +
            '<button type="button" class="cookie-btn cookie-btn-primary" data-cookie-choice="all">Accept all</button>' +
          "</div>" +
        "</div>";
      document.body.appendChild(banner);
      $$("[data-cookie-choice]", banner).forEach((btn) => {
        btn.addEventListener("click", () => {
          saveCookieConsent(btn.dataset.cookieChoice);
          banner.hidden = true;
        });
      });
    }
    banner.hidden = false;
  }

  if (!readCookieConsent()) {
    showCookieBanner();
  }
  $$("[data-cookie-settings]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      showCookieBanner();
    });
  });

  /* Footer year */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
