export default async function handler(_req: any, res: any) {
  const configured = Boolean(process.env.GEMINI_API_KEY?.trim());
  return res.status(200).json({
    ok: true,
    backend: 'eventpilot-vercel',
    geminiConfigured: configured,
    model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  });
}
