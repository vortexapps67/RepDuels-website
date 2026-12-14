/**
 * RepDuels Chatbot API — NVIDIA Nemotron 3 Ultra
 * Lightweight Q&A for the main website.
 */

const { readJsonBody } = require("./_firebase");

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 15;
const rateLimitMap = new Map();

function checkRateLimit(ip) {
  const now = Date.now();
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

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const clientIp =
    (req.headers["x-forwarded-for"] || "").toString().split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "unknown";
  const rate = checkRateLimit(clientIp);
  if (!rate.allowed) {
    res.setHeader("Retry-After", String(rate.retryAfterSec));
    return res.status(429).json({
      error: `Rate limit exceeded. Please wait ${rate.retryAfterSec}s before sending another message.`,
    });
  }

  const apiKey = String(process.env.NVIDIA_API_KEY || "").trim();
  if (!apiKey) {
    return res.status(500).json({ error: "NVIDIA_API_KEY not configured" });
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    return res.status(400).json({ error: "Invalid JSON" });
  }

  const { message, history = [] } = body;
  if (!message || typeof message !== "string") {
    return res.status(400).json({ error: "Message required" });
  }

  // Build messages with short history
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    ...history.slice(-4).map(m => ({ role: m.role, content: m.content })),
    { role: "user", content: message.slice(0, 500) },
  ];

  try {
    const response = await fetch(NVIDIA_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "nvidia/nemotron-3.5-bolt-e4b",
        messages,
        temperature: 0.4,
        max_tokens: 180,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error("[Chatbot] NVIDIA API error:", response.status, err);
      return res.status(response.status).json({ error: `NVIDIA API error: ${err}` });
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content?.trim() || "I'm having trouble right now. Try asking about RepDuels features, pricing, or how duels work!";

    return res.status(200).json({ reply: content });
  } catch (err) {
    console.error("[Chatbot] Error:", err);
    return res.status(502).json({ error: "Failed to reach NVIDIA API" });
  }
}