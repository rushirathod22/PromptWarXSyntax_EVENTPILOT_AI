import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { callGeminiJSON } from './agents/geminiClient.mjs';
import { executeBackendOrchestration } from './orchestrator.mjs';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3001);
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_MODEL = process.env.GEMINI_MODEL || DEFAULT_MODEL;

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(cors());
app.use(express.json({ limit: '2mb' }));

function validateEventInput(body) {
  const { eventType, eventDate, budget, guestCount } = body ?? {};
  if (typeof eventType !== 'string' || eventType.trim().length < 2 || eventType.trim().length > 100) {
    return 'eventType must be between 2 and 100 characters.';
  }
  if (typeof eventDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return 'eventDate must be a valid YYYY-MM-DD date.';
  }
  if (typeof budget !== 'number' || !Number.isFinite(budget) || budget < 1000 || budget > 1000000000) {
    return 'budget must be a positive INR number (>= 1000).';
  }
  if (typeof guestCount !== 'number' || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 500000) {
    return 'guestCount must be a positive integer.';
  }
  return null;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    backend: 'eventpilot-express',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: GEMINI_MODEL,
  });
});

// Streaming Server-Sent Events (SSE) endpoint for full 3-agent orchestration on the backend
app.post('/api/plan/stream', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message: 'GEMINI_API_KEY is not configured on the backend server.',
    });
  }

  const validationError = validateEventInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: 'INVALID_INPUT', message: validationError });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const emit = (event, payload) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const input = {
      eventType: req.body.eventType.trim(),
      eventDate: req.body.eventDate,
      budget: Math.round(req.body.budget),
      guestCount: req.body.guestCount,
    };

    const result = await executeBackendOrchestration({
      input,
      apiKey,
      model: GEMINI_MODEL,
      emit,
    });

    emit('complete', result);
    res.end();
  } catch (err) {
    emit('error', {
      code: err?.code || 'ORCHESTRATION_ERROR',
      message: err instanceof Error ? err.message : 'Backend orchestration failed.',
    });
    res.end();
  }
});

// Single-agent proxy endpoint (used for Crisis Lab & serverless compatibility)
app.post('/api/agent', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message: 'GEMINI_API_KEY is not configured on the server.',
    });
  }

  const { systemInstruction, userPrompt, temperature = 0.25 } = req.body ?? {};
  if (!systemInstruction || !userPrompt) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'systemInstruction and userPrompt are required.' });
  }

  try {
    const { data, model } = await callGeminiJSON({
      apiKey,
      model: GEMINI_MODEL,
      systemInstruction,
      userPrompt,
      temperature,
    });
    return res.json({ text: JSON.stringify(data), model });
  } catch (err) {
    return res.status(err?.status || 500).json({
      error: err?.code || 'PROXY_ERROR',
      message: err instanceof Error ? err.message : 'Unknown backend error',
    });
  }
});

app.listen(PORT, () => {
  console.log(
    `[EventPilot Backend] Listening on http://localhost:${PORT} (Model: ${GEMINI_MODEL}, Key configured: ${Boolean(
      process.env.GEMINI_API_KEY?.trim()
    )})`
  );
});
