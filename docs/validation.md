# Deterministic Validation Engine

AI agents propose plans; TypeScript code enforces measurable constraints before any plan can be labelled `VALIDATED`:

1. **Budget Validator (`src/validation/budgetValidator.ts`)**:
   - Verifies every category `estimatedAmount >= 0`.
   - Recomputes `totalAllocated = sum(estimatedAmount)` and checks `totalAllocated <= userBudget`.
   - Flags arithmetic mismatches between reported totals and category sums.
2. **Date Validator (`src/validation/dateValidator.ts`)**:
   - Rejects invalid or past dates.
   - Classifies planning mode (`normal` >= 15 days, `accelerated` 6–14 days, `rapid-execution` 0–5 days).
   - Flags past-due or post-event task deadlines.
3. **Schedule Validator (`src/validation/scheduleValidator.ts`)**:
   - Validates 24h `HH:MM` start/end times and positive durations.
   - Detects overlapping sessions sharing the same `locationOrTrack` or `ownerRole`.
4. **Dependency Validator (`src/validation/dependencyValidator.ts`)**:
   - Verifies dependency target IDs exist.
   - Detects circular dependencies via DFS.
   - Flags deadline ordering violations where a dependent task finishes before its prerequisite.
5. **Checklist Validator (`src/validation/checklistValidator.ts`)**:
   - Ensures actionable checklist items exist and include safety/emergency preparedness.
