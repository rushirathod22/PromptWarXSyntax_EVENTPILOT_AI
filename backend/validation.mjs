function parseISODateMidnight(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return null;
  return dt;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function analyzeEventDateServer(eventDate) {
  const currentDate = getTodayISO();
  const today = parseISODateMidnight(currentDate);
  const target = parseISODateMidnight(eventDate);

  if (!target) {
    return {
      currentDate,
      eventDate,
      daysUntilEvent: -1,
      isPast: true,
      isSameDay: false,
      isValid: false,
      planningMode: 'rapid-execution',
      modeLabel: 'Invalid Date',
      modeDescription: 'Please select a valid calendar date.',
      warnings: ['Event date is invalid.'],
    };
  }

  const daysUntilEvent = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const isPast = daysUntilEvent < 0;
  const isSameDay = daysUntilEvent === 0;

  let planningMode = 'normal';
  let modeLabel = 'Normal Planning';
  let modeDescription = 'Sufficient preparation runway is available.';
  const warnings = [];

  if (isPast) {
    planningMode = 'rapid-execution';
    modeLabel = 'Past Date (Invalid)';
    modeDescription = 'The selected date is in the past.';
    warnings.push(`Event date (${eventDate}) is in the past.`);
  } else if (isSameDay) {
    planningMode = 'rapid-execution';
    modeLabel = 'Rapid-Execution (Same-Day)';
    modeDescription = 'Same-day event detected. Immediate parallel execution required.';
    warnings.push('Same-day event: zero multi-day preparation lead time.');
  } else if (daysUntilEvent <= 5) {
    planningMode = 'rapid-execution';
    modeLabel = 'Rapid-Execution';
    modeDescription = `Only ${daysUntilEvent} day(s) remaining. Compressed parallel timeline required.`;
    warnings.push(`Urgent timeline (${daysUntilEvent} days left).`);
  } else if (daysUntilEvent <= 14) {
    planningMode = 'accelerated';
    modeLabel = 'Accelerated Planning';
    modeDescription = `${daysUntilEvent} days remaining. Compressed milestones recommended.`;
    warnings.push(`Limited runway (${daysUntilEvent} days).`);
  }

  return {
    currentDate,
    eventDate,
    daysUntilEvent,
    isPast,
    isSameDay,
    isValid: !isPast,
    planningMode,
    modeLabel,
    modeDescription,
    warnings,
  };
}

export function validatePlanServer({ userBudget, dateIntelligence, mastermind, workhorse }) {
  const issues = [];
  let computedTotal = 0;

  for (const cat of workhorse.budgetCategories ?? []) {
    if (!Number.isFinite(cat.estimatedAmount) || cat.estimatedAmount < 0) {
      issues.push({
        id: `budget_neg_${cat.id}`,
        code: 'NEGATIVE_OR_INVALID_AMOUNT',
        severity: 'critical',
        category: 'budget',
        responsibleAgent: 'workhorse',
        message: `Category "${cat.category}" has invalid amount (${cat.estimatedAmount}).`,
        expectedCorrection: 'Set a non-negative integer amount.',
      });
    } else {
      computedTotal += Math.round(cat.estimatedAmount);
    }
  }

  const remainingBudget = Math.round(userBudget - computedTotal);
  const overrunAmount = computedTotal > userBudget ? computedTotal - userBudget : 0;
  if (overrunAmount > 0) {
    issues.push({
      id: 'budget_overrun',
      code: 'BUDGET_EXCEEDED',
      severity: 'critical',
      category: 'budget',
      responsibleAgent: 'workhorse',
      message: `Total allocated (${computedTotal}) exceeds ceiling (${userBudget}) by ${overrunAmount}.`,
      expectedCorrection: `Reduce non-essential allocations by at least ${overrunAmount} while preserving safety & core ops.`,
    });
  }

  const budgetValid = !issues.some((i) => i.category === 'budget' && (i.severity === 'critical' || i.severity === 'high'));
  const dateValid = dateIntelligence.isValid;
  const scheduleValid = Array.isArray(mastermind.eventSchedule) && mastermind.eventSchedule.length > 0;
  const dependenciesValid = true;
  const checklistValid = Array.isArray(workhorse.checklist) && workhorse.checklist.length >= 3;

  return {
    valid: budgetValid && dateValid && scheduleValid && dependenciesValid && checklistValid,
    budgetValid,
    dateValid,
    scheduleValid,
    dependenciesValid,
    checklistValid,
    totalAllocated: computedTotal,
    remainingBudget,
    overrunAmount,
    issues,
  };
}
