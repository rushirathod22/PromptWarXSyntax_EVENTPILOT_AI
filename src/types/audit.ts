export type AuditSeverity = 'critical' | 'high' | 'medium' | 'low';
export type AuditStatus = 'approved' | 'needs_revision' | 'needs_attention';

export interface AuditIssue {
  id: string;
  severity: AuditSeverity;
  category: 'budget' | 'schedule' | 'timeline' | 'dependencies' | 'checklist' | 'resources';
  responsibleAgent: 'mastermind' | 'workhorse';
  description: string;
  expectedCorrection: string;
  status: 'open' | 'resolved' | 'unresolved';
}

export interface DevilsAdvocateOutput {
  agent: 'devils_advocate';
  auditStatus: AuditStatus;
  issues: AuditIssue[];
  acceptedItems: string[];
  unresolvedIssues: AuditIssue[];
  finalRecommendation: string;
}

export interface ValidationIssue {
  id: string;
  code: string;
  severity: AuditSeverity;
  category: 'budget' | 'date' | 'schedule' | 'dependencies' | 'checklist';
  responsibleAgent: 'mastermind' | 'workhorse';
  message: string;
  expectedCorrection: string;
}

export interface ValidationOutput {
  valid: boolean;
  budgetValid: boolean;
  dateValid: boolean;
  scheduleValid: boolean;
  dependenciesValid: boolean;
  checklistValid: boolean;
  totalAllocated: number;
  remainingBudget: number;
  overrunAmount: number;
  issues: ValidationIssue[];
}

export interface CorrectionRecord {
  round: number;
  timestamp: string;
  responsibleAgent: 'mastermind' | 'workhorse';
  reason: string;
  issuesDetected: AuditIssue[];
  correctionDirective: string;
  beforeSummary: string;
  afterSummary: string;
  beforeBudgetTotal?: number;
  afterBudgetTotal?: number;
  resolved: boolean;
}
