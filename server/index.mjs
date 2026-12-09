import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    model: GEMINI_MODEL,
  });
});

app.post('/api/agent', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message: 'GEMINI_API_KEY is not configured on the server. Add it to .env or switch to Demo Mode.',
    });
  }

  const { systemInstruction, userPrompt, temperature = 0.25 } = req.body ?? {};
  if (!systemInstruction || !userPrompt) {
    return res.status(400).json({
      error: 'INVALID_REQUEST',
      message: 'systemInstruction and userPrompt are required.',
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 50000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json',
        },
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      return res.status(response.status === 429 ? 429 : 502).json({
        error: response.status === 429 ? 'RATE_LIMITED' : 'GEMINI_API_ERROR',
        message: `Gemini API returned ${response.status}: ${errBody.slice(0, 300)}`,
      });
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p?.text ?? '')
        .join('') ?? '';

    if (!text) {
      return res.status(502).json({
        error: 'EMPTY_MODEL_RESPONSE',
        message: 'Gemini returned an empty response.',
      });
    }

    return res.json({ text, model: GEMINI_MODEL });
  } catch (err) {
    clearTimeout(timeout);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return res.status(isAbort ? 504 : 500).json({
      error: isAbort ? 'TIMEOUT' : 'PROXY_ERROR',
      message: isAbort
        ? 'Gemini API request timed out after 50 seconds.'
        : err instanceof Error
          ? err.message
          : 'Unknown server error',
    });
  }
});

app.listen(PORT, () => {
  console.log(`[EventPilot API] Listening on http://localhost:${PORT} (Gemini configured: ${Boolean(process.env.GEMINI_API_KEY?.trim())})`);
});
