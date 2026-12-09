import type {
  EventInput,
  DateIntelligence,
  MastermindOutput,
  WorkhorseOutput,
  DevilsAdvocateOutput,
  CrisisScenarioType,
} from '../types';
import { addDaysISO, formatINR } from '../utils/formatters';

function clampDeadline(targetISO: string, minISO: string, maxISO: string): string {
  if (targetISO < minISO) return minISO;
  if (targetISO > maxISO) return maxISO;
  return targetISO;
}

export function generateDemoMastermind(
  input: EventInput,
  dateIntel: DateIntelligence,
  scenario?: CrisisScenarioType
): MastermindOutput {
  const { currentDate, eventDate, daysUntilEvent, planningMode } = dateIntel;
  const d1 = clampDeadline(addDaysISO(currentDate, Math.max(0, Math.floor(daysUntilEvent * 0.2))), currentDate, eventDate);
  const d2 = clampDeadline(addDaysISO(currentDate, Math.max(0, Math.floor(daysUntilEvent * 0.45))), currentDate, eventDate);
  const d3 = clampDeadline(addDaysISO(currentDate, Math.max(0, Math.floor(daysUntilEvent * 0.7))), currentDate, eventDate);
  const d4 = clampDeadline(addDaysISO(eventDate, -1), currentDate, eventDate);

  const isRainScenario = scenario === 'rain_disruption';

  return {
    agent: 'mastermind',
    status: scenario ? 'revised' : 'completed',
    planningMode,
    preparationTasks: [
      {
        id: 'task_01',
        title: `Finalize ${input.eventType} venue & capacity (${input.guestCount} guests)`,
        description: isRainScenario
          ? 'Confirm covered indoor hall capacity and weatherproof entry walkways for all guests.'
          : `Confirm hall/ground booking, seating layout for ${input.guestCount} attendees, and power backup.`,
        priority: 'critical',
        deadline: d1,
        dependencies: [],
        status: 'pending',
        canRunInParallel: false,
      },
      {
        id: 'task_02',
        title: 'Lock catering & hydration plan',
        description: `Finalize menu, dietary counts, and water stations scaled for ${input.guestCount} guests.`,
        priority: 'high',
        deadline: d2,
        dependencies: ['task_01'],
        status: 'pending',
        canRunInParallel: true,
      },
      {
        id: 'task_03',
        title: 'AV, stage & lighting technical check',
        description: 'Confirm microphones, projector/LED, PA system, and backup cables.',
        priority: 'high',
        deadline: d3,
        dependencies: ['task_01'],
        status: 'pending',
        canRunInParallel: true,
      },
      {
        id: 'task_04',
        title: 'Safety, first-aid & volunteer briefing',
        description: 'Assign emergency exits, first-aid kit station, and volunteer shift roster.',
        priority: 'critical',
        deadline: d4,
        dependencies: ['task_01', 'task_02', 'task_03'],
        status: 'pending',
        canRunInParallel: false,
      },
    ],
    eventSchedule: [
      {
        id: 'sched_01',
        title: 'Venue Setup, AV Soundcheck & Safety Walk',
        description: 'Final stage check, registration desk setup, and emergency exit verification.',
        startTime: '08:00',
        endTime: '09:15',
        locationOrTrack: 'Main Auditorium',
        isOutdoor: false,
        ownerRole: 'Operations Lead',
        priority: 'critical',
        dependencies: ['task_03', 'task_04'],
      },
      {
        id: 'sched_02',
        title: 'Guest Check-in & Welcome Refreshments',
        description: `Badge/entry check and welcome hydration for ${input.guestCount} guests.`,
        startTime: '09:15',
        endTime: '10:00',
        locationOrTrack: isRainScenario ? 'Covered Atrium Lobby' : 'Main Entrance Lawn',
        isOutdoor: !isRainScenario,
        ownerRole: 'Registration Lead',
        priority: 'high',
        dependencies: ['task_02'],
      },
      {
        id: 'sched_03',
        title: `${input.eventType} Keynote & Core Session`,
        description: 'Opening address, primary program segment, and interactive Q&A.',
        startTime: '10:00',
        endTime: '12:30',
        locationOrTrack: 'Main Auditorium',
        isOutdoor: false,
        ownerRole: 'Program Lead',
        priority: 'critical',
        dependencies: ['task_01'],
      },
      {
        id: 'sched_04',
        title: 'Lunch & Networking Break',
        description: `Staggered buffet service for ${input.guestCount} guests.`,
        startTime: '12:30',
        endTime: '13:45',
        locationOrTrack: isRainScenario ? 'Indoor Dining Hall' : 'Courtyard Dining Pavilion',
        isOutdoor: !isRainScenario,
        ownerRole: 'Catering Coordinator',
        priority: 'high',
        dependencies: ['task_02'],
      },
      {
        id: 'sched_05',
        title: 'Afternoon Showcase & Closing',
        description: 'Main afternoon activities, acknowledgments, and safe dispersal.',
        startTime: '13:45',
        endTime: '16:30',
        locationOrTrack: 'Main Auditorium',
        isOutdoor: false,
        ownerRole: 'Program Lead',
        priority: 'high',
        dependencies: ['task_03'],
      },
    ],
    dependencies: [
      { taskId: 'task_02', dependsOn: 'task_01', reason: 'Catering setup depends on confirmed venue kitchen/serving space.' },
      { taskId: 'task_03', dependsOn: 'task_01', reason: 'AV rigging requires confirmed stage dimensions and power.' },
      { taskId: 'task_04', dependsOn: 'task_03', reason: 'Safety briefing includes final cable/stage hazard checks.' },
    ],
    milestones: [
      { id: 'ms_01', title: 'Venue & Core Vendors Locked', targetDate: d2, criteria: 'Written confirmation from venue and caterer.' },
      { id: 'ms_02', title: 'Full Dress Rehearsal & Safety Sign-off', targetDate: d4, criteria: 'All volunteers briefed and AV tested.' },
    ],
    assumptions: [
      'DEMO MODE: Sample strategic timeline; venue and vendor availability must be confirmed by organizer.',
      ...(planningMode !== 'normal'
        ? [`Compressed ${planningMode} mode active (${daysUntilEvent} days remaining): parallel vendor outreach required.`]
        : []),
      ...(isRainScenario ? ['HYPOTHETICAL RAIN SCENARIO: All outdoor check-in and dining moved to covered indoor halls.'] : []),
    ],
    unresolvedConstraints:
      daysUntilEvent <= 2
        ? ['Ultra-short lead time: custom printed banners or bespoke catering may not be feasible.']
        : [],
  };
}

export function generateDemoWorkhorse(
  input: EventInput,
  dateIntel: DateIntelligence,
  mastermind: MastermindOutput,
  options: { forceOverrunFirstRound?: boolean; isRevision?: boolean; scenario?: CrisisScenarioType } = {}
): WorkhorseOutput {
  const { forceOverrunFirstRound = false, isRevision = false, scenario } = options;
  const budget = Math.max(1000, Math.round(input.budget));

  // In Demo Mode round 1, intentionally create a realistic ~12% overrun so the Reality-Check Negotiation Engine demonstrates real detection + correction!
  const multiplier = forceOverrunFirstRound ? 1.12 : 0.96;
  const targetTotal = Math.round(budget * multiplier);

  const venueAmt = Math.round(targetTotal * 0.24);
  const cateringAmt = Math.round(targetTotal * 0.40);
  const avAmt = Math.round(targetTotal * 0.14);
  const decorAmt = forceOverrunFirstRound ? Math.round(targetTotal * 0.12) : Math.round(targetTotal * 0.08);
  const safetyAmt = Math.round(targetTotal * 0.05);
  const contingencyAmt = Math.max(0, targetTotal - (venueAmt + cateringAmt + avAmt + decorAmt + safetyAmt));

  const totalAllocated = venueAmt + cateringAmt + avAmt + decorAmt + safetyAmt + contingencyAmt;
  const remainingBudget = budget - totalAllocated;
  const costPerGuest = Math.round(totalAllocated / Math.max(1, input.guestCount));

  const d1 = mastermind.preparationTasks[0]?.deadline ?? dateIntel.currentDate;
  const d2 = mastermind.preparationTasks[1]?.deadline ?? dateIntel.currentDate;
  const d4 = mastermind.preparationTasks[3]?.deadline ?? dateIntel.eventDate;

  return {
    agent: 'workhorse',
    status: isRevision || scenario ? 'revised' : 'completed',
    budgetCategories: [
      {
        id: 'budget_01',
        category: 'Venue & Seating',
        estimatedAmount: venueAmt,
        description: `Hall rental, seating arrangement for ${input.guestCount} guests, and basic power.`,
        assumptions: ['Estimated institutional/community hall rate; requires written vendor quote.'],
        isEssential: true,
      },
      {
        id: 'budget_02',
        category: 'Food & Catering',
        estimatedAmount: cateringAmt,
        description: `Refreshments and lunch scaled for ${input.guestCount} attendees (~${formatINR(Math.round(cateringAmt / Math.max(1, input.guestCount)))}/guest).`,
        assumptions: ['Assumes standard buffet service; excludes premium live counters.'],
        isEssential: true,
      },
      {
        id: 'budget_03',
        category: 'Audio, Visual & Stage',
        estimatedAmount: avAmt,
        description: 'PA sound system, wireless mics, projector/screen, and stage lighting.',
        assumptions: ['Basic AV package estimate.'],
        isEssential: true,
      },
      {
        id: 'budget_04',
        category: 'Decorations & Signage',
        estimatedAmount: decorAmt,
        description: isRevision
          ? 'Trimmed to essential directional signage and minimal stage backdrop.'
          : 'Stage backdrop, entrance arch, directional standees, and table decor.',
        assumptions: ['Non-essential florals trimmed if budget ceiling is tight.'],
        isEssential: false,
      },
      {
        id: 'budget_05',
        category: 'Safety & Emergency',
        estimatedAmount: safetyAmt,
        description: 'First-aid kit, fire extinguisher check, security volunteers, and signage.',
        assumptions: ['Mandatory operational safety reserve.'],
        isEssential: true,
      },
      {
        id: 'budget_06',
        category: 'Contingency Reserve',
        estimatedAmount: contingencyAmt,
        description: 'Buffer for last-minute price variances or urgent transport.',
        assumptions: ['Held unspent unless approved by event lead.'],
        isEssential: true,
      },
    ],
    totalAllocated,
    remainingBudget,
    costPerGuest,
    resources: [
      {
        id: 'res_01',
        name: 'Seating Chairs & Registration Desks',
        quantity: `${input.guestCount + 15} chairs, 3 desks`,
        category: 'Venue',
        requiresHumanConfirmation: true,
        notes: 'Confirm availability with venue manager.',
      },
      {
        id: 'res_02',
        name: 'Wireless Microphones & PA System',
        quantity: '3 mics + 2-speaker PA',
        category: 'AV',
        requiresHumanConfirmation: true,
        notes: 'Keep spare AA batteries on-site.',
      },
      {
        id: 'res_03',
        name: 'First-Aid & Emergency Kit',
        quantity: '2 stocked kits',
        category: 'Safety',
        requiresHumanConfirmation: false,
        notes: 'Station at registration and main hall.',
      },
    ],
    checklist: [
      {
        id: 'chk_01',
        phase: 'before_event',
        title: 'Confirm venue booking & indoor backup',
        description: 'Obtain written confirmation of hall access, seating count, and power backup.',
        responsibleRole: 'Operations Lead',
        priority: 'critical',
        deadline: d1,
        dependencies: [],
        requiresHumanConfirmation: true,
        completed: false,
      },
      {
        id: 'chk_02',
        phase: 'before_event',
        title: 'Lock catering headcount & dietary menu',
        description: `Confirm final plate count for ${input.guestCount} guests and drinking water stations.`,
        responsibleRole: 'Catering Coordinator',
        priority: 'high',
        deadline: d2,
        dependencies: ['chk_01'],
        requiresHumanConfirmation: true,
        completed: false,
      },
      {
        id: 'chk_03',
        phase: 'before_event',
        title: 'Verify safety, emergency exits & first-aid',
        description: 'Inspect fire extinguishers, first-aid kits, and volunteer emergency contacts.',
        responsibleRole: 'Safety Officer',
        priority: 'critical',
        deadline: d4,
        dependencies: ['chk_01'],
        requiresHumanConfirmation: true,
        completed: false,
      },
      {
        id: 'chk_04',
        phase: 'event_day',
        title: 'Run AV soundcheck & registration dry run',
        description: 'Test mics, projection, and QR/sheet check-in 60 minutes before doors open.',
        responsibleRole: 'AV & Registration Leads',
        priority: 'high',
        deadline: dateIntel.eventDate,
        dependencies: ['chk_01'],
        requiresHumanConfirmation: false,
        completed: false,
      },
      {
        id: 'chk_05',
        phase: 'after_event',
        title: 'Settle vendor bills & collect feedback',
        description: 'Reconcile final invoices against allocated budget and send thank-you notes.',
        responsibleRole: 'Finance Lead',
        priority: 'medium',
        deadline: dateIntel.eventDate,
        dependencies: ['chk_04'],
        requiresHumanConfirmation: true,
        completed: false,
      },
    ],
    assumptions: [
      'DEMO MODE: Estimates are illustrative INR planning benchmarks, not verified vendor quotes.',
      ...(scenario === 'guest_increase_20'
        ? [`HYPOTHETICAL +20% GUESTS: Catering and seating scaled to ${input.guestCount} attendees within fixed ${formatINR(budget)} ceiling.`]
        : []),
    ],
    revisedItems: isRevision
      ? ['Reduced Decorations & Signage allocation and trimmed discretionary buffer to fit strictly within budget ceiling.']
      : [],
    costSavingNotes: [
      'Use digital passes/QR check-in instead of printed badges to save stationery costs.',
      'Consolidate stage backdrop to reusable banner frames.',
    ],
  };
}

export function generateDemoAudit(
  workhorse: WorkhorseOutput,
  userBudget: number,
  isSecondRound: boolean
): DevilsAdvocateOutput {
  const overrun = workhorse.totalAllocated - userBudget;
  if (overrun > 0 && !isSecondRound) {
    return {
      agent: 'devils_advocate',
      auditStatus: 'needs_revision',
      issues: [
        {
          id: 'issue_budget_01',
          severity: 'critical',
          category: 'budget',
          responsibleAgent: 'workhorse',
          description: `Proposed allocation (${formatINR(workhorse.totalAllocated)}) exceeds the user's ${formatINR(userBudget)} ceiling by ${formatINR(overrun)}.`,
          expectedCorrection: `Reduce Decorations & Signage and non-essential overhead by at least ${formatINR(overrun)} while preserving Venue, Catering, AV, and Safety.`,
          status: 'open',
        },
      ],
      acceptedItems: ['Mastermind chronological schedule has zero track overlaps.', 'Safety & emergency checklist coverage verified.'],
      unresolvedIssues: [],
      finalRecommendation: 'Rejected Round 1 budget due to ceiling overrun. Sent targeted correction directive to Workhorse.',
    };
  }

  return {
    agent: 'devils_advocate',
    auditStatus: 'approved',
    issues: [],
    acceptedItems: [
      `Total allocation (${formatINR(workhorse.totalAllocated)}) is within ${formatINR(userBudget)} ceiling.`,
      'No overlapping schedule tracks or owner conflicts detected.',
      'All preparation deadlines fall cleanly within the available date runway.',
    ],
    unresolvedIssues: [],
    finalRecommendation: 'All deterministic checks and independent audit criteria passed. Plan verified for execution (subject to human vendor confirmations).',
  };
}
