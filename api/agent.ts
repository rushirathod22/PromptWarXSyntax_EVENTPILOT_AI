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

  const defaultModel = 'gemini-3.5-flash-lite';
  let model = process.env.GEMINI_MODEL || defaultModel;
  const { systemInstruction, userPrompt, temperature = 0.25 } = req.body ?? {};
  if (!systemInstruction || !userPrompt) {
    return res.status(400).json({ error: 'INVALID_REQUEST', message: 'systemInstruction and userPrompt are required.' });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 50000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature, responseMimeType: 'application/json' },
      }),
    });
    clearTimeout(timeout);

    if (!response.ok) {
      const errBody = await response.text().catch(() => '');
      return res.status(response.status === 429 ? 429 : 502).json({
        error: 'GEMINI_API_ERROR',
        message: `Gemini API returned ${response.status}: ${errBody.slice(0, 300)}`,
      });
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text ?? '').join('') ?? '';
    return res.status(200).json({ text, model });
  } catch (err: any) {
    clearTimeout(timeout);
    return res.status(500).json({ error: 'PROXY_ERROR', message: err?.message || 'Unknown error' });
  }
}
