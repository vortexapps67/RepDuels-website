/**
 * RepDuels Chatbot — Lightweight NVIDIA-powered assistant
 * Include in any page: <script src="chatbot.js" defer></script>
 * Trigger with: window.RepDuelsChatbot.open()
 */

(function() {
  "use strict";

  const STORAGE_KEY = "repduels_chatbot_history";
  const MAX_HISTORY = 6;
  const REQUEST_TIMEOUT_MS = 15000;

  // Chatbot state
  let isOpen = false;
  let isSending = false;
  let history = [];
  let elements = {};

  function loadHistory() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          history = parsed
            .filter(
              (m) =>
                m &&
                (m.role === "user" || m.role === "assistant") &&
                typeof m.content === "string" &&
                m.content.trim().length > 0
            )
            .slice(-MAX_HISTORY);
        }
      }
    } catch {
      history = [];
    }
  }

  function saveHistory() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-MAX_HISTORY)));
    } catch { /* ignore */ }
  }

  function getLocalFallbackReply(message) {
    const q = String(message || "").toLowerCase();
    if (/(price|pricing|tier|cost|plan|pro|free|duel pass|upi|subscription|pay)/.test(q)) {
      return "RepDuels has a Free tier (3 live duels/day), Weekly Starter (₹49/wk), Monthly Pro (₹149–₹199/mo), Annual Pro (₹999–₹1,299/yr), and a lifetime Duel Pass (₹2,499). See pricing.html for full details.";
    }
    if (/(form|verif|ai|mediapipe|camera|cheat|pose|rep count)/.test(q)) {
      return "RepDuels uses on-device MediaPipe pose estimation to verify full-depth reps in real time. All video processing stays on your phone—nothing is uploaded.";
    }
    if (/(privacy|data|video|record|secure)/.test(q)) {
      return "AI pose estimation runs 100% on-device, so raw camera video never leaves your phone. Only verified rep counts and match results are synced.";
    }
    if (/(elo|rank|leaderboard|rating|matchmaking|streak)/.test(q)) {
      return "Ranked duels update your ELO rating after every 1v1 match for fair matchmaking. Climb weekly and all-time leaderboards on leaderboard.html.";
    }
    if (/(beta|join|access|waitlist|android|ios|app|download|launch)/.test(q)) {
      return "Check your beta access or join the waitlist on app.html to get invited to the next wave.";
    }
    if (/(duel|work|how|mode|blitz|casual|ranked|rule|rep)/.test(q)) {
      return "Compete in live 1v1 push-up battles (50 reps in 60s default) across Ranked, Casual, and Blitz modes with real-time AI rep verification.";
    }
    return "RepDuels is a 1v1 live push-up duel platform with on-device AI form verification, ELO rankings, and global leaderboards. Check faq.html for more details!";
  }

  function createStyles() {
    if (document.getElementById("repduels-chatbot-styles")) return;
    const style = document.createElement("style");
    style.id = "repduels-chatbot-styles";
    style.textContent = `
      .rd-chatbot-toggle {
        position: fixed;
        bottom: 90px;
        right: 20px;
        z-index: 9998;
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: var(--accent, #C23A1B);
        color: var(--accent-fg, #FBF7EF);
        border: 1px solid rgba(23, 20, 15, 0.14);
        cursor: pointer;
        box-shadow: var(--shadow-lg, 0 22px 50px -24px rgba(23, 20, 15, 0.32));
        display: flex;
        align-items: center;
        justify-content: center;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.2s cubic-bezier(0.23, 1, 0.32, 1), background-color 0.2s ease, box-shadow 0.2s ease;
      }
      @media (hover: hover) and (pointer: fine) {
        .rd-chatbot-toggle:hover { transform: scale(1.05); background: var(--accent-hover, #9C2D12); }
      }
      .rd-chatbot-toggle:active { transform: scale(0.96); }
      .rd-chatbot-toggle svg { width: 24px; height: 24px; }

      .rd-chatbot-window {
        position: fixed;
        bottom: 160px;
        right: 20px;
        z-index: 9999;
        width: min(360px, calc(100vw - 32px));
        max-height: 500px;
        background: var(--card, #FAF6ED);
        color: var(--ink, #17140F);
        border-radius: var(--radius-lg, 4px);
        box-shadow: var(--shadow-2xl, 0 48px 90px -40px rgba(23, 20, 15, 0.5));
        border: 1px solid var(--line, #D7CCB8);
        display: none;
        flex-direction: column;
        overflow: hidden;
        font-family: var(--font-body, "Inter", system-ui, sans-serif);
      }
      .rd-chatbot-window.open { display: flex; animation: rd-slide-up 0.25s cubic-bezier(0.23, 1, 0.32, 1); }
      @keyframes rd-slide-up { from { opacity: 0; transform: translateY(12px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }

      .rd-chatbot-header {
        padding: 14px 16px;
        border-bottom: 1px solid var(--line, #D7CCB8);
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: var(--paper-2, #ECE4D5);
      }
      .rd-chatbot-title { font-family: var(--font-display, "Fraunces", Georgia, serif); font-weight: 600; font-size: 16px; color: var(--ink, #17140F); }
      .rd-chatbot-header-actions { display: flex; align-items: center; gap: 4px; }
      .rd-chatbot-clear {
        border: none; background: transparent; padding: 4px 8px;
        border-radius: var(--radius-sm, 2px); cursor: pointer;
        font-family: var(--font-mono, monospace); font-size: 11px; color: var(--muted, #5E5647);
      }
      @media (hover: hover) and (pointer: fine) {
        .rd-chatbot-clear:hover { background: var(--paper-3, #E2D8C6); color: var(--ink, #17140F); }
      }
      .rd-chatbot-close {
        width: 32px; height: 32px; border: none; background: transparent;
        border-radius: var(--radius-sm, 2px); cursor: pointer; color: var(--muted, #5E5647); display: flex; align-items: center; justify-content: center;
      }
      @media (hover: hover) and (pointer: fine) {
        .rd-chatbot-close:hover { background: var(--paper-3, #E2D8C6); color: var(--ink, #17140F); }
      }

      .rd-chatbot-messages {
        flex: 1;
        overflow-y: auto;
        overscroll-behavior: contain;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-height: 380px;
      }
      .rd-msg { display: flex; gap: 8px; max-width: 88%; }
      .rd-msg.user { align-self: flex-end; flex-direction: row-reverse; }
      .rd-msg-avatar {
        width: 28px; height: 28px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0; font-family: var(--font-mono, monospace); font-size: 11px; font-weight: 600;
      }
      .rd-msg.user .rd-msg-avatar { background: var(--accent, #C23A1B); color: var(--accent-fg, #FBF7EF); }
      .rd-msg.bot .rd-msg-avatar,
      .rd-msg.assistant .rd-msg-avatar { background: var(--paper-2, #ECE4D5); color: var(--ink, #17140F); border: 1px solid var(--line, #D7CCB8); }
      .rd-msg-content { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
      .rd-msg-bubble {
        padding: 10px 14px;
        border-radius: var(--radius-lg, 4px);
        font-size: 14px;
        line-height: 1.5;
        word-wrap: break-word;
      }
      .rd-msg.user .rd-msg-bubble { background: var(--ink, #17140F); color: var(--paper, #F3EDE2); }
      .rd-msg.bot .rd-msg-bubble,
      .rd-msg.assistant .rd-msg-bubble { background: var(--paper-2, #ECE4D5); color: var(--ink, #17140F); }
      .rd-msg.error .rd-msg-bubble { background: #FBEAE6; color: #7C1D0D; border: 1px solid #E5B3A7; }
      .rd-msg-meta {
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
        font-family: var(--font-mono, monospace); font-size: 10px; color: var(--muted, #5E5647);
      }
      .rd-retry-btn {
        border: 1px solid var(--line-strong, #BEB098); background: var(--card, #FAF6ED); color: var(--ink, #17140F);
        border-radius: var(--radius-sm, 2px); padding: 2px 8px; cursor: pointer;
        font-family: var(--font-mono, monospace); font-size: 10px;
      }
      .rd-retry-btn:hover { border-color: var(--accent, #C23A1B); color: var(--accent, #C23A1B); }

      .rd-chatbot-input-area {
        padding: 12px 16px;
        border-top: 1px solid var(--line, #D7CCB8);
        background: var(--paper, #F3EDE2);
        display: flex;
        gap: 8px;
      }
      .rd-chatbot-input {
        flex: 1;
        background: var(--card, #FAF6ED);
        color: var(--ink, #17140F);
        border: 1px solid var(--line-strong, #BEB098);
        border-radius: var(--radius-sm, 2px);
        padding: 10px 14px;
        font-size: 14px;
        outline: none;
        transition: border-color 0.2s;
      }
      .rd-chatbot-input:focus { border-color: var(--accent, #C23A1B); }
      .rd-chatbot-send {
        width: 40px; height: 40px; border-radius: var(--radius-sm, 2px);
        background: var(--accent, #C23A1B); color: var(--accent-fg, #FBF7EF); border: none; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: background-color 0.2s;
      }
      @media (hover: hover) and (pointer: fine) {
        .rd-chatbot-send:hover { background: var(--accent-hover, #9C2D12); }
      }
      .rd-chatbot-send:disabled { opacity: 0.5; cursor: not-allowed; }

      .rd-chatbot-suggestions {
        padding: 0 16px 12px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .rd-suggestion {
        background: var(--paper-2, #ECE4D5);
        border: 1px solid var(--line, #D7CCB8);
        border-radius: var(--radius-sm, 2px);
        padding: 6px 10px;
        font-family: var(--font-mono, monospace);
        font-size: 11px;
        color: var(--ink, #17140F);
        cursor: pointer;
        transition: background-color 0.2s, border-color 0.2s;
      }
      @media (hover: hover) and (pointer: fine) {
        .rd-suggestion:hover { background: var(--accent-soft, #F2D9CB); border-color: var(--accent, #C23A1B); }
      }

      .rd-typing { display: flex; gap: 4px; padding: 8px 0; }
      .rd-typing span {
        width: 6px; height: 6px; border-radius: 50%;
        background: var(--accent, #C23A1B); opacity: 0.6;
        animation: rd-bounce 1.4s infinite ease-in-out both;
      }
      .rd-typing span:nth-child(1) { animation-delay: -0.32s; }
      .rd-typing span:nth-child(2) { animation-delay: -0.16s; }
      @keyframes rd-bounce { 0%, 80%, 100% { transform: scale(0); } 40% { transform: scale(1); } }

      @media (max-width: 480px) {
        .rd-chatbot-window { width: calc(100vw - 32px); right: 16px; left: 16px; bottom: 140px; max-height: 60vh; }
        .rd-chatbot-toggle { bottom: 80px; right: 16px; }
      }
    `;
    document.head.appendChild(style);
  }

  function createElements() {
    createStyles();
    loadHistory();

    // Toggle button
    const toggle = document.createElement("button");
    toggle.className = "rd-chatbot-toggle";
    toggle.setAttribute("aria-label", "Open RepDuels Assistant");
    toggle.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
    `;
    toggle.addEventListener("click", openChatbot);

    // Chat window
    const window = document.createElement("div");
    window.className = "rd-chatbot-window";
    window.innerHTML = `
      <div class="rd-chatbot-header">
        <span class="rd-chatbot-title">RepDuels Assistant</span>
        <div class="rd-chatbot-header-actions">
          <button class="rd-chatbot-clear" type="button" aria-label="Clear chat" title="Clear chat">Clear</button>
          <button class="rd-chatbot-close" type="button" aria-label="Close">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>
      <div class="rd-chatbot-messages"></div>
      <div class="rd-chatbot-suggestions"></div>
      <div class="rd-chatbot-input-area">
        <input type="text" class="rd-chatbot-input" placeholder="Ask about RepDuels..." aria-label="Your question" autocomplete="off" />
        <button class="rd-chatbot-send" type="button" aria-label="Send">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </button>
      </div>
    `;

    elements = {
      toggle,
      window,
      messages: window.querySelector(".rd-chatbot-messages"),
      input: window.querySelector(".rd-chatbot-input"),
      sendBtn: window.querySelector(".rd-chatbot-send"),
      suggestions: window.querySelector(".rd-chatbot-suggestions"),
      closeBtn: window.querySelector(".rd-chatbot-close"),
      clearBtn: window.querySelector(".rd-chatbot-clear"),
    };

    // Event listeners
    elements.closeBtn.addEventListener("click", closeChatbot);
    elements.clearBtn.addEventListener("click", clearChat);
    elements.sendBtn.addEventListener("click", () => sendMessage());
    elements.input.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
      else if (e.key === "Escape") { closeChatbot(); }
    });
    elements.input.addEventListener("input", () => {
      elements.sendBtn.disabled = isSending || !elements.input.value.trim();
    });
    elements.sendBtn.disabled = true;

    document.body.appendChild(toggle);
    document.body.appendChild(window);

    // Render existing history or welcome message
    if (history.length > 0) {
      history.forEach(msg => renderMessage(msg.role, msg.content, false));
    } else {
      renderWelcome();
    }
    renderSuggestions();
  }

  function renderWelcome() {
    renderMessage(
      "assistant",
      "Ask me anything about RepDuels—how 1v1 push-up duels work, AI form checks, pricing, or beta access.",
      false
    );
  }

  function clearChat() {
    if (isSending) return;
    history = [];
    saveHistory();
    elements.messages.innerHTML = "";
    renderWelcome();
    renderSuggestions();
  }

  function openChatbot() {
    if (!elements.window) createElements();
    elements.window.classList.add("open");
    elements.toggle.style.display = "none";
    isOpen = true;
    elements.input.focus();
  }

  function closeChatbot() {
    if (!elements.window) return;
    elements.window.classList.remove("open");
    elements.toggle.style.display = "flex";
    isOpen = false;
  }

  function renderMessage(role, content, save = true, options = {}) {
    if (save) {
      history.push({ role, content });
      saveHistory();
    }
    const msg = document.createElement("div");
    msg.className = `rd-msg ${role}${options.isError ? " error" : ""}`;
    msg.innerHTML = `
      <div class="rd-msg-avatar">${role === "user" ? "You" : "RD"}</div>
      <div class="rd-msg-content">
        <div class="rd-msg-bubble">${escapeHtml(content)}</div>
      </div>
    `;

    if (options.meta || options.retryText) {
      const metaEl = document.createElement("div");
      metaEl.className = "rd-msg-meta";
      if (options.meta) {
        const note = document.createElement("span");
        note.textContent = options.meta;
        metaEl.appendChild(note);
      }
      if (options.retryText) {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "rd-retry-btn";
        retryBtn.textContent = "Retry";
        retryBtn.addEventListener("click", () => {
          if (isSending) return;
          sendMessage(options.retryText, { skipUserRender: true });
        });
        metaEl.appendChild(retryBtn);
      }
      msg.querySelector(".rd-msg-content").appendChild(metaEl);
    }

    elements.messages.appendChild(msg);
    elements.messages.scrollTop = elements.messages.scrollHeight;
  }

  function showTyping() {
    const typing = document.createElement("div");
    typing.className = "rd-typing";
    typing.innerHTML = "<span></span><span></span><span></span>";
    elements.messages.appendChild(typing);
    elements.messages.scrollTop = elements.messages.scrollHeight;
    return typing;
  }

  function renderSuggestions() {
    const suggestions = [
      "How do duels work?",
      "What is form verification?",
      "Pricing & tiers",
      "How to join beta",
      "ELO & leaderboards",
      "Privacy & data"
    ];
    elements.suggestions.innerHTML = "";
    suggestions.forEach(text => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rd-suggestion";
      btn.textContent = text;
      btn.addEventListener("click", () => {
        if (isSending) return;
        elements.input.value = text;
        sendMessage();
      });
      elements.suggestions.appendChild(btn);
    });
  }

  async function sendMessage(overrideText, opts = {}) {
    if (isSending) return;
    const text = (typeof overrideText === "string" ? overrideText : elements.input.value).trim();
    if (!text) return;

    isSending = true;
    if (typeof overrideText !== "string") {
      elements.input.value = "";
    }
    elements.sendBtn.disabled = true;

    const priorHistory = history.slice(-MAX_HISTORY);
    if (!opts.skipUserRender) {
      renderMessage("user", text);
    }
    elements.suggestions.innerHTML = "";

    const typing = showTyping();
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS) : null;

    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history: priorHistory }),
        signal: controller ? controller.signal : undefined,
      });

      const contentType = response.headers.get("content-type") || "";
      let data = null;
      if (contentType.includes("application/json")) {
        try {
          data = await response.json();
        } catch {
          data = null;
        }
      }

      typing.remove();

      if (response.ok && data && typeof data.reply === "string" && data.reply.trim()) {
        renderMessage("assistant", data.reply.trim(), true, {
          meta: data.fallback ? (data.diagnostic || "Built-in guide") : "",
          retryText: data.fallback ? text : "",
        });
      } else if (response.status === 429) {
        renderMessage(
          "assistant",
          data?.error || "You're sending messages too fast. Please wait a moment and try again.",
          false,
          { isError: true, retryText: text }
        );
      } else if (data && typeof data.error === "string" && data.error.trim()) {
        renderMessage("assistant", data.error.trim(), false, {
          isError: true,
          retryText: text,
        });
      } else {
        renderMessage("assistant", getLocalFallbackReply(text), true, {
          meta: `Local guide (API HTTP ${response.status})`,
          retryText: text,
        });
      }
    } catch (err) {
      typing.remove();
      const reason = err?.name === "AbortError" ? "Request timed out" : "Offline/local mode";
      renderMessage("assistant", getLocalFallbackReply(text), true, {
        meta: `${reason} — showing built-in guide`,
        retryText: text,
      });
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      isSending = false;
      elements.sendBtn.disabled = !elements.input.value.trim();
    }
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, s => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[s]));
  }

  // Expose API
  window.RepDuelsChatbot = {
    open: openChatbot,
    close: closeChatbot,
    toggle: () => isOpen ? closeChatbot() : openChatbot(),
    ask: (question) => {
      if (!isOpen) openChatbot();
      if (!question || isSending) return;
      elements.input.value = String(question);
      sendMessage();
    }
  };

  // Auto-init
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createElements);
  } else {
    createElements();
  }
})();