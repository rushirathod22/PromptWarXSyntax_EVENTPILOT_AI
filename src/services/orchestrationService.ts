import type {
  EventInput,
  AgentRole,
  AgentCardStatus,
  WorkflowStage,
  AgentHandoff,
  ActivityLogEntry,
  OrchestrationResult,
  MastermindOutput,
  WorkhorseOutput,
  DevilsAdvocateOutput,
  CorrectionRecord,
  AuditIssue,
  CrisisScenarioType,
  CrisisComparison,
} from '../types';
import { analyzeEventDate, runDeterministicValidation } from '../validation';
import { callAgentJSON } from './geminiService';
import {
  MASTERMIND_SYSTEM_PROMPT,
  WORKHORSE_SYSTEM_PROMPT,
  DEVILS_ADVOCATE_SYSTEM_PROMPT,
  buildMastermindPrompt,
  buildWorkhorsePrompt,
  buildAuditPrompt,
  buildCorrectionPrompt,
  buildCrisisPrompt,
} from './prompts';
import {
  generateDemoMastermind,
  generateDemoWorkhorse,
  generateDemoAudit,
} from './demoSimulation';
import { formatINR } from '../utils/formatters';

export interface OrchestrationCallbacks {
  onStageChange?: (stage: WorkflowStage) => void;
  onAgentStatusChange?: (agent: AgentRole, status: AgentCardStatus, currentTask: string) => void;
  onHandoff?: (handoff: AgentHandoff) => void;
  onActivity?: (entry: ActivityLogEntry) => void;
  onPartialUpdate?: (partial: {
    mastermind?: MastermindOutput;
    workhorse?: WorkhorseOutput;
    devilsAdvocate?: DevilsAdvocateOutput;
  }) => void;
}

const MAX_CORRECTION_ROUNDS = 2;

function nowTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function uid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

async function pause(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function mergeValidationIntoIssues(
  daIssues: AuditIssue[],
  validationIssues: ReturnType<typeof runDeterministicValidation>['issues']
): AuditIssue[] {
  const merged = [...daIssues];
  for (const vi of validationIssues) {
    const alreadyCovered = merged.some(
      (m) =>
        m.responsibleAgent === vi.responsibleAgent &&
        m.category === (vi.category === 'date' ? 'timeline' : vi.category) &&
        m.severity === vi.severity
    );
    if (!alreadyCovered) {
      merged.push({
        id: vi.id,
        severity: vi.severity,
        category: vi.category === 'date' ? 'timeline' : vi.category,
        responsibleAgent: vi.responsibleAgent,
        description: `[Deterministic Validator] ${vi.message}`,
        expectedCorrection: vi.expectedCorrection,
        status: 'open',
      });
    }
  }
  return merged;
}

async function tryBackendStream(
  input: EventInput,
  callbacks: OrchestrationCallbacks
): Promise<OrchestrationResult | null> {
  const res = await fetch('/api/plan/stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (res.status === 404) {
    return null; // Fallback to /api/agent serverless mode
  }

  if (!res.ok) {
    const errPayload = await res.json().catch(() => ({}));
    throw new Error(errPayload?.message || `Backend returned ${res.status}`);
  }

  const reader = res.body?.getReader();
  if (!reader) return null;

  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult: OrchestrationResult | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const chunks = buffer.split('\n\n');
    buffer = chunks.pop() ?? '';

    for (const chunk of chunks) {
      const lines = chunk.split('\n');
      let eventName = 'message';
      let dataStr = '';
      for (const line of lines) {
        if (line.startsWith('event:')) eventName = line.slice(6).trim();
        else if (line.startsWith('data:')) dataStr += line.slice(5).trim();
      }
      if (!dataStr) continue;
      const payload = JSON.parse(dataStr);

      if (eventName === 'stage') callbacks.onStageChange?.(payload.stage);
      else if (eventName === 'agent_status')
        callbacks.onAgentStatusChange?.(payload.agent, payload.status, payload.task);
      else if (eventName === 'handoff') callbacks.onHandoff?.(payload);
      else if (eventName === 'activity') callbacks.onActivity?.(payload);
      else if (eventName === 'partial') callbacks.onPartialUpdate?.(payload);
      else if (eventName === 'error') throw new Error(payload.message || 'Backend orchestration error');
      else if (eventName === 'complete') finalResult = payload as OrchestrationResult;
    }
  }

  if (!finalResult) {
    throw new Error('Backend stream ended without returning a final event plan.');
  }

  return finalResult;
}

export async function runOrchestration(
  input: EventInput,
  options: { useDemoMode?: boolean; scenario?: CrisisScenarioType } = {},
  callbacks: OrchestrationCallbacks = {}
): Promise<OrchestrationResult> {
  const isDemoMode = Boolean(options.useDemoMode);

  if (!isDemoMode && !options.scenario) {
    const streamed = await tryBackendStream(input, callbacks);
    if (streamed) return streamed;
  }

  const handoffs: AgentHandoff[] = [];
  const activityLog: ActivityLogEntry[] = [];
  const correctionHistory: CorrectionRecord[] = [];

  const emitActivity = (
    actor: ActivityLogEntry['actor'],
    title: string,
    detail: string,
    type: ActivityLogEntry['type'] = 'info'
  ) => {
    const entry: ActivityLogEntry = {
      id: uid('act'),
      timestamp: nowTime(),
      actor,
      title,
      detail,
      type,
    };
    activityLog.push(entry);
    callbacks.onActivity?.(entry);
  };

  const emitHandoff = (
    from: AgentHandoff['from'],
    to: AgentHandoff['to'],
    reason: string,
    requestedAction: string,
    issueId?: string,
    revisionResult?: string
  ) => {
    const ho: AgentHandoff = {
      id: uid('ho'),
      from,
      to,
      timestamp: nowTime(),
      reason,
      requestedAction,
      issueId,
      revisionResult,
    };
    handoffs.push(ho);
    callbacks.onHandoff?.(ho);
  };

  // STEP 1: Date Intelligence
  callbacks.onStageChange?.('GENERATING');
  const dateIntelligence = analyzeEventDate(input.eventDate);
  emitActivity(
    'system',
    'Date-Aware Engine Initialized',
    `Mode: ${dateIntelligence.modeLabel} (${dateIntelligence.daysUntilEvent} days until ${input.eventDate}).`,
    dateIntelligence.warnings.length > 0 ? 'warning' : 'info'
  );

  if (!dateIntelligence.isValid) {
    throw new Error(dateIntelligence.warnings[0] || 'Invalid event date.');
  }

  // STEP 2: Mastermind Planning
  callbacks.onStageChange?.('PLANNING');
  callbacks.onAgentStatusChange?.('mastermind', 'THINKING', 'Analyzing event scope, date runway & task dependencies...');
  emitActivity(
    'mastermind',
    isDemoMode ? '[DEMO MODE] Mastermind Strategizing' : 'Mastermind Strategizing',
    `Decomposing ${input.eventType} for ${input.guestCount} guests into tasks and event-day schedule.`
  );

  let mastermind: MastermindOutput;
  if (isDemoMode) {
    await pause(650);
    mastermind = generateDemoMastermind(input, dateIntelligence, options.scenario);
  } else {
    callbacks.onAgentStatusChange?.('mastermind', 'WORKING', 'Generating structured timeline & schedule via Gemini...');
    mastermind = await callAgentJSON<MastermindOutput>({
      systemInstruction: MASTERMIND_SYSTEM_PROMPT,
      userPrompt: buildMastermindPrompt(input, dateIntelligence),
    });
  }
  mastermind.agent = 'mastermind';
  mastermind.planningMode = dateIntelligence.planningMode;
  callbacks.onPartialUpdate?.({ mastermind });
  callbacks.onAgentStatusChange?.('mastermind', 'COMPLETED', `Created ${mastermind.preparationTasks.length} tasks & ${mastermind.eventSchedule.length} schedule blocks.`);

  emitHandoff(
    'mastermind',
    'workhorse',
    'Strategic timeline & schedule ready for execution planning.',
    'Generate itemized INR budget, resource list, and 3-phase checklist.'
  );
  emitActivity(
    'mastermind',
    'Handoff → Workhorse',
    `Delivered ${mastermind.preparationTasks.length} preparation tasks and ${mastermind.eventSchedule.length} event-day sessions.`,
    'handoff'
  );

  // STEP 3: Workhorse Execution
  callbacks.onStageChange?.('EXECUTING');
  callbacks.onAgentStatusChange?.('workhorse', 'WORKING', `Allocating ${formatINR(input.budget)} across categories & building checklist...`);
  emitActivity(
    'workhorse',
    isDemoMode ? '[DEMO MODE] Workhorse Executing' : 'Workhorse Executing',
    `Estimating guest-scaled expenses for ${input.guestCount} attendees within ${formatINR(input.budget)}.`
  );

  let workhorse: WorkhorseOutput;
  if (isDemoMode) {
    await pause(750);
    workhorse = generateDemoWorkhorse(input, dateIntelligence, mastermind, {
      forceOverrunFirstRound: true,
      scenario: options.scenario,
    });
  } else {
    workhorse = await callAgentJSON<WorkhorseOutput>({
      systemInstruction: WORKHORSE_SYSTEM_PROMPT,
      userPrompt: buildWorkhorsePrompt(input, dateIntelligence, mastermind),
    });
  }
  workhorse.agent = 'workhorse';
  callbacks.onPartialUpdate?.({ workhorse });
  callbacks.onAgentStatusChange?.('workhorse', 'COMPLETED', `Allocated ${formatINR(workhorse.totalAllocated)} across ${workhorse.budgetCategories.length} categories.`);

  emitHandoff(
    'workhorse',
    'devils_advocate',
    'Budget, resources, and checklist ready for independent audit.',
    'Audit arithmetic, ceiling compliance, schedule conflicts, and task feasibility.'
  );
  emitActivity(
    'workhorse',
    "Handoff → Devil's Advocate",
    `Submitted ${formatINR(workhorse.totalAllocated)} allocation & ${workhorse.checklist.length} checklist items for audit.`,
    'handoff'
  );

  // STEP 4: Audit + Deterministic Validation + Correction Loop (max 2 rounds)
  let validation = runDeterministicValidation({
    userBudget: input.budget,
    dateIntelligence,
    mastermind,
    workhorse,
  });

  let devilsAdvocate: DevilsAdvocateOutput = {
    agent: 'devils_advocate',
    auditStatus: 'needs_revision',
    issues: [],
    acceptedItems: [],
    unresolvedIssues: [],
    finalRecommendation: '',
  };

  let roundsExecuted = 0;

  for (let round = 1; round <= MAX_CORRECTION_ROUNDS + 1; round++) {
    const isReAudit = round > 1;
    callbacks.onStageChange?.(isReAudit ? 'RE-AUDITING' : 'AUDITING');
    callbacks.onAgentStatusChange?.(
      'devils_advocate',
      'REVIEWING',
      isReAudit ? `Re-auditing revised outputs (Round ${round - 1} fix)...` : 'Auditing schedule, budget ceiling, dependencies & feasibility...'
    );

    if (isDemoMode) {
      await pause(650);
      devilsAdvocate = generateDemoAudit(workhorse, input.budget, isReAudit);
    } else {
      devilsAdvocate = await callAgentJSON<DevilsAdvocateOutput>({
        systemInstruction: DEVILS_ADVOCATE_SYSTEM_PROMPT,
        userPrompt: buildAuditPrompt({
          input,
          dateIntel: dateIntelligence,
          mastermind,
          workhorse,
          validation,
          round,
        }),
      });
    }
    devilsAdvocate.agent = 'devils_advocate';

    const combinedIssues = mergeValidationIntoIssues(devilsAdvocate.issues ?? [], validation.issues);
    devilsAdvocate.issues = combinedIssues;

    const blockingIssues = combinedIssues.filter(
      (i) => i.severity === 'critical' || i.severity === 'high'
    );

    callbacks.onPartialUpdate?.({ devilsAdvocate });

    if (validation.valid && blockingIssues.length === 0) {
      devilsAdvocate.auditStatus = 'approved';
      devilsAdvocate.unresolvedIssues = [];
      callbacks.onAgentStatusChange?.('devils_advocate', 'APPROVED', 'All deterministic checks & audit rules passed.');
      emitActivity(
        'devils_advocate',
        isReAudit ? 'Re-Audit Approved' : 'Audit Approved',
        `Plan passed all deterministic & independent audit checks (${formatINR(validation.totalAllocated)} / ${formatINR(input.budget)}).`,
        'success'
      );
      break;
    }

    // If we hit the max correction rounds, stop and mark remaining issues unresolved
    if (round > MAX_CORRECTION_ROUNDS) {
      devilsAdvocate.auditStatus = 'needs_attention';
      devilsAdvocate.unresolvedIssues = blockingIssues.map((i) => ({ ...i, status: 'unresolved' }));
      callbacks.onAgentStatusChange?.('devils_advocate', 'REJECTED', `${blockingIssues.length} unresolved issue(s) remain after ${MAX_CORRECTION_ROUNDS} rounds.`);
      emitActivity(
        'devils_advocate',
        'Max Correction Rounds Reached',
        `${blockingIssues.length} issue(s) remain unresolved and are flagged for human review.`,
        'warning'
      );
      break;
    }

    // Rejection & Correction Round
    roundsExecuted = round;
    devilsAdvocate.auditStatus = 'needs_revision';
    callbacks.onStageChange?.('REVISION REQUESTED');
    callbacks.onAgentStatusChange?.('devils_advocate', 'REJECTED', `Detected ${blockingIssues.length} blocking issue(s). Requesting revision.`);

    emitActivity(
      'devils_advocate',
      `Audit Rejected (Round ${round})`,
      blockingIssues.map((i) => i.description).join(' | '),
      'error'
    );

    const workhorseIssues = blockingIssues.filter((i) => i.responsibleAgent === 'workhorse');
    const mastermindIssues = blockingIssues.filter((i) => i.responsibleAgent === 'mastermind');

    callbacks.onStageChange?.('REVISING');

    if (mastermindIssues.length > 0) {
      const beforeSummary = `${mastermind.preparationTasks.length} tasks, ${mastermind.eventSchedule.length} schedule blocks`;
      emitHandoff(
        'devils_advocate',
        'mastermind',
        mastermindIssues[0].description,
        mastermindIssues.map((i) => i.expectedCorrection).join(' '),
        mastermindIssues[0].id
      );
      callbacks.onAgentStatusChange?.('mastermind', 'REVISING', 'Fixing schedule/timeline issues flagged by auditor...');

      if (isDemoMode) {
        await pause(600);
        mastermind = generateDemoMastermind(input, dateIntelligence, options.scenario);
      } else {
        mastermind = await callAgentJSON<MastermindOutput>({
          systemInstruction: MASTERMIND_SYSTEM_PROMPT,
          userPrompt: buildCorrectionPrompt({
            agent: 'mastermind',
            input,
            dateIntel: dateIntelligence,
            previousOutput: mastermind,
            issues: mastermindIssues,
            round,
          }),
        });
      }
      mastermind.agent = 'mastermind';
      mastermind.status = 'revised';
      callbacks.onPartialUpdate?.({ mastermind });
      callbacks.onAgentStatusChange?.('mastermind', 'COMPLETED', 'Submitted revised schedule & deadlines.');

      correctionHistory.push({
        round,
        timestamp: nowTime(),
        responsibleAgent: 'mastermind',
        reason: mastermindIssues.map((i) => i.description).join(' '),
        issuesDetected: mastermindIssues,
        correctionDirective: mastermindIssues.map((i) => i.expectedCorrection).join(' '),
        beforeSummary,
        afterSummary: `${mastermind.preparationTasks.length} tasks, ${mastermind.eventSchedule.length} schedule blocks (revised)`,
        resolved: true,
      });
    }

    if (workhorseIssues.length > 0) {
      const beforeBudget = validation.totalAllocated;
      const beforeSummary = `Total allocated ${formatINR(beforeBudget)} (Ceiling: ${formatINR(input.budget)})`;
      emitHandoff(
        'devils_advocate',
        'workhorse',
        workhorseIssues[0].description,
        workhorseIssues.map((i) => i.expectedCorrection).join(' '),
        workhorseIssues[0].id
      );
      callbacks.onAgentStatusChange?.('workhorse', 'REVISING', 'Re-allocating budget & checklist per auditor directive...');

      if (isDemoMode) {
        await pause(700);
        workhorse = generateDemoWorkhorse(input, dateIntelligence, mastermind, {
          forceOverrunFirstRound: false,
          isRevision: true,
          scenario: options.scenario,
        });
      } else {
        workhorse = await callAgentJSON<WorkhorseOutput>({
          systemInstruction: WORKHORSE_SYSTEM_PROMPT,
          userPrompt: buildCorrectionPrompt({
            agent: 'workhorse',
            input,
            dateIntel: dateIntelligence,
            previousOutput: workhorse,
            issues: workhorseIssues,
            round,
          }),
        });
      }
      workhorse.agent = 'workhorse';
      workhorse.status = 'revised';
      callbacks.onPartialUpdate?.({ workhorse });

      // Re-run deterministic validator on revised output
      validation = runDeterministicValidation({
        userBudget: input.budget,
        dateIntelligence,
        mastermind,
        workhorse,
      });

      callbacks.onAgentStatusChange?.('workhorse', 'COMPLETED', `Revised allocation to ${formatINR(validation.totalAllocated)}.`);
      emitActivity(
        'workhorse',
        `Workhorse Revised Plan (Round ${round})`,
        `Adjusted total allocation from ${formatINR(beforeBudget)} to ${formatINR(validation.totalAllocated)}.`,
        'handoff'
      );

      correctionHistory.push({
        round,
        timestamp: nowTime(),
        responsibleAgent: 'workhorse',
        reason: workhorseIssues.map((i) => i.description).join(' '),
        issuesDetected: workhorseIssues,
        correctionDirective: workhorseIssues.map((i) => i.expectedCorrection).join(' '),
        beforeSummary,
        afterSummary: `Revised allocation ${formatINR(validation.totalAllocated)} (Remaining: ${formatINR(validation.remainingBudget)})`,
        beforeBudgetTotal: beforeBudget,
        afterBudgetTotal: validation.totalAllocated,
        resolved: validation.budgetValid,
      });
    } else {
      validation = runDeterministicValidation({
        userBudget: input.budget,
        dateIntelligence,
        mastermind,
        workhorse,
      });
    }
  }

  // Final status strictly governed by deterministic validation + unresolved blocking issues
  const finalStatus: OrchestrationResult['finalStatus'] =
    validation.valid && devilsAdvocate.unresolvedIssues.length === 0
      ? 'VALIDATED'
      : 'NEEDS ATTENTION';

  callbacks.onStageChange?.(finalStatus);
  await pause(250);
  callbacks.onStageChange?.('COMPLETED');

  // Sync final arithmetic values from deterministic validator so UI never shows stale AI math
  workhorse.totalAllocated = validation.totalAllocated;
  workhorse.remainingBudget = validation.remainingBudget;
  workhorse.costPerGuest = Math.round(validation.totalAllocated / Math.max(1, input.guestCount));

  return {
    id: uid('plan'),
    createdAt: new Date().toISOString(),
    isDemoMode,
    input,
    dateIntelligence,
    mastermind,
    workhorse,
    devilsAdvocate,
    validation,
    finalStatus,
    correctionHistory,
    handoffs,
    activityLog,
    roundsExecuted,
  };
}

export async function runCrisisSimulation(
  originalPlan: OrchestrationResult,
  scenarioType: CrisisScenarioType,
  callbacks: OrchestrationCallbacks = {}
): Promise<CrisisComparison> {
  const { input, isDemoMode } = originalPlan;

  let simulatedInput: EventInput = { ...input };
  let scenarioTitle = '';
  let scenarioDescription = '';

  if (scenarioType === 'budget_cut_20') {
    simulatedInput.budget = Math.round(input.budget * 0.8);
    scenarioTitle = '20% Budget Reduction';
    scenarioDescription = `Hypothetical scenario: Total budget reduced from ${formatINR(input.budget)} to ${formatINR(simulatedInput.budget)}.`;
  } else if (scenarioType === 'rain_disruption') {
    scenarioTitle = 'Unexpected Rain Disruption';
    scenarioDescription = 'Hypothetical scenario: Heavy rain forecasted on event day; all outdoor sessions must relocate indoors.';
  } else {
    simulatedInput.guestCount = Math.ceil(input.guestCount * 1.2);
    scenarioTitle = '20% Guest Count Surge';
    scenarioDescription = `Hypothetical scenario: Guest count increased from ${input.guestCount} to ${simulatedInput.guestCount} on the same ${formatINR(input.budget)} budget.`;
  }

  let simulatedPlan: OrchestrationResult;

  if (isDemoMode) {
    simulatedPlan = await runOrchestration(
      simulatedInput,
      { useDemoMode: true, scenario: scenarioType },
      callbacks
    );
  } else {
    // Use live Gemini crisis prompt for Mastermind/Workhorse then run full audit
    const dateIntel = originalPlan.dateIntelligence;
    const crisisPrompt = buildCrisisPrompt({
      scenario: scenarioType,
      originalInput: input,
      simulatedInput,
      dateIntel,
      originalMastermind: originalPlan.mastermind,
      originalWorkhorse: originalPlan.workhorse,
    });

    callbacks.onStageChange?.('REVISING');
    callbacks.onAgentStatusChange?.('mastermind', 'REVISING', `Adapting schedule for ${scenarioTitle}...`);
    const revisedMastermind = await callAgentJSON<MastermindOutput>({
      systemInstruction: MASTERMIND_SYSTEM_PROMPT,
      userPrompt: crisisPrompt,
    });
    revisedMastermind.agent = 'mastermind';
    revisedMastermind.status = 'revised';

    callbacks.onAgentStatusChange?.('workhorse', 'REVISING', `Recalculating budget & resources for ${scenarioTitle}...`);
    const revisedWorkhorse = await callAgentJSON<WorkhorseOutput>({
      systemInstruction: WORKHORSE_SYSTEM_PROMPT,
      userPrompt: `${crisisPrompt}\n\nUpdated Mastermind Schedule:\n${JSON.stringify(revisedMastermind)}`,
    });
    revisedWorkhorse.agent = 'workhorse';
    revisedWorkhorse.status = 'revised';

    const validation = runDeterministicValidation({
      userBudget: simulatedInput.budget,
      dateIntelligence: dateIntel,
      mastermind: revisedMastermind,
      workhorse: revisedWorkhorse,
    });

    callbacks.onAgentStatusChange?.('devils_advocate', 'REVIEWING', `Auditing ${scenarioTitle} contingency plan...`);
    const audit = await callAgentJSON<DevilsAdvocateOutput>({
      systemInstruction: DEVILS_ADVOCATE_SYSTEM_PROMPT,
      userPrompt: buildAuditPrompt({
        input: simulatedInput,
        dateIntel,
        mastermind: revisedMastermind,
        workhorse: revisedWorkhorse,
        validation,
        round: 1,
      }),
    });

    revisedWorkhorse.totalAllocated = validation.totalAllocated;
    revisedWorkhorse.remainingBudget = validation.remainingBudget;
    revisedWorkhorse.costPerGuest = Math.round(validation.totalAllocated / Math.max(1, simulatedInput.guestCount));

    const finalStatus = validation.valid ? 'VALIDATED' : 'NEEDS ATTENTION';
    callbacks.onStageChange?.(finalStatus);

    simulatedPlan = {
      id: uid('crisis_plan'),
      createdAt: new Date().toISOString(),
      isDemoMode: false,
      input: simulatedInput,
      dateIntelligence: dateIntel,
      mastermind: revisedMastermind,
      workhorse: revisedWorkhorse,
      devilsAdvocate: audit,
      validation,
      finalStatus,
      correctionHistory: [],
      handoffs: [],
      activityLog: [
        {
          id: uid('act'),
          timestamp: nowTime(),
          actor: 'system',
          title: `Hypothetical Crisis Simulated: ${scenarioTitle}`,
          detail: scenarioDescription,
          type: 'warning',
        },
      ],
      roundsExecuted: 1,
    };
  }

  // Compute human-readable diff summary
  const removedOrReducedExpenses: string[] = [];
  for (const simCat of simulatedPlan.workhorse.budgetCategories) {
    const origCat = originalPlan.workhorse.budgetCategories.find(
      (c) => c.category.toLowerCase() === simCat.category.toLowerCase()
    );
    if (origCat && simCat.estimatedAmount < origCat.estimatedAmount) {
      removedOrReducedExpenses.push(
        `${simCat.category}: ${formatINR(origCat.estimatedAmount)} → ${formatINR(simCat.estimatedAmount)} (-${formatINR(origCat.estimatedAmount - simCat.estimatedAmount)})`
      );
    }
  }
  if (removedOrReducedExpenses.length === 0 && simulatedPlan.workhorse.revisedItems.length > 0) {
    removedOrReducedExpenses.push(...simulatedPlan.workhorse.revisedItems);
  }

  const preservedCriticalRequirements = simulatedPlan.workhorse.budgetCategories
    .filter((c) => c.isEssential)
    .map((c) => `${c.category} (${formatINR(c.estimatedAmount)})`);

  const scheduleChanges = simulatedPlan.mastermind.eventSchedule
    .filter((s, idx) => {
      const orig = originalPlan.mastermind.eventSchedule[idx];
      return !orig || orig.locationOrTrack !== s.locationOrTrack || orig.startTime !== s.startTime;
    })
    .map((s) => `${s.title} (${s.startTime}–${s.endTime}) → ${s.locationOrTrack}`);

  return {
    scenarioType,
    scenarioTitle,
    scenarioDescription,
    isHypothetical: true,
    originalBudget: input.budget,
    simulatedBudget: simulatedInput.budget,
    originalGuests: input.guestCount,
    simulatedGuests: simulatedInput.guestCount,
    originalPlan,
    simulatedPlan,
    removedOrReducedExpenses,
    preservedCriticalRequirements,
    scheduleChanges,
  };
}

export async function applyVendorToBudgetAndReAudit(params: {
  plan: OrchestrationResult;
  vendorName: string;
  matchedBudgetCategory: string;
  vendorQuoteINR: number;
}): Promise<OrchestrationResult> {
  const { plan, vendorName, matchedBudgetCategory, vendorQuoteINR } = params;
  const previousTotal = plan.workhorse.totalAllocated;

  const updatedCategories = plan.workhorse.budgetCategories.map((cat) =>
    cat.category.toLowerCase() === matchedBudgetCategory.toLowerCase()
      ? {
          ...cat,
          estimatedAmount: Math.round(vendorQuoteINR),
          description: `${cat.description} [Selected Partner: ${vendorName}]`,
        }
      : cat
  );

  const updatedWorkhorse: WorkhorseOutput = {
    ...plan.workhorse,
    status: 'revised',
    budgetCategories: updatedCategories,
    revisedItems: [
      ...(plan.workhorse.revisedItems ?? []),
      `Updated "${matchedBudgetCategory}" to ${formatINR(vendorQuoteINR)} for selected local partner "${vendorName}".`,
    ],
  };

  const validation = runDeterministicValidation({
    userBudget: plan.input.budget,
    dateIntelligence: plan.dateIntelligence,
    mastermind: plan.mastermind,
    workhorse: updatedWorkhorse,
  });

  updatedWorkhorse.totalAllocated = validation.totalAllocated;
  updatedWorkhorse.remainingBudget = validation.remainingBudget;
  updatedWorkhorse.costPerGuest = Math.round(
    validation.totalAllocated / Math.max(1, plan.input.guestCount)
  );

  let audit: DevilsAdvocateOutput;
  if (plan.isDemoMode) {
    audit = generateDemoAudit(updatedWorkhorse, plan.input.budget, false);
  } else {
    try {
      audit = await callAgentJSON<DevilsAdvocateOutput>({
        systemInstruction: DEVILS_ADVOCATE_SYSTEM_PROMPT,
        userPrompt: buildAuditPrompt({
          input: plan.input,
          dateIntel: plan.dateIntelligence,
          mastermind: plan.mastermind,
          workhorse: updatedWorkhorse,
          validation,
          round: plan.roundsExecuted + 1,
        }),
      });
    } catch {
      audit = generateDemoAudit(updatedWorkhorse, plan.input.budget, false);
    }
  }

  audit.issues = mergeValidationIntoIssues(audit.issues ?? [], validation.issues);
  const blocking = audit.issues.filter(
    (i) => i.severity === 'critical' || i.severity === 'high'
  );
  audit.unresolvedIssues = blocking;
  audit.auditStatus = validation.valid && blocking.length === 0 ? 'approved' : 'needs_attention';

  const finalStatus: OrchestrationResult['finalStatus'] =
    validation.valid && blocking.length === 0 ? 'VALIDATED' : 'NEEDS ATTENTION';

  const newCorrection: CorrectionRecord = {
    round: plan.roundsExecuted + 1,
    timestamp: nowTime(),
    responsibleAgent: 'workhorse',
    reason: `Local partner "${vendorName}" applied to "${matchedBudgetCategory}" (${formatINR(vendorQuoteINR)}).`,
    issuesDetected: blocking,
    correctionDirective:
      validation.overrunAmount > 0
        ? `Selecting "${vendorName}" caused a ${formatINR(validation.overrunAmount)} budget overrun. Reduce non-essential categories or choose a lower-cost partner.`
        : 'Revised allocation stays within the budget ceiling.',
    beforeSummary: `Previous total: ${formatINR(previousTotal)}`,
    afterSummary: `Updated total: ${formatINR(validation.totalAllocated)}`,
    beforeBudgetTotal: previousTotal,
    afterBudgetTotal: validation.totalAllocated,
    resolved: validation.valid,
  };

  return {
    ...plan,
    workhorse: updatedWorkhorse,
    devilsAdvocate: audit,
    validation,
    finalStatus,
    roundsExecuted: plan.roundsExecuted + 1,
    correctionHistory: [...plan.correctionHistory, newCorrection],
    activityLog: [
      {
        id: uid('act'),
        timestamp: nowTime(),
        actor: 'devils_advocate',
        title: `Re-Audited Budget After Selecting ${vendorName}`,
        detail:
          validation.overrunAmount > 0
            ? `Budget overrun detected: ${formatINR(validation.overrunAmount)} over ${formatINR(plan.input.budget)} ceiling.`
            : `Updated budget (${formatINR(validation.totalAllocated)}) passed validation.`,
        type: validation.overrunAmount > 0 ? 'warning' : 'success',
      },
      ...plan.activityLog,
    ],
  };
}
