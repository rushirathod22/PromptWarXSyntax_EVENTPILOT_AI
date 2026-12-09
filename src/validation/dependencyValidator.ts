import type { PreparationTask, ValidationIssue } from '../types';

export function validateDependencies(tasks: PreparationTask[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const taskMap = new Map<string, PreparationTask>();

  for (const t of tasks) {
    taskMap.set(t.id, t);
  }

  // 1. Check unknown dependency IDs and deadline ordering
  for (const task of tasks) {
    for (const depId of task.dependencies ?? []) {
      const depTask = taskMap.get(depId);
      if (!depTask) {
        issues.push({
          id: `dep_missing_${task.id}_${depId}`,
          code: 'MISSING_DEPENDENCY_TARGET',
          severity: 'medium',
          category: 'dependencies',
          responsibleAgent: 'mastermind',
          message: `Task "${task.title}" (${task.id}) depends on unknown task ID "${depId}".`,
          expectedCorrection: `Remove invalid dependency "${depId}" or define the referenced task.`,
        });
        continue;
      }

      if (depTask.deadline && task.deadline && task.deadline < depTask.deadline) {
        issues.push({
          id: `dep_order_${task.id}_${depId}`,
          code: 'DEPENDENCY_DEADLINE_VIOLATION',
          severity: 'high',
          category: 'dependencies',
          responsibleAgent: 'mastermind',
          message: `Task "${task.title}" (deadline ${task.deadline}) depends on "${depTask.title}" (deadline ${depTask.deadline}), which finishes later.`,
          expectedCorrection: `Set "${task.title}" deadline on or after ${depTask.deadline}, or move "${depTask.title}" earlier.`,
        });
      }
    }
  }

  // 2. Cycle detection via DFS
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function hasCycle(id: string): boolean {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;

    visiting.add(id);
    const task = taskMap.get(id);
    for (const depId of task?.dependencies ?? []) {
      if (taskMap.has(depId) && hasCycle(depId)) {
        return true;
      }
    }
    visiting.delete(id);
    visited.add(id);
    return false;
  }

  for (const task of tasks) {
    if (hasCycle(task.id)) {
      issues.push({
        id: `dep_cycle_${task.id}`,
        code: 'CIRCULAR_DEPENDENCY',
        severity: 'critical',
        category: 'dependencies',
        responsibleAgent: 'mastermind',
        message: `Circular task dependency detected involving "${task.title}" (${task.id}).`,
        expectedCorrection: 'Break the circular dependency chain so tasks form a valid DAG.',
      });
      break;
    }
  }

  return issues;
}
