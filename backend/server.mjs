import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { callGeminiJSON } from './agents/geminiClient.mjs';
import { executeBackendOrchestration } from './orchestrator.mjs';
import { discoverLocalVendors, suggestLocations } from './vendors/vendorDiscovery.mjs';
import { calibrateConsultationBudgetWithGemini } from './consultationAdvisor.mjs';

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
      ...(req.body.location ? { location: String(req.body.location).trim() } : {}),
      ...(req.body.consultation ? { consultation: req.body.consultation } : {}),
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

// Gemini city-aware budget calibration for 6-step consultation
app.post('/api/consultation/estimate', async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({ error: 'AI_UNAVAILABLE', message: 'GEMINI_API_KEY is not configured.' });
  }
  const { eventType, guestCount, userBudget, consultation } = req.body ?? {};
  try {
    const result = await calibrateConsultationBudgetWithGemini({
      apiKey,
      model: GEMINI_MODEL,
      eventType: eventType || 'Event',
      guestCount: Number(guestCount) || 100,
      userBudget: Number(userBudget) || 100000,
      consultation: consultation || {},
    });
    return res.json(result);
  } catch (err) {
    return res.status(err?.status || 502).json({
      error: err?.code || 'CALIBRATION_ERROR',
      message: err instanceof Error ? err.message : 'Failed to calibrate consultation budget.',
    });
  }
});

// Location autocomplete suggestions via OpenStreetMap Nominatim
app.get('/api/locations/suggest', async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 2) {
    return res.json({ suggestions: [] });
  }
  try {
    const suggestions = await suggestLocations(q);
    return res.json({ suggestions });
  } catch {
    return res.json({ suggestions: [] });
  }
});

// Location-aware real-world vendor discovery (OpenStreetMap + Gemini suitability)
app.post('/api/vendors/search', async (req, res) => {
  const { location, category, eventType, guestCount, budget, budgetCategories } = req.body ?? {};
  if (typeof location !== 'string' || location.trim().length < 2) {
    return res.status(400).json({ error: 'INVALID_LOCATION', message: 'Please enter a valid city or area name.' });
  }
  if (typeof category !== 'string' || !category.trim()) {
    return res.status(400).json({ error: 'INVALID_CATEGORY', message: 'Vendor category is required.' });
  }

  try {
    const result = await discoverLocalVendors({
      location: location.trim(),
      category: category.trim(),
      eventType: eventType || 'Event',
      guestCount: Number(guestCount) || 100,
      budget: Number(budget) || 50000,
      budgetCategories: Array.isArray(budgetCategories) ? budgetCategories : [],
      apiKey: process.env.GEMINI_API_KEY?.trim() || '',
      model: GEMINI_MODEL,
    });
    return res.json(result);
  } catch (err) {
    return res.status(502).json({
      error: 'VENDOR_DISCOVERY_ERROR',
      message: err instanceof Error ? err.message : 'Failed to discover local vendors.',
    });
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
