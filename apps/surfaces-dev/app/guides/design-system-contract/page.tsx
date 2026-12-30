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
      title="Use Surfaces As The Active Design-System Source"
      summary="Agents and evaluators should resolve Surfaces design-system authority from surfaces.systems, then pass that source explicitly into evaluation or generation workflows."
      steps={[
        {
          title: 'Resolve the manifest.',
          detail: 'Start with the canonical manifest at surfaces.systems/design-system/manifest.json.'
        },
        {
          title: 'Load the required artifacts.',
          detail: 'Use the visual token adapter, component contracts, pattern contracts, and accessibility policy from the same origin.'
        },
        {
          title: 'Pass the source explicitly.',
          detail: 'Evaluation tools should receive the Surfaces source as an external design-system authority instead of relying on tool-owned defaults.'
        },
        {
          title: 'Attach contract evidence.',
          detail: 'Store contract id, version, source URI, hash, evaluator, run id, status, checkedAt, and fixture label with the reviewed work.'
        }
      ]}
      snippetTitle="Canonical URLs"
      snippet={contractSnippet}
      notes={[
        'surfaces.systems/design-system is the only canonical Surfaces design-system contract reference.',
        'surfaces.dev is a usage and discovery surface. It should link to the canonical source, not duplicate it.',
        'JudgmentKit evaluates active design-system sources; it should not be treated as a design-system authority.',
        'The contract hash is the compatibility signal for generated UI, evaluator runs, and SurfaceOps evidence records.'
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
