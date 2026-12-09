# EventPilot AI

**Three Agents. One Verified Event Plan.**

Built for **PromptWars x Syntax Squad** (Official Problem: *The Agent Trio — AI Event Planner*).

## Problem Statement
Event planning requires simultaneous coordination of schedules, budgets, dependencies, and safety contingencies. A single AI prompt often hallucinates budgets, creates overlapping sessions, or misses critical tasks.

## Product Overview & Core Innovation
EventPilot AI transforms **4 basic inputs** (Event Type, Event Date, Total Budget in INR, Number of Guests) into a complete, audited execution plan using **three collaborating AI agents** and a **Reality-Check Negotiation Engine**:

1. **Mastermind** (*Chief Event Strategist*) — Breaks the event into preparation tasks, dependencies, milestones, and a chronological event-day schedule.
2. **Workhorse** (*Event Execution Manager*) — Allocates the INR budget across relevant categories, scales resources to guest count, and builds a 3-phase checklist.
3. **Devil's Advocate** (*Independent Event Auditor*) — Reviews both outputs alongside our deterministic TypeScript validation engine, rejects overruns or conflicts, and forces targeted revisions (up to 2 correction rounds).

### Key Features
- **Agent Command Center**: Real-time 3-column workspace with animated agent cards, handoff signals, and live activity feed.
- **Date-Aware Planning Engine**: Automatically adapts between *Normal*, *Accelerated*, and *Rapid-Execution* modes based on days remaining.
- **Deterministic Validation Gate**: Independently verifies INR arithmetic, budget ceilings, date ordering, schedule overlaps, and DAG dependencies.
- **EventPilot Crisis Lab**: Stress-tests the verified plan against a **20% Budget Cut**, **Unexpected Rain Disruption**, or **20% Guest Surge** without overwriting the original plan.
- **Vendor & Team Brief Generator**: Generates WhatsApp-ready and Email-ready quotation/assignment drafts for checklist items.
- **Inspectable Prompt Docs**: Built-in modal for judges to inspect all agent system prompts and JSON schemas.

## Technology Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, Lucide Icons
- **Backend / API Proxy**: Express (`server/index.mjs`) + Vercel Serverless (`api/agent.ts`) calling Google Gemini API
- **Testing**: Vitest (`src/validation/__tests__/validation.test.ts`)

## Setup Instructions

1. **Clone the repository**
   ```bash
   git clone https://github.com/rushirathod22/PromptWarXSyntax.git
   cd PromptWarXSyntax
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   Copy `.env.example` to `.env` and add your server-side Google Gemini API key:
   ```bash
   cp .env.example .env
   ```
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   PORT=3001
   ```
   *(If `GEMINI_API_KEY` is not set, the app provides an explicitly labelled **Demo Mode (Simulated)** so you can still test the full Reality-Check Negotiation Engine.)*

4. **Run locally**
   ```bash
   npm run dev
   ```
   Opens Vite frontend (proxying `/api` to `http://localhost:3001`).

5. **Run deterministic validation tests & production build**
   ```bash
   npm test
   npm run build
   ```

## Prompt Engineering & Validation Docs
- [prompts/mastermind.md](prompts/mastermind.md)
- [prompts/workhorse.md](prompts/workhorse.md)
- [prompts/devils-advocate.md](prompts/devils-advocate.md)
- [prompts/correction-prompts.md](prompts/correction-prompts.md)
- [prompts/crisis-simulation.md](prompts/crisis-simulation.md)
- [docs/architecture.md](docs/architecture.md)
- [docs/validation.md](docs/validation.md)

## Known Limitations
- Estimated INR budgets are planning benchmarks, not verified vendor quotes; tasks marked **Needs Human Confirmation** require organizer sign-off.
- Maximum 2 automatic correction rounds per orchestration run to prevent infinite agent loops; any remaining issues are surfaced under `NEEDS ATTENTION`.
