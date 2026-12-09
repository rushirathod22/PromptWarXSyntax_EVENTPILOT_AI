import type {
  DateIntelligence,
  MastermindOutput,
  WorkhorseOutput,
  ValidationOutput,
  ValidationIssue,
} from '../types';
import { validateBudget } from './budgetValidator';
import { validateTaskDates } from './dateValidator';
import { validateSchedule } from './scheduleValidator';
import { validateDependencies } from './dependencyValidator';
import { validateChecklist } from './checklistValidator';

export { analyzeEventDate } from './dateValidator';
export { validateBudget } from './budgetValidator';
export { validateSchedule } from './scheduleValidator';
export { validateDependencies } from './dependencyValidator';
export { validateChecklist } from './checklistValidator';

export function runDeterministicValidation(params: {
  userBudget: number;
  dateIntelligence: DateIntelligence;
  mastermind: MastermindOutput;
  workhorse: WorkhorseOutput;
}): ValidationOutput {
  const { userBudget, dateIntelligence, mastermind, workhorse } = params;

  const budgetResult = validateBudget(workhorse, userBudget);
  const dateIssues = validateTaskDates(mastermind.preparationTasks ?? [], dateIntelligence);
  const scheduleIssues = validateSchedule(mastermind.eventSchedule ?? []);
  const dependencyIssues = validateDependencies(mastermind.preparationTasks ?? []);
  const checklistIssues = validateChecklist(workhorse.checklist ?? []);

  const allIssues: ValidationIssue[] = [
    ...budgetResult.issues,
    ...dateIssues,
    ...scheduleIssues,
    ...dependencyIssues,
    ...checklistIssues,
  ];

  const hasBlocking = (list: ValidationIssue[]) =>
    list.some((i) => i.severity === 'critical' || i.severity === 'high');

  const budgetValid = budgetResult.valid;
  const dateValid = !hasBlocking(dateIssues);
  const scheduleValid = !hasBlocking(scheduleIssues);
  const dependenciesValid = !hasBlocking(dependencyIssues);
  const checklistValid = !hasBlocking(checklistIssues);

  const valid = budgetValid && dateValid && scheduleValid && dependenciesValid && checklistValid;

  return {
    valid,
    budgetValid,
    dateValid,
    scheduleValid,
    dependenciesValid,
    checklistValid,
    totalAllocated: budgetResult.totalAllocated,
    remainingBudget: budgetResult.remainingBudget,
    overrunAmount: budgetResult.overrunAmount,
    issues: allIssues,
  };
}
