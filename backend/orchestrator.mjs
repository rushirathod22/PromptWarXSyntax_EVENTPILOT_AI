import { callGeminiJSON } from './agents/geminiClient.mjs';
import {
  MASTERMIND_SYSTEM_PROMPT,
  WORKHORSE_SYSTEM_PROMPT,
  DEVILS_ADVOCATE_SYSTEM_PROMPT,
} from './agents/agentPrompts.mjs';
import { analyzeEventDateServer, validatePlanServer } from './validation.mjs';

const MAX_CORRECTION_ROUNDS = 2;

function nowTime() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function uid(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export async function executeBackendOrchestration({
  input,
  apiKey,
  model,
  emit,
}) {
  const handoffs = [];
  const activityLog = [];
  const correctionHistory = [];

  const logActivity = (actor, title, detail, type = 'info') => {
    const entry = { id: uid('act'), timestamp: nowTime(), actor, title, detail, type };
    activityLog.push(entry);
    emit('activity', entry);
  };

  const logHandoff = (from, to, reason, requestedAction, issueId) => {
    const ho = { id: uid('ho'), from, to, timestamp: nowTime(), reason, requestedAction, issueId };
    handoffs.push(ho);
    emit('handoff', ho);
  };

  // STEP 1: Date Intelligence
  emit('stage', { stage: 'GENERATING' });
  const dateIntelligence = analyzeEventDateServer(input.eventDate);
  logActivity(
    'system',
    'Backend Date-Aware Engine Initialized',
    `Mode: ${dateIntelligence.modeLabel} (${dateIntelligence.daysUntilEvent} days until ${input.eventDate}).`,
    dateIntelligence.warnings.length > 0 ? 'warning' : 'info'
  );

  if (!dateIntelligence.isValid) {
    throw new Error(dateIntelligence.warnings[0] || 'Invalid event date.');
  }

  // STEP 2: Mastermind
  emit('stage', { stage: 'PLANNING' });
  emit('agent_status', {
    agent: 'mastermind',
    status: 'WORKING',
    task: 'Backend Mastermind agent strategizing timeline, dependencies & event-day schedule...',
  });
  logActivity('mastermind', 'Mastermind Strategizing (Server-Side)', `Decomposing ${input.eventType} for ${input.guestCount} guests.`);

  const mmRes = await callGeminiJSON({
    apiKey,
    model,
    systemInstruction: MASTERMIND_SYSTEM_PROMPT,
    userPrompt: JSON.stringify({
      instruction: 'Generate strategic task breakdown, preparation timeline, and event-day schedule.',
      eventInput: input,
      dateIntelligence,
      constraints: [
        `All deadlines MUST be between ${dateIntelligence.currentDate} and ${input.eventDate}.`,
        'Ensure non-overlapping eventSchedule times for the same locationOrTrack or ownerRole.',
      ],
    }),
  });

  let mastermind = mmRes.data;
  mastermind.agent = 'mastermind';
  mastermind.planningMode = dateIntelligence.planningMode;
  emit('partial', { mastermind });
  emit('agent_status', {
    agent: 'mastermind',
    status: 'COMPLETED',
    task: `Created ${mastermind.preparationTasks?.length ?? 0} tasks & ${mastermind.eventSchedule?.length ?? 0} schedule blocks.`,
  });

  logHandoff('mastermind', 'workhorse', 'Strategic timeline ready.', 'Generate itemized INR budget & 3-phase checklist.');
  logActivity('mastermind', 'Handoff → Workhorse', 'Delivered strategic schedule to Workhorse.', 'handoff');

  // STEP 3: Workhorse
  emit('stage', { stage: 'EXECUTING' });
  emit('agent_status', {
    agent: 'workhorse',
    status: 'WORKING',
    task: `Backend Workhorse agent allocating ${formatINR(input.budget)} & generating checklist...`,
  });
  logActivity('workhorse', 'Workhorse Executing (Server-Side)', `Estimating expenses for ${input.guestCount} guests.`);

  const whRes = await callGeminiJSON({
    apiKey,
    model,
    systemInstruction: WORKHORSE_SYSTEM_PROMPT,
    userPrompt: JSON.stringify({
      instruction: 'Execute Mastermind strategy into itemized INR budget, resources, and 3-phase checklist.',
      eventInput: input,
      dateIntelligence,
      mastermindPlan: mastermind,
      constraints: [`totalAllocated MUST be <= ${input.budget} INR.`, 'Include safety/emergency checklist item.'],
    }),
  });

  let workhorse = whRes.data;
  workhorse.agent = 'workhorse';
  emit('partial', { workhorse });
  emit('agent_status', {
    agent: 'workhorse',
    status: 'COMPLETED',
    task: `Allocated ${formatINR(workhorse.totalAllocated ?? 0)} across ${workhorse.budgetCategories?.length ?? 0} categories.`,
  });

  logHandoff('workhorse', 'devils_advocate', 'Budget & checklist ready for audit.', 'Verify arithmetic, ceiling & feasibility.');
  logActivity('workhorse', "Handoff → Devil's Advocate", 'Submitted execution plan for independent audit.', 'handoff');

  // STEP 4: Audit + Deterministic Validation + Correction Loop
  let validation = validatePlanServer({
    userBudget: input.budget,
    dateIntelligence,
    mastermind,
    workhorse,
  });

  let devilsAdvocate = {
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
    emit('stage', { stage: isReAudit ? 'RE-AUDITING' : 'AUDITING' });
    emit('agent_status', {
      agent: 'devils_advocate',
      status: 'REVIEWING',
      task: isReAudit ? `Re-auditing revised outputs (Round ${round - 1})...` : "Devil's Advocate auditing budget, schedule & dependencies...",
    });

    const daRes = await callGeminiJSON({
      apiKey,
      model,
      systemInstruction: DEVILS_ADVOCATE_SYSTEM_PROMPT,
      userPrompt: JSON.stringify({
        instruction: `Perform independent audit round ${round}.`,
        eventInput: input,
        dateIntelligence,
        mastermindOutput: mastermind,
        workhorseOutput: workhorse,
        deterministicValidationFindings: validation,
      }),
    });

    devilsAdvocate = daRes.data;
    devilsAdvocate.agent = 'devils_advocate';

    const combinedIssues = [...(devilsAdvocate.issues ?? [])];
    for (const vi of validation.issues) {
      if (!combinedIssues.some((m) => m.responsibleAgent === vi.responsibleAgent && m.severity === vi.severity)) {
        combinedIssues.push({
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
    devilsAdvocate.issues = combinedIssues;

    const blockingIssues = combinedIssues.filter((i) => i.severity === 'critical' || i.severity === 'high');
    emit('partial', { devilsAdvocate });

    if (validation.valid && blockingIssues.length === 0) {
      devilsAdvocate.auditStatus = 'approved';
      devilsAdvocate.unresolvedIssues = [];
      emit('agent_status', { agent: 'devils_advocate', status: 'APPROVED', task: 'All deterministic checks & audit rules passed.' });
      logActivity('devils_advocate', isReAudit ? 'Re-Audit Approved' : 'Audit Approved', `Verified within ${formatINR(input.budget)} ceiling.`, 'success');
      break;
    }

    if (round > MAX_CORRECTION_ROUNDS) {
      devilsAdvocate.auditStatus = 'needs_attention';
      devilsAdvocate.unresolvedIssues = blockingIssues.map((i) => ({ ...i, status: 'unresolved' }));
      emit('agent_status', { agent: 'devils_advocate', status: 'REJECTED', task: `${blockingIssues.length} unresolved issue(s) remain.` });
      logActivity('devils_advocate', 'Max Correction Rounds Reached', `${blockingIssues.length} issue(s) flagged for human review.`, 'warning');
      break;
    }

    roundsExecuted = round;
    emit('stage', { stage: 'REVISION REQUESTED' });
    emit('agent_status', { agent: 'devils_advocate', status: 'REJECTED', task: `Flagged ${blockingIssues.length} blocking issue(s).` });
    logActivity('devils_advocate', `Audit Rejected (Round ${round})`, blockingIssues.map((i) => i.description).join(' | '), 'error');

    const workhorseIssues = blockingIssues.filter((i) => i.responsibleAgent === 'workhorse');
    const mastermindIssues = blockingIssues.filter((i) => i.responsibleAgent === 'mastermind');
    emit('stage', { stage: 'REVISING' });

    if (mastermindIssues.length > 0) {
      logHandoff('devils_advocate', 'mastermind', mastermindIssues[0].description, mastermindIssues.map((i) => i.expectedCorrection).join(' '), mastermindIssues[0].id);
      emit('agent_status', { agent: 'mastermind', status: 'REVISING', task: 'Revising schedule/timeline per auditor directive...' });
      const revMM = await callGeminiJSON({
        apiKey,
        model,
        systemInstruction: MASTERMIND_SYSTEM_PROMPT,
        userPrompt: JSON.stringify({
          instruction: `CORRECTION ROUND ${round}: Fix all listed issues and return complete JSON with status "revised".`,
          eventInput: input,
          dateIntelligence,
          issuesToFix: mastermindIssues,
          yourPreviousOutput: mastermind,
        }),
      });
      mastermind = revMM.data;
      mastermind.agent = 'mastermind';
      mastermind.status = 'revised';
      emit('partial', { mastermind });
      emit('agent_status', { agent: 'mastermind', status: 'COMPLETED', task: 'Revised schedule submitted.' });
      correctionHistory.push({
        round,
        timestamp: nowTime(),
        responsibleAgent: 'mastermind',
        reason: mastermindIssues.map((i) => i.description).join(' '),
        issuesDetected: mastermindIssues,
        correctionDirective: mastermindIssues.map((i) => i.expectedCorrection).join(' '),
        beforeSummary: 'Initial schedule draft',
        afterSummary: 'Revised schedule & deadlines',
        resolved: true,
      });
    }

    if (workhorseIssues.length > 0) {
      const beforeBudget = validation.totalAllocated;
      logHandoff('devils_advocate', 'workhorse', workhorseIssues[0].description, workhorseIssues.map((i) => i.expectedCorrection).join(' '), workhorseIssues[0].id);
      emit('agent_status', { agent: 'workhorse', status: 'REVISING', task: 'Re-allocating budget per auditor directive...' });
      const revWH = await callGeminiJSON({
        apiKey,
        model,
        systemInstruction: WORKHORSE_SYSTEM_PROMPT,
        userPrompt: JSON.stringify({
          instruction: `CORRECTION ROUND ${round}: Fix all listed issues and return complete JSON with status "revised".`,
          eventInput: input,
          dateIntelligence,
          issuesToFix: workhorseIssues,
          yourPreviousOutput: workhorse,
        }),
      });
      workhorse = revWH.data;
      workhorse.agent = 'workhorse';
      workhorse.status = 'revised';
      emit('partial', { workhorse });

      validation = validatePlanServer({ userBudget: input.budget, dateIntelligence, mastermind, workhorse });
      emit('agent_status', { agent: 'workhorse', status: 'COMPLETED', task: `Revised allocation to ${formatINR(validation.totalAllocated)}.` });
      logActivity('workhorse', `Workhorse Revised (Round ${round})`, `Adjusted ${formatINR(beforeBudget)} → ${formatINR(validation.totalAllocated)}.`, 'handoff');

      correctionHistory.push({
        round,
        timestamp: nowTime(),
        responsibleAgent: 'workhorse',
        reason: workhorseIssues.map((i) => i.description).join(' '),
        issuesDetected: workhorseIssues,
        correctionDirective: workhorseIssues.map((i) => i.expectedCorrection).join(' '),
        beforeSummary: `Total allocated ${formatINR(beforeBudget)}`,
        afterSummary: `Revised allocation ${formatINR(validation.totalAllocated)}`,
        beforeBudgetTotal: beforeBudget,
        afterBudgetTotal: validation.totalAllocated,
        resolved: validation.budgetValid,
      });
    } else {
      validation = validatePlanServer({ userBudget: input.budget, dateIntelligence, mastermind, workhorse });
    }
  }

  workhorse.totalAllocated = validation.totalAllocated;
  workhorse.remainingBudget = validation.remainingBudget;
  workhorse.costPerGuest = Math.round(validation.totalAllocated / Math.max(1, input.guestCount));

  const finalStatus = validation.valid && (devilsAdvocate.unresolvedIssues?.length ?? 0) === 0 ? 'VALIDATED' : 'NEEDS ATTENTION';
  emit('stage', { stage: finalStatus });
  emit('stage', { stage: 'COMPLETED' });

  return {
    id: uid('plan'),
    createdAt: new Date().toISOString(),
    isDemoMode: false,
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
