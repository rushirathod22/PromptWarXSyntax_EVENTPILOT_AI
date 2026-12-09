# EventPilot AI 🎉
### Three Agents. One Verified Event Plan.

<p align="center">
  <strong>An AI-powered event planning platform built with multi-agent collaboration, structured prompting, deterministic budget validation, 3D visualization, and real-world local vendor discovery.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/PromptWars-2026-0EA5E9?style=for-the-badge" alt="PromptWars">
  <img src="https://img.shields.io/badge/AI-Multi--Agent-6366F1?style=for-the-badge" alt="Multi Agent AI">
  <img src="https://img.shields.io/badge/Build-Vibe%20Coding-0284C7?style=for-the-badge" alt="Vibe Coding">
  <img src="https://img.shields.io/badge/Tests-13%20Passing-218653?style=for-the-badge" alt="Tests Passing">
</p>

**Event:** PROMPTWARS × SYNTAX SQUAD  
**Organizer:** Hack2Skill  
**Collaboration:** Syntax Squad  
**Category:** On-Spot Vibe Coding  
**Participation:** Individual / Solo  
**Developer:** Rushikesh Rathod

---

## 🔗 Project Links

| Resource | Link |
|---|---|
| Live Application | https://eventpilot-ai-mu.vercel.app/ |
| GitHub Repository | https://github.com/rushirathod22/PromptWarXSyntax_EVENTPILOT_AI |
| Prompt Documentation | [prompts/](prompts/) (also inspectable via **Prompt Docs** in-app) |
| Architecture & Validation Docs | [docs/architecture.md](docs/architecture.md) · [docs/validation.md](docs/validation.md) |
| LinkedIn Project Post | https://www.linkedin.com/feed/update/urn:li:activity:7536325658885386240/ |

---

# 1. Project Overview

EventPilot AI is an intelligent event planning platform that transforms client event requirements into structured, independently audited execution plans through the collaboration of three specialized AI agents.

Traditional event planning involves multiple interconnected decisions:

- Selecting an appropriate venue near the event location.
- Planning preparation timelines and event-day schedules.
- Managing strict INR budgets without hidden overruns.
- Estimating catering, decoration, AV, and safety expenses.
- Coordinating resources and actionable checklists.
- Identifying operational risks before execution.

A conventional single-prompt AI system can generate an event plan quickly, but it may overlook budget inconsistencies, unrealistic deadlines, scheduling conflicts, and missing safety requirements.

EventPilot AI addresses this problem through a **sequential multi-agent workflow**:

1. **Mastermind:** Plans and decomposes the event into ordered tasks, dependencies, and a chronological event-day schedule.
2. **Workhorse:** Converts the strategy into an itemized INR budget, guest-scaled resource list, and 3-phase checklist.
3. **Devil's Advocate:** Independently audits the generated plan alongside deterministic TypeScript validators, flags errors, and sends work back for targeted correction.

**Our core idea:**

> Don't just generate an event plan. Build a system that challenges, checks, and improves it.

---

# 2. Problem Statement

### The Agent Trio (AI Event Planner)

The official challenge asks participants to build and deploy an AI Event Planner web application.

Users provide:

- Event type.
- Event date.
- Budget (INR).
- Number of guests.

*(EventPilot AI 2.0 also supports an optional **6-Step Guided Client Consultation** covering venue preferences, decor themes, catering tiers, services, and local city vendor discovery.)*

Three AI agents work as a team to generate:

- Event preparation timeline & event-day schedule.
- Itemized INR budget allocation.
- Actionable 3-phase checklist & resource list.
- Independent audit & verification report.

### Required Agent Responsibilities

| Agent | Official Responsibility |
|---|---|
| **Mastermind** | Breaks the task into steps and assigns them |
| **Workhorse** | Completes each step |
| **Devil's Advocate** | Checks for mistakes and risks and sends work back to be fixed |

---

# 3. Our Solution

We developed EventPilot AI around a real server-side multi-agent orchestration engine with Server-Sent Events (SSE) streaming and deterministic TypeScript validation.

### How Our Solution Works

```text
          USER INPUT (4 Mandatory + Optional 6-Step Consultation)
              |
              v
      DATE-AWARE ENGINE (Normal / Accelerated / Rapid-Execution)
              |
              v
        MASTERMIND (Chief Event Strategist)
              |
              v
         WORKHORSE (Event Execution Manager)
              |
              v
      DEVIL'S ADVOCATE + DETERMINISTIC VALIDATOR
              |
         +----+----+
         |         |
       PASS      ISSUES (Budget Overrun / Overlap / Date / Dependency)
         |         |
         v         v
     VALIDATED   CORRECTION (Max 2 Rounds)
         |         |
         v         +----> Responsible Agent (Mastermind / Workhorse)
     FINAL PLAN              |
                             v
                         RE-AUDIT
```

### The Three-Agent Architecture

#### 🧠 Agent 1: Mastermind

**Role:** Chief Event Strategist

Mastermind analyzes the event type, guest count, and date runway (`daysUntilEvent`) to produce an organized execution strategy.

Responsibilities:
- Analyze event requirements and planning mode (`normal`, `accelerated`, `rapid-execution`).
- Decompose the event into ordered preparation tasks with deadlines and dependencies.
- Build a chronological, conflict-free event-day agenda (`HH:MM`).
- Pass the strategic structure to Workhorse.

#### ⚙️ Agent 2: Workhorse

**Role:** Event Execution Manager

Workhorse converts Mastermind's strategy into an executable plan in INR.

Responsibilities:
- Allocate itemized expenses across relevant categories within the budget ceiling.
- Calculate cost per guest and remaining buffer.
- Generate resource requirements and a 3-phase checklist (`Before Event`, `Event Day`, `After Event`) with human-confirmation flags.
- Submit the execution plan for independent auditing.

#### 🛡️ Agent 3: Devil's Advocate

**Role:** Independent Event Auditor

Devil's Advocate reviews both outputs alongside deterministic TypeScript validators.

Responsibilities:
- Verify total budget arithmetic and ceiling compliance.
- Detect overlapping schedule tracks or coordinators.
- Flag circular dependencies, deadline ordering errors, and missing safety tasks.
- Reject non-compliant outputs with targeted correction directives (up to 2 rounds) and only mark `VALIDATED` when all deterministic checks pass.

---

# 4. What Makes EventPilot AI Different?

| Conventional AI Planner | EventPilot AI |
|---|---|
| Single AI response | Three specialized backend agents |
| One-pass planning | Multi-stage SSE-streamed orchestration |
| Unverified AI math | Deterministic TypeScript validation gate |
| Static planning output | Reality-Check Negotiation correction loop |
| Generic task generation | 3-phase checklist + WhatsApp/Email brief drafts |
| No local grounding | **EventPilot Local** (real OpenStreetMap + Leaflet map + Gemini budget fit) |
| No stress testing | **Crisis Lab** (20% budget cut, rain disruption, +20% guest surge) |

### Key Innovation: Reality-Check Negotiation Loop

1. Mastermind creates the strategy and schedule.
2. Workhorse generates the INR budget and checklist.
3. Deterministic validators + Devil's Advocate audit the result.
4. If a budget overrun, date violation, or schedule overlap is detected, Devil's Advocate rejects the affected section with a targeted correction directive.
5. The responsible agent revises only the affected output.
6. The revised plan is re-validated and re-audited before receiving `VALIDATED` status (or `NEEDS ATTENTION` if unresolved after 2 rounds).

> Important: AI-generated planning estimates and feasibility checks are not a substitute for verified vendor quotations, venue confirmations, or professional safety assessments.

---

# 4.1 What Makes Every Step Unique (Step-by-Step)

| Step | What Happens | What Makes It Unique |
|---|---|---|
| **Step 1 — Event Basics & Date Engine** | User enters Event Type, Date, Guests, Budget, and City. | Live OpenStreetMap Nominatim city autocomplete + Date-Aware Engine (`normal`, `accelerated`, `rapid-execution`) computed from runtime date. |
| **Step 2 — Real City Venue Picker** | Wizard automatically fetches real venues in the chosen city. | Queries OpenStreetMap Overpass mirrors with Gemini INR cost estimates; selecting a venue locks its real estimated cost into the budget. |
| **Step 3 — Visual Theme & Decor** | User picks a visual theme, quality tier, and 11 decor elements. | Real-time itemization of stage, backdrop, lighting, and floral elements instead of generic decor percentages. |
| **Step 4 — Catering & Dietary Planner** | User configures Veg/Non-Veg, service style, courses, and allergies. | Calculates per-plate INR estimates scaled to exact guest count and passes dietary constraints to Workhorse & Mastermind. |
| **Step 5 — Services & Support Matrix** | User marks 15 services as *Required*, *Optional*, *Skip*, or *Recommend*. | Preserves mandatory safety/first-aid items while letting optional add-ons be negotiated if budget is tight. |
| **Step 6 — Gemini Budget Calibration** | `/api/consultation/estimate` calibrates all 13 cost categories. | **Intelligent Budget Negotiation**: shows exact INR shortfall and one-click client-approved alternatives instead of silently downgrading quality. |
| **Step 7 — Live 3-Agent SSE & 3D Workspace** | `/api/plan/stream` streams Mastermind → Workhorse → Devil's Advocate. | Interactive **3D EventPilot Universe** (`Three.js` + `React Three Fiber`) animates in sync with real backend SSE agent states & handoffs. |
| **Step 8 — Deterministic Validation Gate** | TypeScript validators check math, dates, overlaps, and DAG dependencies. | Never trusts LLM arithmetic alone — `VALIDATED` is awarded only when all deterministic checks pass. |
| **Step 9 — EventPilot Local + Leaflet Map** | Real business discovery + interactive **Leaflet** map + `Select & Audit Budget`. | Selecting a local partner updates the budget category, preserves the previous plan, and triggers Devil's Advocate to re-audit. |
| **Step 10 — Crisis Lab & Executive Report** | Stress-tests 20% budget cut, rain, or +20% guest surge + PDF/Print report. | Preserves the original verified plan untouched while comparing hypothetical scenarios side by side. |

---

# 5. Planning Workspace & Application Walkthrough

Once you complete the **6-Step Guided Client Consultation** (Event Basics → Real City Venue Picker → Decor & Theme → Catering → Services → Gemini Budget Calibration), the **Planning Workspace** opens with 8 dedicated sections in the sidebar:

## 5.1 Overview (Command Center + 3D EventPilot Universe)
- Interactive 3D **EventPilot Universe** (`Three.js` + `React Three Fiber`) showing the miniature event venue and three AI companions animated by real backend SSE states.
- Top summary cards (**Event Overview**, **Planning Progress**, **Plan Validation**).
- Horizontal 3-agent collaboration cards (**Mastermind**, **Workhorse**, **Devil's Advocate**) with animated curved handoff connectors.
- Live plain-language timeline (*"What is happening with your event?"*) with expandable technical details.

## 5.2 Event Schedule
- Chronological preparation timeline and event-day run of show (`HH:MM`, track/location, coordinator, indoor/outdoor tags).
- Interactive filters (`All`, `Upcoming`, `Completed`, `High Priority`) and task completion toggles.

## 5.3 Budget Planner
- Donut chart and horizontal category share bars in Indian Rupee formatting (`₹1,00,000`).
- Displays Total Budget, Allocated, Remaining Buffer, Cost per Guest, and **before-and-after Reality-Check comparisons** when Devil's Advocate requests a revision.

## 5.4 Smart Checklist
- Actionable tasks grouped into *Before the Event*, *Event Day*, and *After the Event*.
- Status and priority filters, animated completion progress bar, human-confirmation flags, and a **WhatsApp & Email Vendor/Team Message Draft Generator**.

## 5.5 Local Partners (EventPilot Local)
- Live city autocomplete (`OpenStreetMap Nominatim`) and real-world business discovery (`OpenStreetMap Overpass API` across 9 vendor categories).
- Interactive **Leaflet** map (`VenueMap.tsx`) plotting the search center and every discovered partner with distance and estimated INR cost popups.
- Vendor cards with photos, addresses, contact/website links, Gemini city-aware budget compatibility badges, shortlist filtering, and **Select & Audit Budget** (updates the budget category, preserves the previous plan, and triggers Devil's Advocate to re-audit).

## 5.6 Audit & Safety
- Displays all 5 deterministic validation gates (*Budget*, *Date & Timeline*, *Schedule*, *Dependencies*, *Checklist*).
- Severity-coded issues, expandable details, and round-by-round correction history explaining what was flagged and how it was fixed.

## 5.7 Crisis Simulator
- Stress-tests your verified plan against **Budget drops by 20%**, **Unexpected rain**, and **Guest count increases by 20%**.
- Clearly labelled as hypothetical scenarios while preserving the original plan untouched for side-by-side comparison.

## 5.8 Final Event Plan
- Executive report consolidating Event Overview, Itemized Budget table, Event-Day Run of Show, Preparation Timeline, Checklist, Resource Requirements, and Quality Assurance summary.
- Includes **Download PDF**, **Print Plan**, **Copy Summary**, and validation-gated **Verified Event Plan** badge.

## 5.9 Prompt Documentation
- Accessible from the top bar (**Prompt Docs**) so judges can inspect the exact system instructions and JSON contracts for Mastermind, Workhorse, and Devil's Advocate.

---

# 6. System Architecture

EventPilot AI uses a sequential multi-agent architecture with real-time Server-Sent Events (SSE) streaming, deterministic TypeScript validation, and live OpenStreetMap + Gemini integrations:

```mermaid
flowchart TD
    U["User / Client Browser"] --> UI["React 19 + Tailwind + Three.js + Leaflet"]
    UI --> WIZ["6-Step Guided Consultation Wizard"]
    WIZ -->|"POST /api/consultation/estimate"| CAL["Gemini Budget Calibration"]
    WIZ -->|"POST /api/plan/stream (SSE)"| API["Backend API (Express / Vercel Serverless)"]

    API --> DATE["Date-Aware Engine (Normal / Accelerated / Rapid)"]
    DATE --> MM["Agent 1: Mastermind (Chief Event Strategist)"]
    MM --> WH["Agent 2: Workhorse (Execution & INR Budget)"]
    WH --> DA["Agent 3: Devil's Advocate (Independent Auditor)"]

    MM & WH & DA <-->|"503 Retry & Model Fallback"| GEM["Google Gemini API"]

    DA --> VAL["Deterministic Validation Engine (Budget, Date, Schedule, DAG, Checklist)"]
    VAL -->|"Issues Found (Max 2 Rounds)"| CORR["Targeted Correction Directive"]
    CORR -->|"Re-plan Affected Section"| MM
    CORR -->|"Re-allocate Budget"| WH

    VAL -->|"All Checks Passed"| FINAL["Validated Event Plan + 8 Workspace Views"]
    FINAL --> LOC["EventPilot Local (OpenStreetMap + Leaflet Map)"]
    LOC -->|"GET /api/locations/suggest & POST /api/vendors/search"| OSM["OpenStreetMap Nominatim & Overpass"]
    LOC -->|"Select Partner & Re-Audit"| DA
    FINAL --> CRISIS["Crisis Simulator (20% Budget Cut / Rain / +20% Guests)"]
```

---

# 7. Technology Stack

| Technology | Purpose |
|---|---|
| **React 19 + TypeScript** | Type-safe modular frontend with `React.lazy` route splitting |
| **Vite 8 + Tailwind CSS v4** | Fast build tooling and Sky Blue / Indigo SaaS design system |
| **Framer Motion** | Purposeful UI transitions with `prefers-reduced-motion` support |
| **Three.js + React Three Fiber + Drei** | Interactive 3D Hero Venue (`HeroVenue3D`) & `EventPilotUniverse` |
| **Recharts** | Interactive INR budget donut and analytics visualizations |
| **Leaflet** | Interactive vendor discovery map (`VenueMap.tsx`) |
| **Lucide Icons** | Crisp vector iconography |
| **Node.js + Express (`backend/`)** | Secure server-side Gemini proxy, SSE orchestrator, and OSM vendor discovery |
| **Google Gemini API** | `gemini-3.5-flash-lite` with automatic 503/429 retry & fallback |
| **OpenStreetMap (Nominatim + Overpass)** | Live geocoding and real-world local business discovery |
| **Vitest + Oxlint** | Deterministic unit testing (13 passing tests) and linting |
| **Vercel** | Production hosting + serverless API functions (`api/*.ts`) |

---

# 8. Prompt Engineering Methodology

All agent system prompts and JSON output contracts are documented in the repository:
- [prompts/mastermind.md](prompts/mastermind.md)
- [prompts/workhorse.md](prompts/workhorse.md)
- [prompts/devils-advocate.md](prompts/devils-advocate.md)
- [prompts/correction-prompts.md](prompts/correction-prompts.md)
- [prompts/crisis-simulation.md](prompts/crisis-simulation.md)

Core prompt design principles:
1. Strict role separation (Strategist vs Execution Manager vs Independent Auditor).
2. Structured JSON-only output contracts validated before entering the UI.
3. Explicit anti-fabrication rules (never invent confirmed vendor bookings, ratings, or verified market quotes).
4. Targeted correction-loop directives rather than full-plan regeneration.

---

# 9. Installation and Local Setup

## Prerequisites
- **Node.js** (LTS recommended) & **npm**
- **Git**
- A **Google Gemini API key** (optional — an explicitly labelled **Demo Mode** is available if no key is configured)

## Step 1: Clone the repository
```bash
git clone https://github.com/rushirathod22/PromptWarXSyntax_EVENTPILOT_AI.git
cd PromptWarXSyntax_EVENTPILOT_AI
```

## Step 2: Install dependencies
```bash
npm install
```

## Step 3: Configure environment variables
Copy `.env.example` to `.env` and add your **server-side** Gemini API key:
```bash
cp .env.example .env
```
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
PORT=3001
```

> **Security note:** `GEMINI_API_KEY` is read exclusively by `backend/server.mjs` and `api/*.ts` serverless functions. It is **never** exposed in `VITE_` client environment variables. Never commit `.env` to GitHub.

## Step 4: Start the development servers
```bash
npm run dev
```
This starts both the Express backend (`http://localhost:3001`) and Vite frontend (`http://localhost:5173`).

## Step 5: Run tests, lint, and production build
```bash
npm test      # Runs 13 deterministic validation, orchestration, and formatter tests
npm run lint  # Runs oxlint across all source files
npm run build # Runs TypeScript check + Vite production build
```
