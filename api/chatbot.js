/**
 * RepDuels Chatbot API — NVIDIA Nemotron 3 Ultra
 * Lightweight Q&A for the main website.
 */

const NVIDIA_API_URL = "https://integrate.api.nvidia.com/v1/chat/completions";

const SYSTEM_PROMPT = `You are RepDuels Assistant, a concise helpful guide for the RepDuels push-up duel platform.
Keep responses under 80 words. Be encouraging and informative.
Know the basics: RepDuels is 1v1 live push-up duels with AI form verification, ELO rankings, global leaderboards, and fair matchmaking.
Duels: 50 reps in 60s default, 3 modes (Ranked/Casual/Blitz), on-device MediaPipe pose estimation, no video leaves phone.
Tiers: Free (3 duels/day), Pro (unlimited, form check), Elite (tournaments, form review), Duel Pass (lifetime).
For detailed help, direct to FAQ or support email.`;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.NVIDIA_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "NVIDIA_API_KEY not configured" });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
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