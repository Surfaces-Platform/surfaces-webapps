import assert from "node:assert/strict";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { designSystem, digest } from "./lib/design-system.mjs";

const source = "contracts/design-system/";
const published = "apps/surfaces-web/public/design-system/";
const base = "https://surfaces.systems/design-system";
const files = {
  manifest: "manifest.json",
  visualTokenAdapter: "visual-token-adapter.json",
  componentContracts: "component-contracts.json",
  patternContracts: "pattern-contracts.json",
  accessibilityPolicy: "accessibility-policy.json",
};
const readFile = file => fs.readFileSync(file, "utf8");

function includesAll(list, required, context) {
  for (const item of required) assert(Array.isArray(list) && list.includes(item), context + " requires " + item);
}

function byId(items) {
  const records = Object.fromEntries(items.map(item => [item.id, item]));
  assert.equal(Object.keys(records).length, items.length, "Duplicate record ID");
  return records;
}

const holdRegions = ["unresolved_issue", "reevaluation_condition"];

function validateReleaseRules({ required_regions: regions, decision_rules: rules }) {
  includesAll(regions, ["summary", "owner", "evidence", "gate_status", "decision", "next_action"], "Release record");
  assert.deepEqual(Object.keys(rules ?? {}).sort(), ["Advance", "Hold", "Reject"], "Invalid release decisions");
  for (const [decision, rule] of Object.entries(rules)) {
    assert(typeof rule?.meaning === "string" && rule.meaning.trim(), decision + " requires a meaning");
    assert.deepEqual(rule.additional_required_regions, decision === "Hold" ? holdRegions : [],
      decision + " has incorrect additional required regions");
  }
}

function validateRules({ componentContracts, patternContracts, accessibilityPolicy: policy }) {
  const components = byId(componentContracts.components);
  includesAll(Object.keys(components), ["action_button", "media_card", "review_tag", "question_row",
    "focus", "evidence_table", "status_badge"], "Component coverage");
  for (const item of componentContracts.components) {
    assert(item.required_evidence?.length && item.purpose && item.label, "Incomplete component " + item.id);
  }
  assert.equal(components.action_button.tokens, "component.button");
  assert.equal(components.media_card.tokens, "component.proofMediaCard");
  includesAll(components.action_button.required_states, ["ready", "hover", "focus-visible", "disabled"], "Button");
  includesAll(components.evidence_table.required_evidence, ["row headers", "column headers"], "Evidence table");
  const review = components.review_tag;
  const outcome = components.status_badge;
  assert.equal(review.scope, "review");
  assert.equal(outcome.scope, "evaluation");
  includesAll(review.required_states, ["visible", "review", "proof"], "Review tag");
  includesAll(outcome.required_states, ["passed", "failed", "unproven", "out-of-scope"], "Evaluation");
  assert(!review.required_states.some(state => outcome.required_states.includes(state)), "Review and evaluation states overlap");

  const patterns = byId(patternContracts.patterns);
  const scopes = { review_record: "generated_screen", approval_path: "generated_screen",
    release_record: "release", control_surface: "operations" };
  for (const [id, scope] of Object.entries(scopes)) assert.equal(patterns[id]?.scope, scope, id + " scope");
  for (const { scope, required_regions: regions, id, decision_rules } of patternContracts.patterns) {
    assert(id === "release_record" || decision_rules === undefined, id + " cannot define release decisions");
    for (const key of holdRegions) assert(!regions.includes(key), id + " requires " + key + " outside Hold");
    if (scope === "generated_screen") {
      includesAll(regions, ["owner", "rationale"], id);
      assert(!regions.some(key => ["audit", "gate_status", "rollback"].includes(key)), id + " contains operational requirements");
    }
  }
  includesAll(patterns.review_record.required_regions, ["screen", "source", "behavior", "question", "next_step"], "Review record");
  validateReleaseRules(patterns.release_record);
  includesAll(patterns.control_surface.required_regions, ["audit", "rollback"], "Control surface");
  assert.deepEqual(policy.focus, { ring: "focus.ring", boundary: "border.strong", supportingAccent: "focus.accent", accentOnly: false });
  includesAll(policy.layoutChecks, ["desktop", "390px"], "Viewport evidence");
  includesAll(policy.requiredEvidence, ["keyboard navigation", "focus-visible state", "accessible names for controls",
    "status text not conveyed by color alone", "responsive text and table behavior"], "Accessibility");
  const ratios = policy.contrastTargets;
  assert(Object.values(ratios).every(Number.isFinite), "Contrast targets must be numbers");
  assert(ratios.normalTextMinRatio >= 4.5 && ratios.largeTextMinRatio >= 3 && ratios.nonTextMinRatio >= 3,
    "Contrast targets below the reference minimum");
}

// Preserve v1 ordering and exclude the output hash from its own input.
function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.keys(value).sort().filter(key => key !== "contractHash")
      .map(key => [key, canonical(value[key])]));
  }
  return value;
}

export function buildContract(read = readFile) {
  const { release, adapter } = designSystem(read);
  const payloads = {};
  for (const [key, file] of Object.entries(files)) {
    const header = { contractId: "surfaces.design-contract.v1", version: "1.1.0", sourceUri: base + "/" + file };
    if (key === "visualTokenAdapter") {
      payloads[key] = { ...header, artifact: "visual-token-adapter", ...adapter };
    } else {
      const data = JSON.parse(read(source + file));
      for (const [name, expected] of Object.entries(header)) assert.equal(data[name], expected, file + " " + name);
      if (key !== "manifest") assert.equal(data.artifact, file.slice(0, -5), file + " artifact");
      payloads[key] = data;
    }
  }
  const { manifest } = payloads;
  assert.equal(manifest.canonicalUrl, base);
  assert.deepEqual(manifest.requiredArtifacts, Object.fromEntries(
    Object.entries(files).map(([key, file]) => [key, "/design-system/" + file])), "Incorrect manifest artifact mapping");
  manifest.designSystem = release;
  validateRules(payloads);
  const input = Object.entries(files).map(([key, file]) => [file, canonical(payloads[key])]);
  const hash = digest(JSON.stringify(input));
  return Object.entries(files).map(([key, file]) => {
    const content = JSON.stringify({ ...payloads[key], contractHash: hash }, null, 2) + "\n";
    return { file, content };
  });
}

export function validateContract(read = readFile) {
  for (const { file, content } of buildContract(read)) {
    for (const dir of [source, published]) {
      if (read(dir + file) !== content) {
        throw new Error(dir + file + " is stale. Review the inputs and run pnpm generate:design-contract.");
      }
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === "--write") {
      const outputs = buildContract();
      for (const dir of [source, published]) {
        for (const { file, content } of outputs) fs.writeFileSync(dir + file, content);
      }
    }
    validateContract();
    const { contractId, version, contractHash } = JSON.parse(readFile(source + files.manifest));
    console.log("[design-contract]", contractId + "@" + version, contractHash);
  } catch (error) {
    console.error("[design-contract]", error.message);
    process.exitCode = 1;
  }
}
