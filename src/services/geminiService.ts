export interface HealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  model: string;
}

export class AIServiceError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 500) {
    super(message);
    this.name = 'AIServiceError';
    this.code = code;
    this.status = status;
  }
}

export async function checkApiHealth(): Promise<HealthStatus> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      return { ok: false, geminiConfigured: false, model: 'unavailable' };
    }
    return (await res.json()) as HealthStatus;
  } catch {
    return { ok: false, geminiConfigured: false, model: 'unavailable' };
  }
}

function extractJSON(raw: string): unknown {
  const trimmed = raw.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if present
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch?.[1]) {
      return JSON.parse(fenceMatch[1].trim());
    }
    // Fallback: extract first { ... } block
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new AIServiceError('MALFORMED_JSON', 'Model returned malformed JSON that could not be parsed.', 502);
  }
}

export async function callAgentJSON<T>(params: {
  systemInstruction: string;
  userPrompt: string;
  temperature?: number;
}): Promise<T> {
  const res = await fetch('/api/agent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const payload = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new AIServiceError(
      payload?.error || 'API_ERROR',
      payload?.message || `Agent request failed with status ${res.status}`,
      res.status
    );
  }

  if (!payload?.text) {
    throw new AIServiceError('EMPTY_RESPONSE', 'Agent API returned an empty payload.', 502);
  }

  return extractJSON(payload.text) as T;
}
