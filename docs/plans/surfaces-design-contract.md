# Feature Plan

## Summary
Make the Surfaces Web design contract describe Simple Slab, its public review examples and the website's strict icon policy. Generate a reproducible manifest and adapter from the versioned downloads and shared exports.

## Strategy alignment
A generator can identify the allowed visual choices, the owner of a proposed screen and what must remain visible before handoff. The decision filter can reject stale inputs and distinguish pending review from a failed evaluation.

## Contract impact
1. Contract definition

The pre-release v1 contract covers public pages and generated-screen review. Product roles resolve through the light theme and downloadable stylesheet. An action, screen or table carries the evidence appropriate to its context. Release and operational checks apply only to those workflows.

2. Enforcement timing

- Generation time — generators read the manifest, linked resources and scoped evidence rules. Consumers check versions and fingerprints before reusing results.
- CI/CD time — the Node validator rebuilds expected artifacts in memory and checks the committed source and public copies. Node regression tests and Vitest compare policy, reference examples and rendered semantics. The interface CLI keeps enforcing the web contract.
- Runtime (edge) remains unchanged.

3. Violation handling

Fail local and CI validation on invalid inputs or stale files. Correct the source before regenerating. Treat missing or stale evidence as unverified until reviewed again.

## Surface impact
- surfaces.systems publishes contract files and accessible examples.
- surfaces.dev documents consumption and evidence.
- surfaceops.ai and interfacectl require no implementation changes.

## Non-goals
No live enforcement, identity redesign, automatic accessibility certification or changes to other product policies.

## Acceptance criteria
- Resolve every published color role and both type stacks against CSS and JSON.
- Validate actual Heroicons exports and reject policy mismatches.
- Bind the independent contract and design-system versions to resource fingerprints.
- Require rationale, accountable ownership and next step for generated screens.
- Separate review labels from outcomes and require row headers in evidence examples.
- Test stale copies, bad links, invalid inputs and regeneration without modifying the checkout.
- Run the validator in local and CI validation and the pull request workflow.

## Risks and drift checks
- A fresh hash could conceal invalid semantics. Validate the inputs before writing.
- Reference examples can diverge. Compare the rendered examples and the contract in Vitest.
- A metadata check can overstate accessibility. Keep keyboard and viewport evidence explicit.

## Implementation outline
Resolve resources and icon policy, align scoped rules and public examples, then generate the files, update the guide and exercise failure cases in CI.

## Updating the contract

Edit the manifest metadata, component contracts, pattern contracts and accessibility policy in `contracts/design-system/`. Keep the contract format version independent of the Simple Slab release. Update the reference examples and changelog with changes to the public rules.

The token inputs are in `apps/surfaces-web/public/design-system/tokens/`. The web policy is in `contracts/surfaces.web.contract.json` and the shared export list is in `packages/ui/src/icons/index.ts`. Review any changed role mappings in `scripts/lib/design-system.mjs`. The adapter, manifest release details, hashes and public copies are generated.

Run these commands from the repository root with the locked dependencies installed.

```sh
pnpm generate:design-contract
pnpm validate:design-contract
pnpm test:design-contract
pnpm --filter surfaces-web test
```

Review the changes to both sets of JSON files before committing. Validation runs without writing files. Generation validates the upstream inputs first.

Each resource hash covers the exact UTF-8 file contents. To reproduce the v1 contract hash, use the ordered pairs of filename and JSON for manifest, visual token adapter, component contracts, pattern contracts and accessibility policy. Remove every `contractHash` property, sort object keys recursively, preserve array order and serialize with compact JSON. Represent the SHA-256 digest of the UTF-8 bytes as lowercase hex prefixed with `sha256-`.
