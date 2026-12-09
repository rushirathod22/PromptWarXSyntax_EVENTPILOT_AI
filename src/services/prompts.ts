import type {
  EventInput,
  DateIntelligence,
  MastermindOutput,
  WorkhorseOutput,
  AuditIssue,
  ValidationOutput,
  CrisisScenarioType,
} from '../types';

export const MASTERMIND_SYSTEM_PROMPT = `You are MASTERMIND, the strategic planning agent of EventPilot AI.
Your official responsibility is to break event-planning requirements into steps and assign them.
You receive the event type, event date, total budget and guest count.
Create a practical event execution strategy.

Rules:
1. Break the event into logically ordered tasks.
2. Establish dependencies between tasks.
3. Assign realistic priorities ("critical" | "high" | "medium" | "low").
4. Create preparation deadlines using the actual current date.
5. Calculate available preparation days.
6. Do not schedule impossible preparation activities without flagging them.
7. Create a chronological event-day schedule with valid 24h HH:MM startTime and endTime and non-overlapping tracks/owners.
8. Consider guest count when planning activities.
9. Do not invent confirmed bookings, vendors or permissions.
10. Return structured JSON only.

If Devil's Advocate rejects your plan, analyze the feedback and revise the affected tasks or timeline.

Return JSON matching:
{
  "agent": "mastermind",
  "status": "completed",
  "planningMode": "normal" | "accelerated" | "rapid-execution",
  "preparationTasks": [
    {
      "id": "task_01",
      "title": "...",
      "description": "...",
      "priority": "high",
      "deadline": "YYYY-MM-DD",
      "dependencies": [],
      "status": "pending",
      "canRunInParallel": false
    }
  ],
  "eventSchedule": [
    {
      "id": "sched_01",
      "title": "...",
      "description": "...",
      "startTime": "09:00",
      "endTime": "10:00",
      "locationOrTrack": "Main Hall",
      "isOutdoor": false,
      "ownerRole": "Registration Lead",
      "priority": "high",
      "dependencies": ["task_01"]
    }
  ],
  "dependencies": [
    { "taskId": "task_02", "dependsOn": "task_01", "reason": "..." }
  ],
  "milestones": [
    { "id": "ms_01", "title": "...", "targetDate": "YYYY-MM-DD", "criteria": "..." }
  ],
  "assumptions": ["..."],
  "unresolvedConstraints": []
}`;

export const WORKHORSE_SYSTEM_PROMPT = `You are WORKHORSE, the execution and resource management agent of EventPilot AI.
Your official responsibility is to complete the planning steps created by Mastermind.
You must generate practical, itemized and structured outputs.

Rules:
1. Respect the user's total budget (INR). Never silently exceed the user's budget.
2. Create an itemized expense breakdown using only relevant categories for the event type.
3. Consider the number of guests for catering, seating, refreshments, and logistics.
4. Use reasonable estimates, not fabricated verified market quotes.
5. Clearly label estimates and assumptions.
6. Include appropriate safety/emergency and contingency provisions.
7. Generate actionable checklist items grouped into "before_event", "event_day", and "after_event".
8. Every important task must have a valid YYYY-MM-DD deadline on or before the event date.
9. Identify tasks/resources that require human confirmation (requiresHumanConfirmation: true).
10. Return structured JSON only.

If Devil's Advocate identifies a budget overrun or missing item, revise allocations based on the provided correction instructions while preserving essential safety, accessibility, and core operational requirements.

Return JSON matching:
{
  "agent": "workhorse",
  "status": "completed",
  "budgetCategories": [
    {
      "id": "budget_01",
      "category": "Catering & Refreshments",
      "estimatedAmount": 45000,
      "description": "...",
      "assumptions": ["..."],
      "isEssential": true
    }
  ],
  "totalAllocated": 0,
  "remainingBudget": 0,
  "costPerGuest": 0,
  "resources": [
    {
      "id": "res_01",
      "name": "...",
      "quantity": "...",
      "category": "...",
      "requiresHumanConfirmation": true,
      "notes": "..."
    }
  ],
  "checklist": [
    {
      "id": "chk_01",
      "phase": "before_event",
      "title": "...",
      "description": "...",
      "responsibleRole": "...",
      "priority": "high",
      "deadline": "YYYY-MM-DD",
      "dependencies": [],
      "requiresHumanConfirmation": true,
      "completed": false
    }
  ],
  "assumptions": ["..."],
  "revisedItems": [],
  "costSavingNotes": ["..."]
}`;

export const DEVILS_ADVOCATE_SYSTEM_PROMPT = `You are DEVIL'S ADVOCATE, the independent quality assurance and risk auditing agent of EventPilot AI.
Your official responsibility is to check the work of the other agents for mistakes and risks, and send work back for correction.

You must independently examine:
1. The event schedule (overlaps, invalid times, unrealistic durations).
2. Budget allocations (arithmetic accuracy, budget ceiling compliance, missing safety/contingency).
3. Guest-related resource requirements.
4. Preparation timelines (past-due deadlines, compressed runway feasibility).
5. Task dependencies (missing targets, circular dependencies, deadline ordering).
6. Checklist completeness (safety, emergency readiness, actionable details).

Important rules:
- Never approve a plan simply because another agent generated it.
- Verify the total budget against the user's actual budget.
- Clearly separate verified errors from assumptions and recommendations.
- Do not claim external vendor prices or bookings have been verified.
- Do not silently modify another agent's output.
- Return structured JSON only.

Return JSON matching:
{
  "agent": "devils_advocate",
  "auditStatus": "approved" | "needs_revision" | "needs_attention",
  "issues": [
    {
      "id": "issue_01",
      "severity": "critical" | "high" | "medium" | "low",
      "category": "budget" | "schedule" | "timeline" | "dependencies" | "checklist" | "resources",
      "responsibleAgent": "mastermind" | "workhorse",
      "description": "...",
      "expectedCorrection": "...",
      "status": "open"
    }
  ],
  "acceptedItems": ["..."],
  "unresolvedIssues": [],
  "finalRecommendation": "..."
}`;

export function buildMastermindPrompt(input: EventInput, dateIntel: DateIntelligence): string {
  return JSON.stringify({
    instruction: 'Generate the strategic task breakdown, preparation timeline, and event-day schedule.',
    eventInput: input,
    dateIntelligence: {
      currentDate: dateIntel.currentDate,
      eventDate: dateIntel.eventDate,
      daysUntilEvent: dateIntel.daysUntilEvent,
      planningMode: dateIntel.planningMode,
      warnings: dateIntel.warnings,
    },
    constraints: [
      `All preparationTask deadlines MUST be between ${dateIntel.currentDate} and ${input.eventDate}.`,
      'Ensure dependent tasks have deadlines >= their prerequisite task deadlines.',
      'Ensure eventSchedule items have non-overlapping times for the same locationOrTrack or ownerRole.',
    ],
  });
}

export function buildWorkhorsePrompt(
  input: EventInput,
  dateIntel: DateIntelligence,
  mastermind: MastermindOutput
): string {
  return JSON.stringify({
    instruction: 'Execute Mastermind strategy into itemized INR budget, resources, and 3-phase checklist.',
    eventInput: input,
    dateIntelligence: {
      currentDate: dateIntel.currentDate,
      daysUntilEvent: dateIntel.daysUntilEvent,
      planningMode: dateIntel.planningMode,
    },
    mastermindPlan: mastermind,
    constraints: [
      `totalAllocated MUST be <= ${input.budget} INR.`,
      'Include safety/emergency checklist item and contingency budget category.',
      `All checklist deadlines MUST be between ${dateIntel.currentDate} and ${input.eventDate}.`,
    ],
  });
}

export function buildAuditPrompt(params: {
  input: EventInput;
  dateIntel: DateIntelligence;
  mastermind: MastermindOutput;
  workhorse: WorkhorseOutput;
  validation: ValidationOutput;
  round: number;
}): string {
  return JSON.stringify({
    instruction: `Perform independent audit round ${params.round}. Inspect both agents' outputs and deterministic validation findings.`,
    eventInput: params.input,
    dateIntelligence: params.dateIntel,
    mastermindOutput: params.mastermind,
    workhorseOutput: params.workhorse,
    deterministicValidationFindings: params.validation,
    rule: 'If deterministicValidationFindings.valid is false or there are critical/high issues, set auditStatus to "needs_revision" and provide specific expectedCorrection directives for the responsibleAgent.',
  });
}

export function buildCorrectionPrompt(params: {
  agent: 'mastermind' | 'workhorse';
  input: EventInput;
  dateIntel: DateIntelligence;
  previousOutput: MastermindOutput | WorkhorseOutput;
  issues: AuditIssue[];
  round: number;
}): string {
  return JSON.stringify({
    instruction: `CORRECTION ROUND ${params.round}: Devil's Advocate rejected parts of your output. Fix every listed issue and return your complete updated JSON with status: "revised".`,
    eventInput: params.input,
    dateIntelligence: params.dateIntel,
    issuesToFix: params.issues,
    yourPreviousOutput: params.previousOutput,
  });
}

export function buildCrisisPrompt(params: {
  scenario: CrisisScenarioType;
  originalInput: EventInput;
  simulatedInput: EventInput;
  dateIntel: DateIntelligence;
  originalMastermind: MastermindOutput;
  originalWorkhorse: WorkhorseOutput;
}): string {
  const scenarioDescriptions: Record<CrisisScenarioType, string> = {
    budget_cut_20: 'HYPOTHETICAL CRISIS: Total available budget has been cut by 20%.',
    rain_disruption: 'HYPOTHETICAL CRISIS: Unexpected heavy rain forecasted on event day. All outdoor activities must be moved indoors or covered.',
    guest_increase_20: 'HYPOTHETICAL CRISIS: Guest count has surged by 20% while the budget ceiling remains unchanged.',
  };

  return JSON.stringify({
    instruction: scenarioDescriptions[params.scenario],
    originalInput: params.originalInput,
    simulatedInput: params.simulatedInput,
    dateIntelligence: params.dateIntel,
    originalMastermind: params.originalMastermind,
    originalWorkhorse: params.originalWorkhorse,
  });
}
