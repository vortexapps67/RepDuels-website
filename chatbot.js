/**
 * RepDuels Chatbot — Lightweight NVIDIA-powered assistant
 * Include in any page: <script src="chatbot.js" defer></script>
 * Trigger with: window.RepDuelsChatbot.open()
 */

(function() {
  "use strict";

  const STORAGE_KEY = "repduels_chatbot_history";
  const MAX_HISTORY = 6;

  // Chatbot state
  let isOpen = false;
  let history = [];
  let elements = {};

  function loadHistory() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        history = JSON.parse(stored).slice(-MAX_HISTORY);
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
        background: #d9350b;
        color: #fff;
        border: none;
        cursor: pointer;
        box-shadow: 0 4px 20px rgba(217,53,11,0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s, box-shadow 0.2s;
      }
      .rd-chatbot-toggle:hover { transform: scale(1.05); box-shadow: 0 6px 28px rgba(217,53,11,0.4); }
      .rd-chatbot-toggle svg { width: 24px; height: 24px; }

      .rd-chatbot-window {
        position: fixed;
        bottom: 160px;
        right: 20px;
        z-index: 9999;
        width: 360px;
        max-height: 500px;
        background: #fff;
        border-radius: 16px;
        box-shadow: 0 12px 40px rgba(0,0,0,0.15);
        border: 1px solid #e5e5e5;
        display: none;
        flex-direction: column;
        overflow: hidden;
        font-family: system-ui, -apple-system, sans-serif;
      }
      .rd-chatbot-window.open { display: flex; animation: rd-slide-up 0.25s ease-out; }
      @keyframes rd-slide-up { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }

      .rd-chatbot-header {
        padding: 14px 16px;
        border-bottom: 1px solid #f0f0f0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: #fafafa;
      }
      .rd-chatbot-title { font-weight: 600; font-size: 15px; color: #1a1a1a; }
      .rd-chatbot-close {
        width: 32px; height: 32px; border: none; background: transparent;
        border-radius: 8px; cursor: pointer; color: #666; display: flex; align-items: center; justify-content: center;
      }
      .rd-chatbot-close:hover { background: #f0f0f0; color: #1a1a1a; }

      .rd-chatbot-messages {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        max-height: 380px;
      }
      .rd-msg { display: flex; gap: 8px; max-width: 85%; }
      .rd-msg.user { align-self: flex-end; flex-direction: row-reverse; }
      .rd-msg-avatar {
        width: 28px; height: 28px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        flex-shrink: 0; font-size: 12px; font-weight: 600;
      }
      .rd-msg.user .rd-msg-avatar { background: #d9350b; color: #fff; }
      .rd-msg.bot .rd-msg-avatar { background: #f0f0f0; color: #333; }
      .rd-msg-bubble {
        padding: 10px 14px;
        border-radius: 14px;
        font-size: 14px;
        line-height: 1.5;
        word-wrap: break-word;
      }
      .rd-msg.user .rd-msg-bubble { background: #d9350b; color: #fff; border-bottom-right-radius: 4px; }
      .rd-msg.bot .rd-msg-bubble { background: #f5f5f5; color: #1a1a1a; border-bottom-left-radius: 4px; }

      .rd-chatbot-input-area {
        padding: 12px 16px;
        border-top: 1px solid #f0f0f0;
        background: #fafafa;
        display: flex;
        gap: 8px;
      }
      .rd-chatbot-input {
        flex: 1;
        border: 1px solid #e0e0e0;
        border-radius: 24px;
        padding: 10px 16px;
        font-size: 14px;
        outline: none;
        transition: border-color 0.2s;
      }
      .rd-chatbot-input:focus { border-color: #d9350b; }
      .rd-chatbot-send {
        width: 40px; height: 40px; border-radius: 50%;
        background: #d9350b; color: #fff; border: none; cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: background 0.2s;
      }
      .rd-chatbot-send:hover { background: #b82d09; }
      .rd-chatbot-send:disabled { opacity: 0.5; cursor: not-allowed; }

      .rd-chatbot-suggestions {
        padding: 0 16px 12px;
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .rd-suggestion {
        background: #f0f0f0;
        border: none;
        border-radius: 16px;
        padding: 6px 12px;
        font-size: 12px;
        color: #333;
        cursor: pointer;
        transition: background 0.2s;
      }
      .rd-suggestion:hover { background: #e0e0e0; }

      .rd-typing { display: flex; gap: 4px; padding: 8px 0; }
      .rd-typing span {
        width: 6px; height: 6px; border-radius: 50%;
        background: #d9350b; opacity: 0.6;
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
        <button class="rd-chatbot-close" aria-label="Close">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
      <div class="rd-chatbot-messages"></div>
      <div class="rd-chatbot-suggestions"></div>
      <div class="rd-chatbot-input-area">
        <input type="text" class="rd-chatbot-input" placeholder="Ask about RepDuels..." aria-label="Your question" autocomplete="off" />
        <button class="rd-chatbot-send" aria-label="Send">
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
    };

    // Event listeners
    elements.closeBtn.addEventListener("click", closeChatbot);
    elements.sendBtn.addEventListener("click", sendMessage);
    elements.input.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    });
    elements.input.addEventListener("input", () => {
      elements.sendBtn.disabled = !elements.input.value.trim();
    });
    elements.sendBtn.disabled = true;

    document.body.appendChild(toggle);
    document.body.appendChild(window);

    // Render existing history
    history.forEach(msg => renderMessage(msg.role, msg.content, false));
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
    elements.window.classList.remove("open");
    elements.toggle.style.display = "flex";
    isOpen = false;
  }

  function renderMessage(role, content, save = true) {
    if (save) {
      history.push({ role, content });
      saveHistory();
    }
    const msg = document.createElement("div");
    msg.className = `rd-msg ${role}`;
    msg.innerHTML = `
      <div class="rd-msg-avatar">${role === "user" ? "You" : "RD"}</div>
      <div class="rd-msg-bubble">${escapeHtml(content)}</div>
    `;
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
      btn.className = "rd-suggestion";
      btn.textContent = text;
      btn.addEventListener("click", () => {
        elements.input.value = text;
        sendMessage();
      });
      elements.suggestions.appendChild(btn);
    });
  }

  async function sendMessage() {
    const text = elements.input.value.trim();
    if (!text) return;

    elements.input.value = "";
    elements.sendBtn.disabled = true;
    renderMessage("user", text);
    elements.suggestions.innerHTML = "";

    const typing = showTyping();

    try {
      const response = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, history })
      });

      const data = await response.json();
      typing.remove();

      if (data.reply) {
        renderMessage("assistant", data.reply);
      } else if (data.error) {
        renderMessage("assistant", "Sorry, I'm having trouble. Try again or check the FAQ!");
      }
    } catch {
      typing.remove();
      renderMessage("assistant", "Connection error. Please check your internet and try again.");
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
    ask: (question) => { if (!isOpen) openChatbot(); elements.input.value = question; sendMessage(); }
  };

  // Auto-init
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createElements);
  } else {
    createElements();
  }
})();