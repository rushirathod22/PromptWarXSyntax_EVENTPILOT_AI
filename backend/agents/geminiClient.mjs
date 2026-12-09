const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

export async function callGeminiJSON({
  apiKey,
  model = DEFAULT_MODEL,
  systemInstruction,
  userPrompt,
  temperature = 0.25,
  timeoutMs = 50000,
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

  try {
    let usedModel = model;
    let res = await invoke(usedModel);

    if (res.status === 404 && usedModel !== DEFAULT_MODEL) {
      usedModel = DEFAULT_MODEL;
      res = await invoke(usedModel);
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      const error = new Error(`Gemini API returned ${res.status}: ${errBody.slice(0, 300)}`);
      error.status = res.status === 429 ? 429 : 502;
      error.code = res.status === 429 ? 'RATE_LIMITED' : 'GEMINI_API_ERROR';
      throw error;
    }

    const data = await res.json();
    const rawText =
      data?.candidates?.[0]?.content?.parts?.map((p) => p?.text ?? '').join('') ?? '';

    if (!rawText) {
      const err = new Error('Gemini returned an empty response.');
      err.status = 502;
      err.code = 'EMPTY_MODEL_RESPONSE';
      throw err;
    }

    return { data: parseModelJSON(rawText), model: usedModel };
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
