# EventPilot AI — System Architecture

EventPilot AI separates event planning into three specialized agents orchestrated sequentially with a deterministic TypeScript validation gate:

1. **Mastermind (Chief Event Strategist)** — Decomposes the 4 user inputs into preparation tasks, dependencies, milestones, and an event-day agenda adapted to the Date-Aware Planning Engine (`normal`, `accelerated`, `rapid-execution`).
2. **Workhorse (Event Execution Manager)** — Translates Mastermind's strategy into an itemized INR budget, guest-scaled resource requirements, and a 3-phase checklist (`before_event`, `event_day`, `after_event`).
3. **Devil's Advocate (Independent Event Auditor)** — Audits both outputs alongside the Deterministic Validation Engine. If critical or high issues exist, it rejects the output and issues targeted correction directives (max 2 rounds).

## Security & API Proxy
- Google Gemini API calls are executed server-side via `server/index.mjs` (local dev) or `api/agent.ts` (Vercel serverless).
- `GEMINI_API_KEY` is never exposed in client-side bundles.
- When `GEMINI_API_KEY` is unavailable, the UI offers an explicitly labelled **Demo Mode (Simulated)** so no simulated execution is ever misrepresented as live AI.
