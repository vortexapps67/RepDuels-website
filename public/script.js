/* RepDuels — Clean Minimalist Interactions */
(function () {
  "use strict";

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --- Ambient Cursor Glow --- */
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (canHover && !reduced) {
    window.addEventListener("pointermove", (event) => {
      document.body.style.setProperty("--mx", event.clientX + "px");
      document.body.style.setProperty("--my", event.clientY + "px");
    }, { passive: true });
  }

  /* --- Scroll Progress & Header --- */
  const header = $(".site-header");
  let progressBar = $("#scrollProgress");
  if (!progressBar) {
    progressBar = document.createElement("div");
    progressBar.className = "scroll-progress";
    progressBar.id = "scrollProgress";
    progressBar.setAttribute("aria-hidden", "true");
    document.body.appendChild(progressBar);
  }

  function updateProgress() {
    const current = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, current / max)) : 0;
    progressBar.style.width = (p * 100) + "%";
    document.documentElement.style.setProperty("--scroll", String(current));
    document.documentElement.style.setProperty("--scroll-p", p.toFixed(4));
    if (header) header.classList.toggle("scrolled", current > 18);
    updateParallax();
    updateTrace(current);
    updateSequence(current);
  }

  /* --- Lenis Smooth Scroll --- */
  let lenis = null;
  try {
    if (typeof Lenis !== "undefined" && !reduced) {
      lenis = new Lenis({
        duration: 1.1,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 0.9,
        touchMultiplier: 1.15,
      });
      const raf = (time) => {
        lenis.raf(time);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }
  } catch (e) {
    console.warn("[RepDuels] Lenis failed to initialize:", e);
    lenis = null;
  }

  const parallaxItems = $$("[data-parallax]");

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

  if (lenis) lenis.on("scroll", updateProgress);
  else window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();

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

  /* --- Preloader (only on initial website open) --- */
  const preloader = $("#preloader");
  let alreadyLoaded = false;
  try {
    alreadyLoaded = sessionStorage.getItem("repduels_loaded") === "1";
  } catch (_) {}

  if (preloader && !alreadyLoaded) {
    const fill = $("#preloaderFill");
    const pct = $("#preloaderPct");
    const stripe = $("#preloaderStripe");

    const clear = () => {
      document.documentElement.classList.remove("intro");
      document.body.classList.add("loaded");
      try { sessionStorage.setItem("repduels_loaded", "1"); } catch (_) {}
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
    if (preloader) {
      try { preloader.remove(); } catch (_) {}
    }
    document.documentElement.classList.remove("intro");
    document.body.classList.add("loaded");
    try { sessionStorage.setItem("repduels_loaded", "1"); } catch (_) {}
    startCounters();
  }

  /* --- Dock Page Enter Animation --- */
  (function applyDockPageEnter() {
    let dir = null;
    try {
      dir = sessionStorage.getItem("repduels_dock_dir");
      if (dir) sessionStorage.removeItem("repduels_dock_dir");
    } catch (_) {}
    const mainEl = document.querySelector("main");
    if (mainEl && (dir === "next" || dir === "prev")) {
      mainEl.classList.add(dir === "next" ? "dock-enter-next" : "dock-enter-prev");
    }
  })();

  /* --- Mobile Menu --- */
  const toggle = $("#menuToggle");
  const links = $("#navLinks");
  if (toggle && links) {
    function closeMenu(restoreFocus = false) {
      if (!links.classList.contains("open")) return;
      links.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      if (restoreFocus) toggle.focus();
    }
    toggle.addEventListener("click", () => {
      const open = links.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$("#navLinks a").forEach(link => link.addEventListener("click", () => closeMenu(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeMenu(true);
    });
    window.addEventListener("resize", () => { if (window.innerWidth > 1024) closeMenu(false); });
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
        $$(".price small.period").forEach(small => {
          if (small.dataset.fixed === "true") return;
          const card = small.closest(".price-card");
          const amt = card ? $(".amount", card) : null;
          if (amt && amt.dataset.monthly !== undefined && amt.dataset.monthly === amt.dataset.annual) return;
          if (small.dataset[cycle] !== undefined) {
            small.textContent = small.dataset[cycle];
          } else {
            small.textContent = cycle === "annual" ? "/ wk, billed yearly" : "/ week";
          }
        });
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
    const dock = document.getElementById("mobileDock");
    if (!dock || dock.children.length > 0) return;

    if (!document.getElementById("liquidGlassRefract")) {
      const svgNS = "http://www.w3.org/2000/svg";
      const filterSvg = document.createElementNS(svgNS, "svg");
      filterSvg.setAttribute("class", "dock-svg-filters");
      filterSvg.setAttribute("aria-hidden", "true");
      filterSvg.setAttribute("width", "0");
      filterSvg.setAttribute("height", "0");
      filterSvg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;";
      filterSvg.innerHTML =
        '<defs>' +
          '<filter id="liquidGlassRefract" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">' +
            '<feImage id="liquidGlassMap" href="" result="dispMap" preserveAspectRatio="none"/>' +
            '<feDisplacementMap in="SourceGraphic" in2="dispMap" scale="26" xChannelSelector="R" yChannelSelector="G"/>' +
          '</filter>' +
        '</defs>';
      document.body.appendChild(filterSvg);
    }

    const updateRefractionMap = () => {
      const feImg = document.getElementById("liquidGlassMap");
      if (!feImg) return;
      const w = Math.max(200, Math.round(dock.offsetWidth || 490));
      const h = Math.max(48, Math.round(dock.offsetHeight || 66));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const img = ctx.createImageData(w, h);
      const data = img.data;
      const r = h / 2;
      const bezel = Math.min(20, r * 0.62);

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          // Capsule SDF: distance to inner segment [r, w - r] at y = r
          const cx = Math.max(r, Math.min(w - r, x));
          const dx = x - cx;
          const dy = y - r;
          const distFromCenter = Math.hypot(dx, dy);
          const d = r - distFromCenter; // positive inside capsule

          let rx = 128;
          let gy = 128;
          if (d >= 0 && d < bezel && distFromCenter > 0.001) {
            const t = 1 - d / bezel;
            const strength = Math.pow(t, 1.85);
            const nx = -dx / distFromCenter;
            const ny = -dy / distFromCenter;
            rx = Math.round(128 + nx * strength * 127);
            gy = Math.round(128 + ny * strength * 127);
          }
          const idx = (y * w + x) * 4;
          data[idx] = rx;
          data[idx + 1] = gy;
          data[idx + 2] = 128;
          data[idx + 3] = 255;
        }
      }
      ctx.putImageData(img, 0, 0);
      feImg.setAttribute("href", canvas.toDataURL("image/png"));
    };

    const path = window.location.pathname.split("/").pop() || "index.html";
    const items = [
      {
        href: "index.html",
        label: "Home",
        tooltip: "Home",
        icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6h-5v6H4a1 1 0 0 1-1-1z"/></svg>',
      },
      {
        href: "how-it-works.html",
        label: "Guide",
        tooltip: "How It Works",
        icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v17H4.5A2.5 2.5 0 0 0 2 22V5.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v17h6.5a2.5 2.5 0 0 1 2.5 2.5V5.5z"/></svg>',
      },
      {
        href: "features.html",
        label: "Features",
        tooltip: "Features",
        icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
      },
      {
        href: "leaderboard.html",
        label: "Board",
        tooltip: "Leaderboard",
        icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>',
      },
      {
        href: "pricing.html",
        label: "Pricing",
        tooltip: "Pricing",
        icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7.2" cy="7.2" r="1.4"/></svg>',
      },
      {
        href: "app.html",
        label: "App",
        tooltip: "Launch App",
        accent: true,
        icon: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
      },
    ];

    const matchesPath = (href) =>
      path === href || path === href.replace(/\.html$/, "") || (path === "" && href === "index.html");

    dock.innerHTML =
      '<div class="dock-lens-pill" aria-hidden="true"></div>' +
      items.map((item, idx) => {
        const isActive = matchesPath(item.href);
        const cls = ["mobile-dock-item", isActive ? "active" : "", item.accent ? "accent" : ""].filter(Boolean).join(" ");
        return `<a class="${cls}" href="${item.href}" data-dock-idx="${idx}"${isActive ? ' aria-current="page"' : ""}>` +
          `<span class="dock-tooltip" role="tooltip">${item.tooltip}</span>` +
          `<span class="dock-icon">${item.icon}</span>` +
          `<span class="dock-label">${item.label}</span>` +
          `<span class="dock-active-dot" aria-hidden="true"></span>` +
        `</a>`;
      }).join("");

    const lensPill = dock.querySelector(".dock-lens-pill");
    const itemEls = Array.from(dock.querySelectorAll(".mobile-dock-item"));
    dock.style.setProperty("--dock-mx", "50%");
    dock.style.setProperty("--dock-my", "50%");
    itemEls.forEach(el => el.style.setProperty("--dock-scale", "1"));
    requestAnimationFrame(updateRefractionMap);
    if (typeof ResizeObserver === "function") {
      const ro = new ResizeObserver(() => updateRefractionMap());
      ro.observe(dock);
    }

    if (canHover && !reduced && itemEls.length > 0) {
      const MAX_SCALE = 1.15;
      const RADIUS = 118;
      const scales = itemEls.map(() => 1);
      const targetScales = itemEls.map(() => 1);
      const velocities = itemEls.map(() => 0);
      let rafId = null;
      let lastTime = 0;

      const step = (now) => {
        const dt = lastTime ? Math.min(0.032, (now - lastTime) / 1000) : 0.016;
        lastTime = now;
        let moving = false;

        for (let i = 0; i < itemEls.length; i++) {
          const diff = targetScales[i] - scales[i];
          if (Math.abs(diff) < 0.0005 && Math.abs(velocities[i]) < 0.001) {
            if (scales[i] !== targetScales[i]) {
              scales[i] = targetScales[i];
              itemEls[i].style.setProperty("--dock-scale", scales[i].toFixed(4));
            }
            velocities[i] = 0;
            continue;
          }
          const force = diff * 280;
          velocities[i] = (velocities[i] + force * dt) * Math.exp(-24 * dt);
          scales[i] += velocities[i] * dt;
          itemEls[i].style.setProperty("--dock-scale", scales[i].toFixed(4));
          moving = true;
        }

        if (moving) {
          rafId = requestAnimationFrame(step);
        } else {
          rafId = null;
          lastTime = 0;
        }
      };

      const startLoop = () => {
        if (rafId === null) {
          lastTime = 0;
          rafId = requestAnimationFrame(step);
        }
      };

      dock.addEventListener("mousemove", (e) => {
        if (dock.classList.contains("pill-dragging")) return;
        const rect = dock.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const mx = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
        const my = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
        dock.style.setProperty("--dock-mx", mx.toFixed(1) + "%");
        dock.style.setProperty("--dock-my", my.toFixed(1) + "%");

        const pointerX = e.clientX - rect.left;
        for (let i = 0; i < itemEls.length; i++) {
          const el = itemEls[i];
          const centerX = el.offsetLeft + el.offsetWidth * 0.5;
          const dist = Math.abs(pointerX - centerX);
          if (dist < RADIUS) {
            const falloff = 0.5 * (1 + Math.cos((Math.PI * dist) / RADIUS));
            targetScales[i] = 1 + (MAX_SCALE - 1) * falloff;
          } else {
            targetScales[i] = 1;
          }
        }
        startLoop();
      }, { passive: true });

      dock.addEventListener("mouseleave", () => {
        dock.style.setProperty("--dock-mx", "50%");
        dock.style.setProperty("--dock-my", "50%");
        for (let i = 0; i < targetScales.length; i++) {
          targetScales[i] = 1;
        }
        startLoop();
      }, { passive: true });
    }

    /* --- Apple-style Grabbable & Draggable Glass Pill --- */
    const activeIdx = items.findIndex(item => matchesPath(item.href));
    let pillX = 0;
    let pillW = 72;
    let suppressNextClick = false;

    const positionPillToIndex = (idx) => {
      const target = itemEls[Math.max(0, idx)] || itemEls[0];
      if (!target || !lensPill) return;
      pillX = target.offsetLeft;
      pillW = target.offsetWidth;
      lensPill.style.setProperty("--pill-x", pillX.toFixed(1) + "px");
      lensPill.style.setProperty("--pill-w", pillW.toFixed(1) + "px");
    };

    const navigateToDockIndex = (targetIdx) => {
      const item = items[targetIdx];
      const link = itemEls[targetIdx];
      if (!item || !link) return;
      positionPillToIndex(targetIdx);

      if (targetIdx === activeIdx) {
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const dir = (activeIdx === -1 || targetIdx >= activeIdx) ? "next" : "prev";
      try {
        sessionStorage.setItem("repduels_dock_dir", dir);
        sessionStorage.setItem("repduels_loaded", "1");
      } catch (_) {}

      itemEls.forEach(el => el.classList.remove("active", "is-pill-target"));
      link.classList.add("active");

      const mainEl = document.querySelector("main");
      if (mainEl && !reduced) {
        mainEl.classList.remove("dock-enter-next", "dock-enter-prev");
        mainEl.classList.add(dir === "next" ? "dock-leave-next" : "dock-leave-prev");
        setTimeout(() => { window.location.href = item.href; }, 210);
      } else {
        window.location.href = item.href;
      }
    };

    requestAnimationFrame(() => positionPillToIndex(activeIdx >= 0 ? activeIdx : 0));
    window.addEventListener("resize", () => positionPillToIndex(activeIdx >= 0 ? activeIdx : 0), { passive: true });

    let pillDrag = null;
    dock.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      pillDrag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        origPillX: pillX,
        active: false,
        targetIdx: activeIdx >= 0 ? activeIdx : 0,
      };
    });

    window.addEventListener("pointermove", (e) => {
      if (!pillDrag || e.pointerId !== pillDrag.pointerId || !lensPill) return;
      const moveX = e.clientX - pillDrag.startX;
      if (!pillDrag.active) {
        if (Math.abs(moveX) < 6) return;
        pillDrag.active = true;
        suppressNextClick = true;
        dock.classList.add("pill-dragging");
        itemEls.forEach(el => el.style.setProperty("--dock-scale", "1"));
        try { dock.setPointerCapture(e.pointerId); } catch (_) {}
      }

      const minX = itemEls[0] ? itemEls[0].offsetLeft : 6;
      const lastEl = itemEls[itemEls.length - 1];
      const maxX = lastEl ? (lastEl.offsetLeft + lastEl.offsetWidth - pillW) : (dock.clientWidth - pillW - 6);
      const nextX = Math.max(minX, Math.min(maxX, pillDrag.origPillX + moveX));
      pillX = nextX;
      lensPill.style.setProperty("--pill-x", nextX.toFixed(1) + "px");

      const center = nextX + pillW * 0.5;
      let bestIdx = 0;
      let bestDist = Infinity;
      itemEls.forEach((el, idx) => {
        const elCenter = el.offsetLeft + el.offsetWidth * 0.5;
        const d = Math.abs(center - elCenter);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = idx;
        }
      });
      pillDrag.targetIdx = bestIdx;
      itemEls.forEach((el, idx) => el.classList.toggle("is-pill-target", idx === bestIdx));
    });

    const endPillDrag = (e) => {
      if (!pillDrag || e.pointerId !== pillDrag.pointerId) return;
      const wasActive = pillDrag.active;
      const targetIdx = pillDrag.targetIdx;
      pillDrag = null;
      if (wasActive) {
        dock.classList.remove("pill-dragging");
        try { dock.releasePointerCapture(e.pointerId); } catch (_) {}
        itemEls.forEach(el => el.classList.remove("is-pill-target"));
        navigateToDockIndex(targetIdx);
        setTimeout(() => { suppressNextClick = false; }, 80);
      }
    };
    window.addEventListener("pointerup", endPillDrag);
    window.addEventListener("pointercancel", endPillDrag);

    // Prevent native HTML5 link dragging from hijacking pointer drag
    dock.addEventListener("dragstart", (e) => e.preventDefault());

    dock.addEventListener("click", (e) => {
      if (suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const link = e.target.closest("a.mobile-dock-item");
      if (!link) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

      e.preventDefault();
      link.classList.remove("is-pressed");
      void link.offsetWidth;
      link.classList.add("is-pressed");
      setTimeout(() => link.classList.remove("is-pressed"), 320);

      const targetIdx = Number(link.getAttribute("data-dock-idx"));
      navigateToDockIndex(targetIdx);
    });
  })();

  /* --- Auth Modal & User State --- */
  let currentUser = null;

  const authModal = $("#authModal");
  const authBackdrop = $("#authBackdrop");
  const authModalClose = $("#authModalClose");
  const authTabs = $$(".auth-tab");
  const signinForm = $("#signinForm");
  const authSignupForm = $("#authSignupForm");
  const switchToSignup = $("#switchToSignup");
  const googleSignIn = $("#googleSignIn");
  const forgotPasswordLink = $("#forgotPasswordLink");

  // Toast system
  function getToastContainer() {
    let container = $("#toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.className = "toast-container";
      container.id = "toastContainer";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }
    return container;
  }
  function showToast(message, type = "default") {
    const container = getToastContainer();
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(12px)";
      toast.style.transition = "opacity 220ms cubic-bezier(0.23, 1, 0.32, 1), transform 220ms cubic-bezier(0.23, 1, 0.32, 1)";
      setTimeout(() => toast.remove(), 240);
    }, 4000);
  }

  function escapeHtml(str) {
    return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function openAuthModal(tab = "signin") {
    if (!authModal || !authBackdrop) { window.location.href = "app.html"; return; }
    authModal.hidden = false;
    authBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => { authModal.classList.add("open"); authBackdrop.classList.add("open"); }, 10);
    switchAuthTab(tab);
  }

  function closeAuthModal() {
    if (!authModal || !authBackdrop) return;
    authModal.classList.remove("open");
    authBackdrop.classList.remove("open");
    document.body.style.overflow = "";
    setTimeout(() => { authModal.hidden = true; authBackdrop.hidden = true; }, 300);
    signinForm?.reset();
    authSignupForm?.reset();
    $$(".form-input").forEach(el => el.classList.remove("error"));
  }

  function switchAuthTab(tab) {
    authTabs.forEach(t => { const active = t.dataset.tab === tab; t.classList.toggle("active", active); t.setAttribute("aria-selected", String(active)); });
    if (!signinForm || !authSignupForm) return;
    if (tab === "signin") { signinForm.hidden = false; authSignupForm.hidden = true; }
    else { signinForm.hidden = true; authSignupForm.hidden = false; }
  }

  authTabs.forEach(tab => tab.addEventListener("click", () => switchAuthTab(tab.dataset.tab)));
  authModalClose?.addEventListener("click", closeAuthModal);
  authBackdrop?.addEventListener("click", closeAuthModal);
  document.addEventListener("keydown", e => { if (e.key === "Escape" && authModal && !authModal.hidden) closeAuthModal(); });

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
    if (!authSignupForm) return;
    const btn = authSignupForm.querySelector('button[type="submit"]');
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

  async function handleGoogleSignIn(e) {
    const btn = e?.currentTarget || googleSignIn;
    btn?.classList.add("loading");
    try {
      const { signInWithGoogle } = await import("./firebase-client.js");
      await signInWithGoogle();
      closeAuthModal();
      showToast("Signed in with Google!", "success");
    } catch (err) {
      showToast(err.message || "Google sign in failed", "error");
    } finally {
      btn?.classList.remove("loading");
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
  authSignupForm?.addEventListener("submit", handleSignUp);
  googleSignIn?.addEventListener("click", handleGoogleSignIn);
  forgotPasswordLink?.addEventListener("click", handleForgotPassword);

  const betaGoogleBtn = $("#betaGoogleBtn");
  const betaEmailBtn = $("#betaEmailBtn");
  const betaSignOutBtn = $("#betaSignOutBtn");

  betaGoogleBtn?.addEventListener("click", handleGoogleSignIn);
  betaEmailBtn?.addEventListener("click", () => openAuthModal("signin"));
  betaSignOutBtn?.addEventListener("click", async () => {
    try {
      const { signOutUser } = await import("./firebase-client.js");
      await signOutUser();
      showToast("Signed out.", "default");
    } catch (err) {
      showToast(err.message || "Failed to sign out", "error");
    }
  });

  // Hydrate Firebase client & auth state when served over HTTP(S)
  if (window.location.protocol !== "file:") {
    import("./firebase-client.js")
      .then(({ onAuthStateChange, getCurrentUser }) => {
        if (typeof onAuthStateChange === "function") {
          onAuthStateChange(user => {
            currentUser = user;
            updateUIForAuth(user);
          });
        } else if (typeof getCurrentUser === "function") {
          const user = getCurrentUser();
          currentUser = user;
          updateUIForAuth(user);
        }
      })
      .catch(() => {});
  }

  async function refreshBetaStatus(user) {
    const bodyEl = $("#betaStatusBody");
    if (!bodyEl || !user) return;
    bodyEl.innerHTML = `<p class="beta-status-desc" style="margin-bottom:0;">Checking your beta application...</p>`;

    try {
      const { fetchBetaStatus, submitWaitlistInvite } = await import("./firebase-client.js");
      const res = await fetchBetaStatus();
      const webAppUrl = escapeHtml(res.webAppUrl || "https://app.repduels.octadevs.fun/");

      if (res.accepted) {
        bodyEl.innerHTML = `
          <span class="beta-badge is-accepted">BETA ACCEPTED</span>
          <h3 class="beta-status-title">You're in the arena.</h3>
          <p class="beta-status-desc">Your beta application is approved. Launch the web app below to start dueling — Android app coming soon.</p>
          <div class="beta-status-actions">
            <a class="btn btn-primary btn-sm" href="${webAppUrl}" target="_blank" rel="noopener noreferrer">Open Web App <span aria-hidden="true" class="icon">↗</span></a>
          </div>
        `;
      } else if (res.status === "pending") {
        bodyEl.innerHTML = `
          <span class="beta-badge is-pending">PENDING REVIEW</span>
          <h3 class="beta-status-title">You're on the waitlist.</h3>
          <p class="beta-status-desc">Your application is in the queue. Invites roll out in waves — check back here anytime. Android app coming soon.</p>
        `;
      } else {
        bodyEl.innerHTML = `
          <span class="beta-badge is-none">NOT APPLIED YET</span>
          <h3 class="beta-status-title">No beta application found.</h3>
          <p class="beta-status-desc">We couldn't find a waitlist entry for <strong>${escapeHtml(user.email)}</strong>. Apply in one click below.</p>
          <div class="beta-status-actions">
            <button class="btn btn-primary btn-sm" type="button" id="betaQuickApplyBtn">Apply for Beta</button>
          </div>
        `;
        $("#betaQuickApplyBtn")?.addEventListener("click", async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          btn.textContent = "Submitting...";
          try {
            await submitWaitlistInvite(user.email, "beta-check");
            showToast("Application submitted!", "success");
            await refreshBetaStatus(user);
          } catch (err) {
            showToast(err.message || "Could not submit application", "error");
            btn.disabled = false;
            btn.textContent = "Apply for Beta";
          }
        });
      }
    } catch (err) {
      bodyEl.innerHTML = `
        <span class="beta-badge is-none">UNAVAILABLE</span>
        <p class="beta-status-desc">${escapeHtml(err.message || "Could not check beta status right now.")}</p>
        <div class="beta-status-actions">
          <button class="btn btn-secondary btn-sm" type="button" id="betaRetryBtn">Retry</button>
        </div>
      `;
      $("#betaRetryBtn")?.addEventListener("click", () => refreshBetaStatus(user));
    }
  }

  function updateUIForAuth(user) {
    const dashboard = $("#userDashboard");
    const userDisplayName = $("#userDisplayName");
    const userStreak = $("#userStreak");
    const userTotalReps = $("#userTotalReps");
    const userElo = $("#userElo");
    const betaSignedOut = $("#betaSignedOut");
    const betaSignedIn = $("#betaSignedIn");
    const betaUserEmail = $("#betaUserEmail");

    if (user) {
      if (dashboard) dashboard.hidden = false;
      if (userDisplayName) userDisplayName.textContent = user.displayName || "Athlete";
      if (userStreak) userStreak.textContent = "7";
      if (userTotalReps) userTotalReps.textContent = "342";
      if (userElo) userElo.textContent = "1,247";
      if (betaSignedOut) betaSignedOut.hidden = true;
      if (betaSignedIn) betaSignedIn.hidden = false;
      if (betaUserEmail) betaUserEmail.textContent = user.email || user.displayName || "Athlete";
      refreshBetaStatus(user);
    } else {
      if (dashboard) dashboard.hidden = true;
      if (betaSignedOut) betaSignedOut.hidden = false;
      if (betaSignedIn) betaSignedIn.hidden = true;
    }
  }

  // Expose openAuthModal globally for CTA buttons
  window.openAuthModal = openAuthModal;

  // Add auth triggers to CTA buttons (only intercept when an auth modal exists on this page)
  $$('a[href="app.html"]').forEach(link => {
    link.addEventListener("click", e => {
      if (!currentUser && authModal) {
        e.preventDefault();
        openAuthModal("signup");
      }
    });
  });

  // Footer year
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();