import { calibrateConsultationBudgetWithGemini } from '../../backend/consultationAdvisor.mjs';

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

  const { eventType, guestCount, userBudget, consultation } = req.body ?? {};
  try {
    const result = await calibrateConsultationBudgetWithGemini({
      apiKey,
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
      eventType: eventType || 'Event',
      guestCount: Number(guestCount) || 100,
      userBudget: Number(userBudget) || 100000,
      consultation: consultation || {},
    });
    return res.status(200).json(result);
  } catch (err: any) {
    return res.status(err?.status || 502).json({
      error: err?.code || 'CALIBRATION_ERROR',
      message: err?.message || 'Failed to calibrate consultation budget.',
    });
  }
}
