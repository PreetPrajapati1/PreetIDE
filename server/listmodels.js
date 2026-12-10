require("dotenv").config({ quiet: true });

(async () => {
  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models?pageSize=100",
    { headers: { "x-goog-api-key": process.env.GEMINI_API_KEY } }
  );
  const d = await r.json();
  if (!r.ok) {
    console.log("Error", r.status, JSON.stringify(d));
    return;
  }
  d.models
    .filter(m => m.supportedGenerationMethods?.includes("generateContent"))
    .forEach(m => console.log(m.name.replace("models/", "")));
})();