import { describe, it, expect } from 'vitest';
import {
  analyzeEventDate,
  validateBudget,
  validateSchedule,
  validateDependencies,
  validateChecklist,
  runDeterministicValidation,
} from '../index';
import { generateDemoMastermind, generateDemoWorkhorse } from '../../services/demoSimulation';
import { createDefaultConsultation, estimateRealisticBudget } from '../../services/realisticBudgetEngine';

describe('EventPilot AI Deterministic Validation Engine', () => {
  it('Test Case 1: Normal Event (30 days ahead, ₹50,000, 100 guests) passes validation', () => {
    const dateIntel = analyzeEventDate('2027-01-20', '2026-12-21');
    expect(dateIntel.isValid).toBe(true);
    expect(dateIntel.daysUntilEvent).toBe(30);
    expect(dateIntel.planningMode).toBe('normal');

    const input = { eventType: 'Technical Workshop', eventDate: '2027-01-20', budget: 50000, guestCount: 100 };
    const mastermind = generateDemoMastermind(input, dateIntel);
    const workhorse = generateDemoWorkhorse(input, dateIntel, mastermind, { forceOverrunFirstRound: false });

    const validation = runDeterministicValidation({
      userBudget: input.budget,
      dateIntelligence: dateIntel,
      mastermind,
      workhorse,
    });

    expect(validation.valid).toBe(true);
    expect(validation.budgetValid).toBe(true);
    expect(validation.scheduleValid).toBe(true);
    expect(validation.dependenciesValid).toBe(true);
    expect(validation.totalAllocated).toBeLessThanOrEqual(50000);
  });

  it('Test Case 2: Budget Overrun (₹55,000 on ₹50,000 ceiling) is detected deterministically', () => {
    const dateIntel = analyzeEventDate('2027-01-20', '2026-12-21');
    const input = { eventType: 'College Fest', eventDate: '2027-01-20', budget: 50000, guestCount: 100 };
    const mastermind = generateDemoMastermind(input, dateIntel);
    const overrunWorkhorse = generateDemoWorkhorse(input, dateIntel, mastermind, { forceOverrunFirstRound: true });

    const budgetCheck = validateBudget(overrunWorkhorse, 50000);
    expect(budgetCheck.valid).toBe(false);
    expect(budgetCheck.overrunAmount).toBeGreaterThan(0);
    expect(budgetCheck.issues.some((i) => i.code === 'BUDGET_EXCEEDED')).toBe(true);
  });

  it('Test Case 3: Urgent Event (5 days ahead) triggers rapid-execution planning mode', () => {
    const dateIntel = analyzeEventDate('2026-12-26', '2026-12-21');
    expect(dateIntel.isValid).toBe(true);
    expect(dateIntel.daysUntilEvent).toBe(5);
    expect(dateIntel.planningMode).toBe('rapid-execution');
    expect(dateIntel.warnings.length).toBeGreaterThan(0);
  });

  it('Test Case 4: Scheduling Conflict (overlapping sessions on same track) is flagged', () => {
    const issues = validateSchedule([
      {
        id: 's1',
        title: 'Keynote',
        description: 'Opening',
        startTime: '10:00',
        endTime: '11:30',
        locationOrTrack: 'Main Auditorium',
        isOutdoor: false,
        ownerRole: 'Program Lead',
        priority: 'high',
        dependencies: [],
      },
      {
        id: 's2',
        title: 'Panel Discussion',
        description: 'Panel',
        startTime: '11:00',
        endTime: '12:00',
        locationOrTrack: 'Main Auditorium',
        isOutdoor: false,
        ownerRole: 'Stage Lead',
        priority: 'high',
        dependencies: [],
      },
    ]);

    expect(issues.some((i) => i.code === 'SCHEDULE_RESOURCE_CONFLICT')).toBe(true);
  });

  it('Detects circular dependencies and deadline ordering violations', () => {
    const issues = validateDependencies([
      {
        id: 't1',
        title: 'Task 1',
        description: 'First',
        priority: 'high',
        deadline: '2027-01-05',
        dependencies: ['t2'],
        status: 'pending',
      },
      {
        id: 't2',
        title: 'Task 2',
        description: 'Second',
        priority: 'high',
        deadline: '2027-01-10',
        dependencies: ['t1'],
        status: 'pending',
      },
    ]);

    expect(issues.some((i) => i.code === 'CIRCULAR_DEPENDENCY')).toBe(true);
    expect(issues.some((i) => i.code === 'DEPENDENCY_DEADLINE_VIOLATION')).toBe(true);
  });

  it('EventPilot 2.0 Realistic Budget Engine detects shortfall and generates client alternatives', () => {
    const consultation = createDefaultConsultation('Wedding', 'Pune');
    consultation.venueType = 'Luxury hotel';
    consultation.cateringQuality = 'luxury';
    consultation.decorQuality = 'luxury';

    const estimate = estimateRealisticBudget({
      guestCount: 250,
      userBudget: 150000,
      consultation,
    });

    expect(estimate.lines.length).toBeGreaterThanOrEqual(8);
    expect(estimate.shortfall).toBeGreaterThan(0);
    expect(estimate.alternatives.length).toBeGreaterThan(0);
    expect(estimate.alternatives[0].savingsINR).toBeGreaterThan(0);
  });

  it('Rejects past dates and detects same-day rapid-execution mode', () => {
    const past = analyzeEventDate('2026-12-01', '2026-12-21');
    expect(past.isValid).toBe(false);
    expect(past.isPast).toBe(true);

    const sameDay = analyzeEventDate('2026-12-21', '2026-12-21');
    expect(sameDay.isValid).toBe(true);
    expect(sameDay.isSameDay).toBe(true);
    expect(sameDay.planningMode).toBe('rapid-execution');
  });

  it('Checklist validator flags missing safety item', () => {
    const issues = validateChecklist([
      {
        id: 'c1',
        phase: 'before_event',
        title: 'Book chairs',
        description: 'Confirm chairs',
        responsibleRole: 'Ops',
        priority: 'high',
        deadline: '2027-01-10',
        dependencies: [],
        requiresHumanConfirmation: true,
        completed: false,
      },
      {
        id: 'c2',
        phase: 'event_day',
        title: 'Open desk',
        description: 'Registration desk',
        responsibleRole: 'Reg',
        priority: 'high',
        deadline: '2027-01-20',
        dependencies: [],
        requiresHumanConfirmation: false,
        completed: false,
      },
      {
        id: 'c3',
        phase: 'after_event',
        title: 'Collect feedback',
        description: 'Send form',
        responsibleRole: 'Lead',
        priority: 'low',
        deadline: '2027-01-20',
        dependencies: [],
        requiresHumanConfirmation: false,
        completed: false,
      },
    ]);

    expect(issues.some((i) => i.code === 'MISSING_SAFETY_CHECKLIST_ITEM')).toBe(true);
  });
});
