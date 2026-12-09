import type { PlanningMode } from './event';

export type TaskPriority = 'critical' | 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'flagged';

export interface PreparationTask {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  deadline: string; // YYYY-MM-DD
  dependencies: string[];
  status: TaskStatus;
  canRunInParallel?: boolean;
  leadTimeDays?: number;
}

export interface EventScheduleItem {
  id: string;
  title: string;
  description: string;
  startTime: string; // HH:MM (24h)
  endTime: string;   // HH:MM (24h)
  locationOrTrack: string;
  isOutdoor: boolean;
  ownerRole: string;
  priority: TaskPriority;
  dependencies: string[];
}

export interface TaskDependency {
  taskId: string;
  dependsOn: string;
  reason: string;
}

export interface Milestone {
  id: string;
  title: string;
  targetDate: string;
  criteria: string;
}

export interface MastermindOutput {
  agent: 'mastermind';
  status: 'completed' | 'revised';
  planningMode: PlanningMode;
  preparationTasks: PreparationTask[];
  eventSchedule: EventScheduleItem[];
  dependencies: TaskDependency[];
  milestones: Milestone[];
  assumptions: string[];
  unresolvedConstraints: string[];
}
