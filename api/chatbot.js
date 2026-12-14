/**
 * RepDuels Chatbot API — NVIDIA Nemotron
 * Lightweight Q&A for the main website with graceful fallback.
 */

const { sendJson, readJsonBody } = require("./_firebase");

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const DEFAULT_MODEL = process.env.NVIDIA_MODEL || "nvidia/nemotron-3.5-lightning-30b-a3b";
const FALLBACK_MODELS = [
  DEFAULT_MODEL,
  "nvidia/nemotron-3.5-lightning-30b-a3b",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
].filter((m, idx, arr) => m && arr.indexOf(m) === idx);
const UPSTREAM_TIMEOUT_MS = 12_000;

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const rateLimitMap = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
  if (rateLimitMap.size > 500) {
    for (const [key, val] of rateLimitMap.entries()) {
      if (now - val.windowStart > RATE_LIMIT_WINDOW_MS) {
        rateLimitMap.delete(key);
      }
    }
  }
  const entry = rateLimitMap.get(ip);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW_MS) {
    rateLimitMap.set(ip, { windowStart: now, count: 1 });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - entry.windowStart)) / 1000);
    return { allowed: false, retryAfterSec };
  }
  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

const SYSTEM_PROMPT = `You are RepDuels Assistant, a concise helpful guide for the RepDuels push-up duel platform.
Keep responses under 80 words. Be encouraging and informative.
Know the basics: RepDuels is 1v1 live push-up duels with AI form verification, ELO rankings, global leaderboards, and fair matchmaking.
Duels: 50 reps in 60s default, 3 modes (Ranked/Casual/Blitz), on-device MediaPipe pose estimation, no video leaves phone.
Tiers: Free (3 duels/day), Pro (unlimited, form check), Elite (tournaments, form review), Duel Pass (lifetime).
For detailed help, direct to FAQ or support email.`;

function getFallbackReply(message) {
  const q = String(message || "").toLowerCase();

  if (/(price|pricing|tier|cost|plan|pro|free|duel pass|upi|subscription|pay)/.test(q)) {
    return "RepDuels has a Free tier (3 live duels/day), Weekly Starter (₹49/wk), Monthly Pro (₹149–₹199/mo with unlimited duels & AI form check), Annual Pro (₹999–₹1,299/yr), and a lifetime Duel Pass (₹2,499). See the Pricing page for full details!";
  }
  if (/(form|verif|ai|mediapipe|camera|cheat|pose|rep count)/.test(q)) {
    return "RepDuels uses on-device MediaPipe pose estimation to track your elbow angle, chest depth, and lockout in real time. No half reps count, and all video processing stays on your device—nothing is uploaded.";
  }
  if (/(privacy|data|video|record|secure|camera)/.test(q)) {
    return "Your privacy comes first: AI pose estimation runs 100% on-device, so raw camera video never leaves your phone. Only verified rep counts and match results are synced.";
  }
  if (/(elo|rank|leaderboard|rating|matchmaking|streak)/.test(q)) {
    return "Ranked duels update your ELO rating after every 1v1 match so you face evenly matched rivals. Climb weekly and all-time India & global leaderboards by stacking clean wins and streaks.";
  }
  if (/(beta|join|access|waitlist|android|ios|app|download|launch)/.test(q)) {
    return "You can launch the web app or check your beta invite status on the App page (app.html). If you don't have invite access yet, join the waitlist right there for the next wave!";
  }
  if (/(duel|work|how|mode|blitz|casual|ranked|rule|rep)/.test(q)) {
    return "In RepDuels, you compete in live 1v1 push-up battles (50 reps in 60s default) across Ranked, Casual, and Blitz modes. Your camera verifies full-depth reps in real time—first to target or most clean reps wins!";
  }
  if (/^(hi|hello|hey|yo|sup|greetings)\b/.test(q)) {
    return "Hey! I'm the RepDuels Assistant. Ask me about how 1v1 push-up duels work, AI form verification, pricing tiers, ELO leaderboards, or joining the beta!";
  }

  return "RepDuels is a 1v1 live push-up duel platform with on-device AI form verification, ELO rankings, and global leaderboards. Ask me about duels, form checks, pricing, privacy, or joining the beta—or check faq.html for more!";
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sanitizeHistory(rawHistory, currentMessage) {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned = rawHistory
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-4)
    .map((m) => ({
      role: m.role,
      content: m.content.trim().slice(0, 500),
    }));

  if (
    cleaned.length > 0 &&
    cleaned[cleaned.length - 1].role === "user" &&
    cleaned[cleaned.length - 1].content === currentMessage
  ) {
    cleaned.pop();
  }
  return cleaned;
}

function cleanModelReply(raw) {
  return String(raw || "")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .trim();
}

module.exports = async (req, res) => {
  setCorsHeaders(res);

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { ok: false, error: "Method not allowed" });
  }

  const clientIp =
    (req.headers["x-forwarded-for"] || "").toString().split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec));
    return sendJson(res, 429, {
      ok: false,
      error: `Rate limit exceeded. Please wait ${rate.retryAfterSec}s before sending another message.`,
    });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
  }

  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 500) : "";
  if (!message) {
    return sendJson(res, 400, { ok: false, error: "Message required" });
  }

  const apiKey = String(process.env.NVIDIA_API_KEY || "").trim();
  if (!apiKey) {
    return sendJson(res, 200, {
      ok: true,
      reply: getFallbackReply(message),
      fallback: true,
      diagnostic: "NVIDIA_API_KEY not configured; using built-in RepDuels guide.",
    });
  }

  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...sanitizeHistory(body?.history, message),
    { role: "user", content: message },
  ];

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    let lastStatus = 0;

    for (const model of FALLBACK_MODELS) {
      const response = await fetch(NVIDIA_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.4,
          max_tokens: 300,
          chat_template_kwargs: { enable_thinking: false },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        lastStatus = response.status;
        const errText = await response.text().catch(() => "");
        console.error(`[Chatbot] NVIDIA API error (${model}):`, response.status, errText);
        continue;
      }

      const data = await response.json();
      const content = cleanModelReply(data?.choices?.[0]?.message?.content);
      if (content) {
        return sendJson(res, 200, { ok: true, reply: content, fallback: false, model });
      }
    }

    return sendJson(res, 200, {
      ok: true,
      reply: getFallbackReply(message),
      fallback: true,
      diagnostic: lastStatus
        ? `AI provider returned HTTP ${lastStatus}; using built-in RepDuels guide.`
        : "AI provider returned an empty response; using built-in RepDuels guide.",
    });
  } catch (err) {
    const reason = err?.name === "AbortError" ? "timed out" : "could not be reached";
    console.error("[Chatbot] Upstream error:", err);
    return sendJson(res, 200, {
      ok: true,
      reply: getFallbackReply(message),
      fallback: true,
      diagnostic: `AI provider ${reason}; using built-in RepDuels guide.`,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};