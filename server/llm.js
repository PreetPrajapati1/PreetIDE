const providers = {
  gemini: async (system, userMsg) => {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: userMsg }] }],
          generationConfig: { maxOutputTokens: 600 }
        }),
        signal: AbortSignal.timeout(45000)
      }
    );
    if (!r.ok) throw new Error("Gemini error " + r.status);
    const data = await r.json();
    return data.candidates[0].content.parts[0].text;
  },

  groq: async (system, userMsg) => {
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL,
        max_tokens: 600,
        messages: [
          { role: "system", content: system },
          { role: "user", content: userMsg }
        ]
      }),
      signal: AbortSignal.timeout(20000)
    });
    if (!r.ok) throw new Error("Groq error " + r.status);
    const data = await r.json();
    return data.choices[0].message.content;
  }
};

async function callLLM(system, userMsg) {
  // preferred provider first, then the others; skip any without a key
  const order = [process.env.LLM_PROVIDER, ...Object.keys(providers)]
    .filter((p, i, arr) => p && arr.indexOf(p) === i)
    .filter((p) => providers[p] && process.env[p.toUpperCase() + "_API_KEY"]);

  let lastErr;
  for (const name of order) {
    try {
      return await providers[name](system, userMsg);
    } catch (e) {
      console.error(`[${name}] failed:`, e.message);
      lastErr = e;
    }
  }
  throw lastErr || new Error("No LLM provider configured");
}

module.exports = { callLLM };