# Advance, Hold and Reject

**May this candidate proceed under the team's accepted rules?** The accountable owner reviews the candidate, the applicable rules and the evidence for this revision. A check result is one piece of evidence. The release decision records what the team may do next and why.

| Decision | When to use it | What happens next |
| --- | --- | --- |
| **Advance** | The accepted rules resolve the case and the candidate satisfies them. | Proceed to the next authorized step. |
| **Hold** | The case is unresolved. Evidence may be missing, or the owner may need to settle which rule applies. | Pause the candidate. Name the open issue, accountable owner, next action and condition for another review. |
| **Reject** | The accepted rules resolve the case and the candidate violates them. | Stop this candidate. Identify the violation and the correction needed before resubmission. |

A confirmed, decisive violation warrants Reject even if other evidence is missing. If the available evidence cannot settle the case, use Hold. Route new or contested cases to the owner. Proposed guidance becomes a rule for later decisions only after the team accepts it.

## One candidate, three possible decisions

Suppose the last open release check for build 42 requires visible keyboard focus on the renewal form's Submit button.

- **Advance** if the keyboard trace for build 42 shows a visible focus indicator on Submit.
- **Hold** if the only trace comes from build 41.
- **Reject** if the trace for build 42 shows focus reaching Submit without a visible indicator.

### Example Hold record

```json
{
  "summary": "Build 42 changes the renewal form's Submit button.",
  "owner": "Renewal release lead",
  "evidence": "The attached keyboard trace covers build 41.",
  "gate_status": "unproven",
  "decision": "Hold",
  "next_action": "Run the keyboard check on build 42 and attach the trace.",
  "unresolved_issue": "We cannot verify that Submit shows keyboard focus on build 42.",
  "reevaluation_condition": "A trace for build 42 is attached showing what happens when focus reaches Submit."
}
```

The **next action** says what someone will do. The **reevaluation condition** says what the reviewer can observe to know the case is ready to reopen. “Review later” gives the reviewer no such signal. In this example either a passing or a failing trace reopens the case.

When the condition is met, reassess the evidence against the accepted rules and record a fresh decision. The candidate stays on Hold until that review. If the issue remains unresolved, update the issue, owner, action and condition. A new trace never grants automatic approval.

## Design contract

In design contract 1.1.0, find `release_record` in `contracts/design-system/pattern-contracts.json`. Combine `required_regions` with `decision_rules[decision].additional_required_regions`. Every record needs a summary, owner, evidence, gate status, decision and next action. Only Hold adds `unresolved_issue` and `reevaluation_condition`. When revisiting an older Hold, supply both before treating it as complete.

These rules apply to release decisions only. Generated-screen reviews and operational controls keep their own patterns. The contract checks cover the rules and the example above. The owner still judges whether the evidence is sufficient.
