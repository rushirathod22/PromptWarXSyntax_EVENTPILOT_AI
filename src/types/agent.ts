import type { EventInput, DateIntelligence } from './event';
import type { MastermindOutput } from './schedule';
import type { WorkhorseOutput } from './budget';
import type { DevilsAdvocateOutput, ValidationOutput, CorrectionRecord } from './audit';

export type AgentRole = 'mastermind' | 'workhorse' | 'devils_advocate';

export type AgentCardStatus =
  | 'IDLE'
  | 'THINKING'
  | 'WORKING'
  | 'REVIEWING'
  | 'REJECTED'
  | 'REVISING'
  | 'APPROVED'
  | 'COMPLETED';

export type WorkflowStage =
  | 'IDLE'
  | 'GENERATING'
  | 'PLANNING'
  | 'EXECUTING'
  | 'AUDITING'
  | 'REVISION REQUESTED'
  | 'REVISING'
  | 'RE-AUDITING'
  | 'VALIDATED'
  | 'NEEDS ATTENTION'
  | 'COMPLETED'
  | 'ERROR';

export interface AgentHandoff {
  id: string;
  from: AgentRole | 'system' | 'validator';
  to: AgentRole | 'system' | 'validator';
  timestamp: string;
  reason: string;
  issueId?: string;
  requestedAction: string;
  revisionResult?: string;
}

export interface ActivityLogEntry {
  id: string;
  timestamp: string;
  actor: AgentRole | 'validator' | 'system';
  title: string;
  detail: string;
  type: 'info' | 'handoff' | 'warning' | 'error' | 'success';
}

export type CrisisScenarioType = 'budget_cut_20' | 'rain_disruption' | 'guest_increase_20';

export interface CrisisComparison {
  scenarioType: CrisisScenarioType;
  scenarioTitle: string;
  scenarioDescription: string;
  isHypothetical: true;
  originalBudget: number;
  simulatedBudget: number;
  originalGuests: number;
  simulatedGuests: number;
  originalPlan: OrchestrationResult;
  simulatedPlan: OrchestrationResult;
  removedOrReducedExpenses: string[];
  preservedCriticalRequirements: string[];
  scheduleChanges: string[];
}

export interface OrchestrationResult {
  id: string;
  createdAt: string;
  isDemoMode: boolean;
  input: EventInput;
  dateIntelligence: DateIntelligence;
  mastermind: MastermindOutput;
  workhorse: WorkhorseOutput;
  devilsAdvocate: DevilsAdvocateOutput;
  validation: ValidationOutput;
  finalStatus: 'VALIDATED' | 'NEEDS ATTENTION';
  correctionHistory: CorrectionRecord[];
  handoffs: AgentHandoff[];
  activityLog: ActivityLogEntry[];
  roundsExecuted: number;
}
