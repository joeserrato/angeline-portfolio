export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { messages, userMessage } = req.body || {};
    const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "GROQ_API_KEY is not configured in Vercel Environment Variables."
      });
    }

    let endpoint = "https://api.openai.com/v1/chat/completions";
    if (apiKey.startsWith("gsk_")) {
      endpoint = "https://api.groq.com/openai/v1/chat/completions";
    }

    const chatMessages = messages || [
      { role: "system", content: "You are Angeline Serrato's AI portfolio assistant." },
      { role: "user", content: userMessage }
    ];

    const modelsToTry = apiKey.startsWith("gsk_")
      ? [
          "openai/gpt-oss-120b",
          "openai/gpt-oss-20b",
          "qwen/qwen3.8-27b",
          "qwen/qwen3.6-27b",
          "groq/compound",
          "llama-3.3-70b-versatile",
          "llama-3.1-8b-instant"
        ]
      : ["gpt-4o-mini"];

    let lastError = null;
    for (const m of modelsToTry) {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            model: m,
            messages: chatMessages
          })
        });

        if (response.ok) {
          const data = await response.json();
          const reply = data.choices?.[0]?.message?.content;
          if (reply) {
            return res.status(200).json({ reply });
          }
        } else {
          const errJson = await response.json().catch(() => ({}));
          lastError = errJson?.error?.message || response.statusText;
        }
      } catch (err) {
        lastError = err.message;
      }
    }

    return res.status(500).json({ error: lastError || "Failed to generate AI response" });
  } catch (error) {
    return res.status(500).json({ error: error.message || "Internal server error" });
  }
}
