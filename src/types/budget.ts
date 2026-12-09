export interface BudgetCategory {
  id: string;
  category: string;
  estimatedAmount: number;
  estimatedMin?: number;
  estimatedMax?: number;
  quantity?: string;
  unitPrice?: number;
  pricingSource?: string;
  evidenceStatus?: 'planning_estimate' | 'client_quote';
  description: string;
  assumptions: string[];
  isEssential?: boolean;
}

export interface ResourceItem {
  id: string;
  name: string;
  quantity: string;
  category: string;
  requiresHumanConfirmation: boolean;
  notes: string;
}

export type ChecklistPhase = 'before_event' | 'event_day' | 'after_event';

export interface ChecklistItem {
  id: string;
  phase: ChecklistPhase;
  title: string;
  description: string;
  responsibleRole: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  deadline: string;
  dependencies: string[];
  requiresHumanConfirmation: boolean;
  completed: boolean;
}

export interface WorkhorseOutput {
  agent: 'workhorse';
  status: 'completed' | 'revised';
  budgetCategories: BudgetCategory[];
  totalAllocated: number;
  remainingBudget: number;
  costPerGuest: number;
  resources: ResourceItem[];
  checklist: ChecklistItem[];
  assumptions: string[];
  revisedItems: string[];
  costSavingNotes?: string[];
}
