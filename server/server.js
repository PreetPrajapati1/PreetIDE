require("dotenv").config();               // must be first: loads .env
const express = require("express");
const cors = require("cors");
const path = require("path");
const rateLimit = require("express-rate-limit");
const { runCode } = require("./runner");
const { callLLM } = require("./llm");

const app = express();

app.use(cors());
app.use(express.json({ limit: "100kb" }));

// Serve frontend
app.use(express.static(path.join(__dirname, "../client")));
app.use("/client", express.static(path.join(__dirname, "../client")));

app.post("/run", async (req, res) => {
  const { code, language } = req.body;

  try {
    const output = await runCode(code, language);
    res.json({ output });
  } catch (err) {
    res.json({ output: err.toString() });
  }
});

// ---------- AI feature ----------
const PROMPTS = {
  explain:
    "You are a coding tutor. Explain the given code in simple numbered steps, under 150 words.",
  fix:
    "You are a debugging assistant. Using the code and the error output, say what is wrong in one or two sentences, then show the corrected code. Be concise."
};

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: "Too many AI requests. Please wait a minute." }
});

app.post("/api/ai", aiLimiter, async (req, res) => {
  const { mode, code, language, error } = req.body;

  if (!code || !PROMPTS[mode]) {
    return res.status(400).json({ error: "Invalid request" });
  }

  const userMsg =
    `Language: ${language}\n\nCode:\n${code}` +
    (error ? `\n\nError output:\n${error}` : "");

  try {
    const answer = await callLLM(PROMPTS[mode], userMsg);
    res.json({ answer });
  } catch (e) {
    console.error(e.message);
    res.status(502).json({ error: "AI request failed. Try again in a moment." });
  }
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});