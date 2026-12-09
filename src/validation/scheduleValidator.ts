import type { EventScheduleItem, ValidationIssue } from '../types';

function toMinutes(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function validateSchedule(schedule: EventScheduleItem[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!schedule || schedule.length === 0) {
    issues.push({
      id: 'schedule_empty',
      code: 'EMPTY_SCHEDULE',
      severity: 'critical',
      category: 'schedule',
      responsibleAgent: 'mastermind',
      message: 'Event-day schedule is empty.',
      expectedCorrection: 'Generate a chronological event-day schedule with startTime and endTime.',
    });
    return issues;
  }

  interface ParsedSlot {
    item: EventScheduleItem;
    start: number;
    end: number;
  }

  const parsed: ParsedSlot[] = [];

  for (const item of schedule) {
    const start = toMinutes(item.startTime);
    const end = toMinutes(item.endTime);

    if (start === null || end === null) {
      issues.push({
        id: `schedule_time_format_${item.id}`,
        code: 'INVALID_TIME_FORMAT',
        severity: 'high',
        category: 'schedule',
        responsibleAgent: 'mastermind',
        message: `Schedule item "${item.title}" has invalid time format (${item.startTime} - ${item.endTime}). Expected HH:MM (24h).`,
        expectedCorrection: 'Use valid 24-hour HH:MM startTime and endTime values.',
      });
      continue;
    }

    if (end <= start) {
      issues.push({
        id: `schedule_duration_${item.id}`,
        code: 'INVALID_DURATION',
        severity: 'high',
        category: 'schedule',
        responsibleAgent: 'mastermind',
        message: `Schedule item "${item.title}" ends (${item.endTime}) at or before it starts (${item.startTime}).`,
        expectedCorrection: `Ensure "${item.title}" endTime is strictly after startTime.`,
      });
      continue;
    }

    parsed.push({ item, start, end });
  }

  // Check chronological ordering & overlapping slots sharing location or owner
  for (let i = 0; i < parsed.length; i++) {
    for (let j = i + 1; j < parsed.length; j++) {
      const a = parsed[i];
      const b = parsed[j];

      const overlaps = a.start < b.end && b.start < a.end;
      if (!overlaps) continue;

      const sameLocation =
        a.item.locationOrTrack.trim().toLowerCase() ===
        b.item.locationOrTrack.trim().toLowerCase();
      const sameOwner =
        a.item.ownerRole.trim().toLowerCase() === b.item.ownerRole.trim().toLowerCase();

      if (sameLocation || sameOwner) {
        const conflictReason = sameLocation
          ? `same location/track ("${a.item.locationOrTrack}")`
          : `same owner ("${a.item.ownerRole}")`;
        issues.push({
          id: `schedule_conflict_${a.item.id}_${b.item.id}`,
          code: 'SCHEDULE_RESOURCE_CONFLICT',
          severity: 'high',
          category: 'schedule',
          responsibleAgent: 'mastermind',
          message: `Overlapping sessions "${a.item.title}" (${a.item.startTime}–${a.item.endTime}) and "${b.item.title}" (${b.item.startTime}–${b.item.endTime}) share the ${conflictReason}.`,
          expectedCorrection: `Reschedule "${b.item.title}" to a non-overlapping time slot or assign a separate track/owner.`,
        });
      }
    }
  }

  return issues;
}
