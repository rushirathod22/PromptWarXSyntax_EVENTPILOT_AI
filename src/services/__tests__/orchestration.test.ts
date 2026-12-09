import { describe, it, expect } from 'vitest';
import {
  runOrchestration,
  runCrisisSimulation,
  applyVendorToBudgetAndReAudit,
} from '../orchestrationService';
import { addDaysISO, getTodayISO } from '../../utils/formatters';

describe('Multi-Agent Orchestration & Reality-Check Engine', () => {
  const futureDate = addDaysISO(getTodayISO(), 25);

  it('executes Mastermind -> Workhorse -> Devil Advocate correction loop and validates plan', async () => {
    const result = await runOrchestration(
      {
        eventType: 'College Tech Fest',
        eventDate: futureDate,
        budget: 100000,
        guestCount: 300,
      },
      { useDemoMode: true }
    );

    expect(result.finalStatus).toBe('VALIDATED');
    expect(result.validation.valid).toBe(true);
    expect(result.roundsExecuted).toBe(1);
    expect(result.correctionHistory.length).toBe(1);
    expect(result.correctionHistory[0].beforeBudgetTotal).toBeGreaterThan(100000);
    expect(result.correctionHistory[0].afterBudgetTotal).toBeLessThanOrEqual(100000);
    expect(result.workhorse.totalAllocated).toBeLessThanOrEqual(100000);
  });

  it('Crisis Simulator preserves original plan and validates 20% budget cut', async () => {
    const original = await runOrchestration(
      {
        eventType: 'Technical Workshop',
        eventDate: futureDate,
        budget: 100000,
        guestCount: 150,
      },
      { useDemoMode: true }
    );

    const comparison = await runCrisisSimulation(original, 'budget_cut_20');

    expect(comparison.isHypothetical).toBe(true);
    expect(comparison.originalBudget).toBe(100000);
    expect(comparison.simulatedBudget).toBe(80000);
    expect(comparison.simulatedPlan.workhorse.totalAllocated).toBeLessThanOrEqual(80000);
    expect(original.input.budget).toBe(100000);
  }, 15000);

  it('applyVendorToBudgetAndReAudit flags budget overrun when selected vendor exceeds ceiling', async () => {
    const basePlan = await runOrchestration(
      {
        eventType: 'Birthday Party',
        eventDate: futureDate,
        budget: 50000,
        guestCount: 80,
      },
      { useDemoMode: true }
    );

    const updated = await applyVendorToBudgetAndReAudit({
      plan: basePlan,
      vendorName: 'Grand Palace Hall',
      matchedBudgetCategory: 'Venue & Seating',
      vendorQuoteINR: 45000,
    });

    expect(updated.validation.budgetValid).toBe(false);
    expect(updated.validation.overrunAmount).toBeGreaterThan(0);
    expect(updated.finalStatus).toBe('NEEDS ATTENTION');
    expect(basePlan.finalStatus).toBe('VALIDATED');
  });
});
