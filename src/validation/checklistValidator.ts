import type { ChecklistItem, ValidationIssue } from '../types';

export function validateChecklist(checklist: ChecklistItem[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!checklist || checklist.length < 3) {
    issues.push({
      id: 'checklist_insufficient',
      code: 'INSUFFICIENT_CHECKLIST',
      severity: 'high',
      category: 'checklist',
      responsibleAgent: 'workhorse',
      message: 'Checklist has fewer than 3 actionable items.',
      expectedCorrection: 'Include actionable checklist items across Before Event, Event Day, and After Event phases.',
    });
    return issues;
  }

  for (const item of checklist) {
    if (!item.title?.trim() || !item.description?.trim()) {
      issues.push({
        id: `checklist_incomplete_${item.id}`,
        code: 'INCOMPLETE_CHECKLIST_ITEM',
        severity: 'medium',
        category: 'checklist',
        responsibleAgent: 'workhorse',
        message: `Checklist item "${item.id}" is missing a title or description.`,
        expectedCorrection: 'Provide clear title, description, responsibleRole, and deadline for all checklist items.',
      });
    }
  }

  const hasSafetyOrEmergency = checklist.some((item) =>
    /safety|emergency|first aid|security|exit|medical/i.test(`${item.title} ${item.description}`)
  );

  if (!hasSafetyOrEmergency) {
    issues.push({
      id: 'checklist_missing_safety',
      code: 'MISSING_SAFETY_CHECKLIST_ITEM',
      severity: 'medium',
      category: 'checklist',
      responsibleAgent: 'workhorse',
      message: 'Checklist does not include an explicit safety or emergency readiness item.',
      expectedCorrection: 'Add a safety and emergency preparedness checklist item.',
    });
  }

  return issues;
}
