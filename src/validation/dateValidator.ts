import type { DateIntelligence, PlanningMode, PreparationTask, ValidationIssue } from '../types';
import { getTodayISO } from '../utils/formatters';

function parseISODateMidnight(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d, 0, 0, 0, 0);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function analyzeEventDate(eventDate: string, referenceDateISO?: string): DateIntelligence {
  const currentDate = referenceDateISO ?? getTodayISO();
  const today = parseISODateMidnight(currentDate)!;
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

  const diffMs = target.getTime() - today.getTime();
  const daysUntilEvent = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const isPast = daysUntilEvent < 0;
  const isSameDay = daysUntilEvent === 0;

  let planningMode: PlanningMode = 'normal';
  let modeLabel = 'Normal Planning';
  let modeDescription = 'Sufficient preparation runway is available for sequential execution and vendor confirmations.';
  const warnings: string[] = [];

  if (isPast) {
    planningMode = 'rapid-execution';
    modeLabel = 'Past Date (Invalid)';
    modeDescription = 'The selected date is in the past. Please choose today or a future date.';
    warnings.push(`Event date (${eventDate}) is ${Math.abs(daysUntilEvent)} day(s) in the past.`);
  } else if (isSameDay) {
    planningMode = 'rapid-execution';
    modeLabel = 'Rapid-Execution (Same-Day)';
    modeDescription = 'Same-day event detected. Immediate parallel execution and on-spot contingencies required.';
    warnings.push('Same-day event: zero multi-day preparation lead time. Only immediate/on-site tasks are feasible.');
  } else if (daysUntilEvent <= 5) {
    planningMode = 'rapid-execution';
    modeLabel = 'Rapid-Execution';
    modeDescription = `Only ${daysUntilEvent} day(s) remaining. Timeline must be compressed with parallelized tasks.`;
    warnings.push(`Urgent timeline (${daysUntilEvent} days left): long-lead vendor bookings require immediate confirmation.`);
  } else if (daysUntilEvent <= 14) {
    planningMode = 'accelerated';
    modeLabel = 'Accelerated Planning';
    modeDescription = `${daysUntilEvent} days remaining. Compressed milestones and parallel workstreams recommended.`;
    warnings.push(`Limited runway (${daysUntilEvent} days): prioritize venue, catering, and permits immediately.`);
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

export function validateTaskDates(
  tasks: PreparationTask[],
  dateIntel: DateIntelligence
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!dateIntel.isValid) {
    issues.push({
      id: 'date_invalid_event',
      code: 'INVALID_EVENT_DATE',
      severity: 'critical',
      category: 'date',
      responsibleAgent: 'mastermind',
      message: dateIntel.isPast
        ? `Event date ${dateIntel.eventDate} is in the past.`
        : `Event date ${dateIntel.eventDate} is invalid.`,
      expectedCorrection: 'Ensure the event date is today or in the future.',
    });
    return issues;
  }

  const currentMs = parseISODateMidnight(dateIntel.currentDate)!.getTime();
  const eventMs = parseISODateMidnight(dateIntel.eventDate)!.getTime();

  for (const task of tasks) {
    const deadlineDt = parseISODateMidnight(task.deadline);
    if (!deadlineDt) {
      issues.push({
        id: `date_invalid_${task.id}`,
        code: 'INVALID_TASK_DEADLINE',
        severity: 'high',
        category: 'date',
        responsibleAgent: 'mastermind',
        message: `Task "${task.title}" (${task.id}) has an invalid deadline "${task.deadline}".`,
        expectedCorrection: `Set a valid YYYY-MM-DD deadline between ${dateIntel.currentDate} and ${dateIntel.eventDate}.`,
      });
      continue;
    }

    const dlMs = deadlineDt.getTime();
    if (dlMs < currentMs) {
      issues.push({
        id: `date_past_${task.id}`,
        code: 'PAST_DUE_TASK_DEADLINE',
        severity: 'high',
        category: 'date',
        responsibleAgent: 'mastermind',
        message: `Task "${task.title}" has a past-due deadline (${task.deadline}) before today (${dateIntel.currentDate}).`,
        expectedCorrection: `Reschedule "${task.title}" deadline to >= ${dateIntel.currentDate} or mark as immediate parallel action.`,
      });
    } else if (dlMs > eventMs) {
      issues.push({
        id: `date_after_event_${task.id}`,
        code: 'DEADLINE_AFTER_EVENT',
        severity: 'critical',
        category: 'date',
        responsibleAgent: 'mastermind',
        message: `Task "${task.title}" deadline (${task.deadline}) is after the event date (${dateIntel.eventDate}).`,
        expectedCorrection: `Move "${task.title}" deadline on or before ${dateIntel.eventDate}.`,
      });
    }
  }

  return issues;
}
