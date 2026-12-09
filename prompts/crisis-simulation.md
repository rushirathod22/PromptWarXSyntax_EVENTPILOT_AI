# Crisis Simulation Prompts

The EventPilot Crisis Lab runs the 3-agent architecture on hypothetical disruptions while preserving the original verified plan:

1. **20% Budget Reduction (`budget_cut_20`)**: Reduces `simulatedInput.budget = Math.round(original * 0.8)` and instructs Workhorse + Mastermind to trim non-essential expenses while preserving safety and core operations.
2. **Unexpected Rain Disruption (`rain_disruption`)**: Flags outdoor sessions (`isOutdoor: true`) and instructs Mastermind to relocate them to covered indoor halls and Workhorse to adjust contingencies.
3. **20% Guest Count Surge (`guest_increase_20`)**: Increases `simulatedInput.guestCount = Math.ceil(original * 1.2)` on the same fixed budget ceiling, forcing Workhorse and Devil's Advocate to flag capacity or per-guest constraints.
