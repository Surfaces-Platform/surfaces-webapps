# Feature Plan

## Summary

Document how accepted rules and evidence lead to Advance, Hold or Reject for a release candidate. Make a Hold actionable by requiring an unresolved issue and an observable condition for another review alongside the owner and next action.

## Strategy alignment

The decision filter in `docs/strategy.md` asks when an agent's proposed change may proceed. A resolved violation stops the candidate. A gap in evidence or a contested rule keeps the candidate on Hold until the owner can reassess it.

## Contract impact

1. Contract definition

   Add `decision_rules` to `release_record` in design contract 1.1.0. Preserve the six common regions and add `unresolved_issue` and `reevaluation_condition` only for Hold. Keep the v1 artifact paths, Simple Slab release and generated-screen patterns unchanged.

2. Enforcement timing

   - Generation time — generators read `pattern-contracts.json` and combine the common regions with those for the selected decision. The contract generator validates the rules before writing the public files.
   - CI/CD time — `pnpm validate:design-contract` checks the rules and published copies. `pnpm test:design-contract` exercises the documented release example and invalid cases.
   - Runtime (edge) remains unchanged. The release owner assesses the evidence and decides whether the candidate can proceed.

3. Violation handling

   Fail generation and CI on invalid or misplaced rules. Fail the example check if a required field is missing or blank. Meeting the condition reopens the decision for review. Only a new Advance decision lets a held candidate proceed.

## Surface impact

- surfaces.systems publishes the revised contract and changelog.
- surfaces.dev explains the scope and gives a Hold example.
- surfaceops.ai and interfacectl remain unchanged.

## Non-goals

No homepage changes, gate automation, new deployment behavior or token updates.

## Acceptance criteria

- Explain all three outcomes using one accepted rule and one release candidate.
- Preserve the six shared fields for every decision, including owner and next action.
- Require a stated issue and reevaluation condition for Hold alone.
- Reject missing or blank required fields in the documented example.
- Reject unknown decisions and release rules on generated-screen or operational patterns.
- Regenerate all five files with one hash and identical public copies.

## Risks and drift checks

- A screen review could inherit release requirements. Test separation by pattern.
- A vague task could stand in for a trigger. Show a specific event separately from the next action and require both fields.
- A generator could publish inconsistent rules with a fresh hash. Validate the decision set and fields before generation.

## Implementation outline

Write the decision guide and example, add scoped rules and validation, update the public guidance, regenerate the contract and run the drift and website tests.
