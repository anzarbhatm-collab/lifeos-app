import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Allow Capacitor / Android WebView origins on /api routes
  app.use("/api", (req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get("/api/health", (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const aiConfigured = Boolean(apiKey && apiKey !== "MY_GEMINI_API_KEY");
    res.json({ ok: true, aiConfigured });
  });

  app.post("/api/ai/assist", async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured on the server. Switch to Offline Local Guide or configure GEMINI_API_KEY in Settings > Secrets.",
        code: "API_KEY_MISSING",
      });
      return;
    }

    const body = req.body as {
      prompt?: string;
      mode?: string;
      language?: string;
      contextSummary?: string;
    };

    const prompt = (body.prompt || "").trim();
    if (!prompt) {
      res.status(400).json({ error: "Please enter a question or prompt." });
      return;
    }

    const langNote =
      body.language === "hi"
        ? "Respond in simple, clear Hindi (Devanagari script) with technical terms in English where helpful."
        : body.language === "ur"
          ? "Respond in simple, clear Urdu (Nastaliq/Arabic script) with technical terms in English where helpful."
          : "Respond in clear, encouraging English suitable for an Indian student.";

    const systemInstruction = [
      "You are a focused, practical study, coding, discipline, and personal finance mentor inside LIFEOS for an Indian student.",
      "Use Indian Rupees (₹) when discussing money or budgets.",
      "Give structured, actionable, step-by-step guidance without fluff.",
      langNote,
    ].join(" ");

    const fullContents = body.contextSummary
      ? `Student Local Context:\n${body.contextSummary}\n\nStudent Request (${body.mode || "general"}):\n${prompt}`
      : prompt;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: fullContents,
        config: {
          systemInstruction,
        },
      });

      const text = response.text;
      if (!text) {
        res.status(502).json({ error: "The AI model returned an empty response. Please try rephrasing." });
        return;
      }

      res.json({
        text,
        model: "gemini-4-hydrogen",
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to reach Gemini API.";
      const status =
        message.includes("403") || message.includes("PERMISSION_DENIED")
          ? 403
          : message.includes("429") || message.includes("RESOURCE_EXHAUSTED")
            ? 429
            : 500;
      res.status(status).json({
        error: message,
        code: "GEMINI_API_ERROR",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LIFEOS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
