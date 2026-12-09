const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function callGeminiJSON({
  apiKey,
  model = DEFAULT_MODEL,
  systemInstruction,
  userPrompt,
  temperature = 0.25,
  timeoutMs = 55000,
}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const invoke = async (modelName) => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      modelName
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    return fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json',
        },
      }),
    });
  };

  const candidates = Array.from(new Set([model, ...FALLBACK_MODELS]));

  try {
    let lastStatus = 502;
    let lastErrBody = '';

    for (const candidateModel of candidates) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        const res = await invoke(candidateModel);
        if (res.ok) {
          const data = await res.json();
          const rawText =
            data?.candidates?.[0]?.content?.parts?.map((p) => p?.text ?? '').join('') ?? '';

          if (!rawText) {
            const err = new Error('Gemini returned an empty response.');
            err.status = 502;
            err.code = 'EMPTY_MODEL_RESPONSE';
            throw err;
          }

          return { data: parseModelJSON(rawText), model: candidateModel };
        }

        lastStatus = res.status;
        lastErrBody = await res.text().catch(() => '');

        // If 404 (model retired/unavailable), skip retries on this model and try next fallback
        if (res.status === 404) {
          break;
        }

        // If 503 (high demand) or 429 (rate limit), wait briefly and retry
        if ((res.status === 503 || res.status === 429) && attempt === 1) {
          await sleep(1200);
          continue;
        }

        // Otherwise move to next fallback model if 503/429
        if (res.status === 503 || res.status === 429) {
          break;
        }

        // Other client/auth errors (e.g. 400, 401, 403) should surface immediately
        const error = new Error(`Gemini API returned ${res.status}: ${lastErrBody.slice(0, 300)}`);
        error.status = res.status;
        error.code = 'GEMINI_API_ERROR';
        throw error;
      }
    }

    const error = new Error(
      `Gemini API returned ${lastStatus} across fallback models: ${lastErrBody.slice(0, 260)}`
    );
    error.status = lastStatus === 429 ? 429 : 503;
    error.code = lastStatus === 429 ? 'RATE_LIMITED' : 'AI_HIGH_DEMAND';
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

function parseModelJSON(raw) {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fence?.[1]) return JSON.parse(fence[1].trim());
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    const err = new Error('Model returned malformed JSON.');
    err.status = 502;
    err.code = 'MALFORMED_JSON';
    throw err;
  }
}
