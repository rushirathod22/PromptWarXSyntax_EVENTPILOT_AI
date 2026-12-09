# Correction & Re-Audit Prompts

When Devil's Advocate or the Deterministic Validation Engine detects blocking (`critical` or `high`) issues, the orchestration service issues a targeted correction prompt to the responsible agent (up to 2 correction rounds):

```json
{
  "instruction": "CORRECTION ROUND {round}: Devil's Advocate rejected parts of your output. Fix every listed issue and return your complete updated JSON with status: 'revised'.",
  "eventInput": "{...}",
  "dateIntelligence": "{...}",
  "issuesToFix": [
    {
      "id": "budget_overrun",
      "severity": "critical",
      "responsibleAgent": "workhorse",
      "description": "Total allocated budget exceeds ceiling",
      "expectedCorrection": "Reduce non-essential allocations while preserving safety and core operations."
    }
  ],
  "yourPreviousOutput": "{...}"
}
```
