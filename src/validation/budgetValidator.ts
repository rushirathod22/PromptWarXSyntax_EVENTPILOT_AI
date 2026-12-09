import type { WorkhorseOutput, ValidationIssue } from '../types';
import { formatINR } from '../utils/formatters';

export interface BudgetValidationResult {
  valid: boolean;
  totalAllocated: number;
  remainingBudget: number;
  overrunAmount: number;
  issues: ValidationIssue[];
}

export function validateBudget(
  workhorse: WorkhorseOutput,
  userBudget: number
): BudgetValidationResult {
  const issues: ValidationIssue[] = [];

  if (!Number.isFinite(userBudget) || userBudget <= 0) {
    issues.push({
      id: 'budget_invalid_ceiling',
      code: 'INVALID_USER_BUDGET',
      severity: 'critical',
      category: 'budget',
      responsibleAgent: 'workhorse',
      message: `User budget (${userBudget}) must be a positive number.`,
      expectedCorrection: 'Provide a valid positive INR budget.',
    });
    return {
      valid: false,
      totalAllocated: 0,
      remainingBudget: 0,
      overrunAmount: 0,
      issues,
    };
  }

  let computedTotal = 0;

  if (!workhorse.budgetCategories || workhorse.budgetCategories.length === 0) {
    issues.push({
      id: 'budget_empty_categories',
      code: 'EMPTY_BUDGET_CATEGORIES',
      severity: 'critical',
      category: 'budget',
      responsibleAgent: 'workhorse',
      message: 'No budget categories were generated.',
      expectedCorrection: 'Generate itemized budget categories within the total budget.',
    });
  }

  for (const cat of workhorse.budgetCategories ?? []) {
    if (!Number.isFinite(cat.estimatedAmount) || cat.estimatedAmount < 0) {
      issues.push({
        id: `budget_negative_${cat.id}`,
        code: 'NEGATIVE_OR_INVALID_AMOUNT',
        severity: 'critical',
        category: 'budget',
        responsibleAgent: 'workhorse',
        message: `Category "${cat.category}" has an invalid amount (${cat.estimatedAmount}).`,
        expectedCorrection: `Set "${cat.category}" estimatedAmount to a non-negative integer.`,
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
      message: `Total allocated budget (${formatINR(computedTotal)}) exceeds the user's ${formatINR(userBudget)} ceiling by ${formatINR(overrunAmount)}.`,
      expectedCorrection: `Reduce non-essential allocations by at least ${formatINR(overrunAmount)} while preserving essential venue, catering/refreshments, and safety requirements.`,
    });
  }

  if (Math.abs((workhorse.totalAllocated ?? 0) - computedTotal) > 5) {
    issues.push({
      id: 'budget_arithmetic_mismatch',
      code: 'ARITHMETIC_MISMATCH',
      severity: 'high',
      category: 'budget',
      responsibleAgent: 'workhorse',
      message: `Reported totalAllocated (${formatINR(workhorse.totalAllocated)}) does not match actual sum of categories (${formatINR(computedTotal)}).`,
      expectedCorrection: `Recalculate totalAllocated to ${computedTotal} and remainingBudget to ${remainingBudget}.`,
    });
  }

  const hasCriticalFail = issues.some((i) => i.severity === 'critical' || i.severity === 'high');

  return {
    valid: !hasCriticalFail,
    totalAllocated: computedTotal,
    remainingBudget,
    overrunAmount,
    issues,
  };
}
