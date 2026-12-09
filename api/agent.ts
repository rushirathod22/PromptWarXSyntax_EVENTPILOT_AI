import { callGeminiJSON } from '../backend/agents/geminiClient.mjs';

export default async function handler(req: any, res: any) {
  if (req.method === 'GET') {
    const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
    return res.status(200).json({
      ok: true,
      geminiConfigured: configured,
      model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'METHOD_NOT_ALLOWED', message: 'Only GET and POST are supported.' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message: 'GEMINI_API_KEY is not configured in Vercel environment variables.',
    });
  }

  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const { systemInstruction, userPrompt, temperature = 0.25 } = req.body ?? {};
  if (!systemInstruction || !userPrompt) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'systemInstruction and userPrompt are required.' });
  }

  try {
    const { data, model: usedModel } = await callGeminiJSON({
      apiKey,
      model,
      systemInstruction,
      userPrompt,
      temperature,
    });
    return res.status(200).json({ text: JSON.stringify(data), model: usedModel });
  } catch (err: any) {
    return res.status(err?.status || 500).json({
      error: err?.code || 'PROXY_ERROR',
      message: err?.message || 'Unknown error',
    });
  }
}
