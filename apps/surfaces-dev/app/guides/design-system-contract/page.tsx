import QuickStartSurfacePage, { NextContextLinks } from '../../_components/QuickStartSurfacePage';
import { ContextLinkCard } from '../../_components/DocsSurfaceShell';

const canonicalBase = 'https://surfaces.systems/design-system';

const contractSnippet = `# Canonical Surfaces design contract source
${canonicalBase}

# Required JSON artifacts
${canonicalBase}/manifest.json
${canonicalBase}/visual-token-adapter.json
${canonicalBase}/component-contracts.json
${canonicalBase}/pattern-contracts.json
${canonicalBase}/accessibility-policy.json`;

export default function DesignSystemContractGuidePage() {
  return (
    <QuickStartSurfacePage
      activeTab="generation"
      contextLabel="Design Contract Source"
      title="Review a screen with the Surfaces design contract"
      summary="Use the public Surfaces Web contract to check generated screens against the same tokens, icons and review criteria as the reference site."
      steps={[
        {
          title: 'Resolve the manifest.',
          detail: 'Read version for the contract format and designSystem.version for the Simple Slab token release. Keep both with your review.'
        },
        {
          title: 'Load the required artifacts.',
          detail: 'Fetch requiredArtifacts and designSystem.resources from the same origin. Verify the resource hashes and the shared contractHash before reusing evidence.'
        },
        {
          title: 'Choose the review scope.',
          detail: 'Show the screen, source, behavior, rationale, owner, open question and next step. Apply extra release or operational checks only in those workflows.'
        },
        {
          title: 'Attach contract evidence.',
          detail: 'Record the source URI, contract ID, hash, evaluator, run ID, outcome, date and example. Include keyboard, contrast, desktop and 390 px layout evidence.'
        }
      ]}
      snippetTitle="Canonical URLs"
      snippet={contractSnippet}
      notes={[
        'Use the CSS variables and shared Heroicons exports listed in the adapter. Ink defines the focus ring. Proof Cyan can support a visible label or structure.',
        'Review tags describe progress. Record pass or failure separately as an evaluation outcome.',
        'For a release record, use Advance when the candidate satisfies the accepted rules, Reject for a clear violation and Hold when the case is unresolved. On Hold, name the issue, owner, next action and reevaluation condition. For example, rerun the keyboard check and reopen review when the trace for this build is attached.',
        'A changed hash means the inputs changed. Recheck the screen before reusing a previous decision. A matching hash alone cannot establish accessibility.'
      ]}
      referenceCards={[
        {
          href: canonicalBase,
          label: 'Open canonical Surfaces design system',
          description: 'Human reference and JSON artifacts for the active Surfaces design contract.',
          eyebrow: 'Canonical source',
          external: true
        },
        {
          href: `${canonicalBase}/manifest.json`,
          label: 'Open manifest JSON',
          description: 'Machine-readable entrypoint for agents and evaluators.',
          eyebrow: 'Machine entrypoint',
          external: true
        }
      ]}
      actions={
        <div className="space-y-3">
          <ContextLinkCard
            href="/generation"
            eyebrow="Related"
            label="Generation Quick Start"
            description="Prepare local agent input before UI generation."
          />
          <NextContextLinks
            left={{ href: '/integration', label: 'Integration Quick Start' }}
            right={{ href: '/runtime', label: 'Runtime Quick Start' }}
          />
        </div>
      }
    />
  );
}
