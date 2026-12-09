import { executeBackendOrchestration } from '../../backend/orchestrator.mjs';

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Only POST is supported.' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message: 'GEMINI_API_KEY is not configured in Vercel environment variables.',
    });
  }

  const { eventType, eventDate, budget, guestCount, location, consultation } = req.body ?? {};
  if (typeof eventType !== 'string' || eventType.trim().length < 2) {
    return res.status(400).json({ error: 'INVALID_INPUT', message: 'Valid eventType is required.' });
  }
  if (typeof eventDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return res.status(400).json({ error: 'INVALID_INPUT', message: 'Valid eventDate (YYYY-MM-DD) is required.' });
  }
  if (typeof budget !== 'number' || !Number.isFinite(budget) || budget < 1000) {
    return res.status(400).json({ error: 'INVALID_INPUT', message: 'budget must be >= 1000 INR.' });
  }
  if (typeof guestCount !== 'number' || !Number.isInteger(guestCount) || guestCount < 1) {
    return res.status(400).json({ error: 'INVALID_INPUT', message: 'guestCount must be a positive integer.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const emit = (event: string, payload: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const result = await executeBackendOrchestration({
      input: {
        eventType: eventType.trim(),
        eventDate,
        budget: Math.round(budget),
        guestCount,
        ...(location ? { location: String(location).trim() } : {}),
        ...(consultation ? { consultation } : {}),
      },
      apiKey,
      model,
      emit,
    });
    emit('complete', result);
    res.end();
  } catch (err: any) {
    emit('error', {
      code: err?.code || 'ORCHESTRATION_ERROR',
      message: err?.message || 'Orchestration failed.',
    });
    res.end();
  }
}
