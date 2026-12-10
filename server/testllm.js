require("dotenv").config({ quiet: true });

const models = ["gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-3.8-flash"];

(async () => {
  for (const m of models) {
    const t = Date.now();
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": process.env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: "Say hello in 3 words." }] }]
          }),
          signal: AbortSignal.timeout(60000)
        }
      );
      const d = await r.json();
      const text = d.candidates?.[0]?.content?.parts?.[0]?.text;
      console.log(m, "| status", r.status, "|", ((Date.now() - t) / 1000).toFixed(1) + "s |", text || JSON.stringify(d).slice(0, 150));
    } catch (e) {
      console.log(m, "| FAILED:", e.message);
    }
  }
})();