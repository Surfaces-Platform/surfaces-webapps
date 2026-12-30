import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildContract, validateContract } from "../validate-design-contract.mjs";

const source = "contracts/design-system/";
const published = "apps/surfaces-web/public/design-system/";
const tokens = published + "tokens/";
const css = tokens + "surfaces.css";
const brand = tokens + "surfaces.tokens.json";
const product = tokens + "surfaces.product.tokens.json";
const icons = "packages/ui/src/icons/index.ts";
const read = path => readFileSync(path, "utf8");

// Alter a single input in memory, so negative tests never edit a developer's checkout.
function changed(file, edit) {
  const original = read(file);
  const updated = edit(original);
  assert.notEqual(updated, original);
  return path => path === file ? updated : read(path);
}

function jsonChange(file, edit) {
  return changed(file, text => {
    const data = JSON.parse(text);
    edit(data);
    return JSON.stringify(data, null, 2) + "\n";
  });
}

test("the complete release is reproducible, including both copies of each file", () => {
  validateContract();
  const outputs = buildContract();
  assert.equal(outputs.length, 5);
  const hashes = new Set(outputs.map(({ content }) => JSON.parse(content).contractHash));
  assert.equal(hashes.size, 1);
  assert.match([...hashes][0], /^sha256-[0-9a-f]{64}$/);
});

for (const file of [brand, product, css]) {
  test(file + " changes invalidate the release even when the parsed values are unchanged", () => {
    const readChanged = changed(file, text => text + "\n");
    assert.throws(() => validateContract(readChanged), /stale/);
    assert.notEqual(JSON.parse(buildContract(readChanged)[0].content).contractHash,
      JSON.parse(read(source + "manifest.json")).contractHash);
  });
}

test("swapping two valid URLs cannot pass a named manifest check", () => {
  assert.throws(() => buildContract(jsonChange(source + "manifest.json", ({ requiredArtifacts: a }) => {
    [a.patternContracts, a.componentContracts] = [a.componentContracts, a.patternContracts];
  })), /artifact mapping/);
});

test("tampering with the adapter or only the public copy fails", () => {
  for (const dir of [source, published]) {
    assert.throws(() => validateContract(jsonChange(dir + "visual-token-adapter.json", data => {
      data.css_custom_properties[0].role = "unknown";
    })), /visual-token-adapter.json is stale/);
  }
});

test("a changed icon policy or invalid shared export blocks generation", () => {
  assert.throws(() => buildContract(jsonChange("contracts/surfaces.web.contract.json", data => {
    data.surfaces.find(s => s.id === "surfaces-web").icons.allowedSources = ["lucide-react"];
  })), /icon policy/);
  assert.throws(() => buildContract(changed(icons, text => text.replace("Bars3Icon", "ImaginaryIcon"))), /Invalid Heroicons export/);
  assert.throws(() => validateContract(changed(icons, text => text.replace("CheckCircleIcon,", ""))), /stale/);
});

test("missing, circular, incorrectly mapped and invalid font aliases block generation", () => {
  for (const [before, after, error] of [
    ["--sp-ui-bg:", "--unknown:", /Missing CSS property/],
    ["--sp-ui-bg: var(--sp-color-ivory)", "--sp-ui-bg: var(--sp-ui-bg)", /Circular CSS alias/],
    ["--sp-ui-bg: var(--sp-color-ivory)", "--sp-ui-bg: var(--sp-color-paper)", /differs from surface.canvas/],
    ["SFMono-Regular", "JetBrains Mono", /Font mismatch/],
  ]) {
    assert.throws(() => buildContract(changed(css, text => text.replace(before, after))), error);
  }
});

test("product release, focus and brand drift block generation", () => {
  assert.throws(() => buildContract(jsonChange(product, data => { data.metadata.version = "99.0.0"; })), /release mismatch/);
  assert.throws(() => buildContract(jsonChange(product, data => {
    data.theme.light.focus.ring = data.theme.light.focus.accent;
  })), /Ink focus/);
  assert.throws(() => buildContract(jsonChange(brand, data => { data.color.brand.ink.$value = "#111111"; })), /Brand CSS/);
});

test("review evidence, scope and outcome semantics survive regeneration", () => {
  for (const field of ["owner", "rationale", "next_step"]) {
    assert.throws(() => buildContract(jsonChange(source + "pattern-contracts.json", ({ patterns }) => {
      const record = patterns.find(item => item.id === "review_record");
      record.required_regions = record.required_regions.filter(key => key !== field);
    })), new RegExp(field));
  }
  assert.throws(() => buildContract(jsonChange(source + "pattern-contracts.json", ({ patterns }) => {
    patterns.find(item => item.id === "approval_path").required_regions.push("audit");
  })), /operational/);
  assert.throws(() => buildContract(jsonChange(source + "component-contracts.json", ({ components }) => {
    components.find(item => item.id === "review_tag").required_states.push("passed");
  })), /overlap/);
  assert.throws(() => buildContract(jsonChange(source + "accessibility-policy.json", data => {
    data.layoutChecks = ["desktop"];
  })), /390px/);
});

test("generation rejects incomplete or misplaced release rules", () => {
  function invalid(edit, error) {
    const input = jsonChange(source + "pattern-contracts.json", ({ patterns }) => {
      edit(patterns.find(item => item.id === "release_record"), patterns);
    });
    assert.throws(() => buildContract(input), error);
  }

  for (const field of ["owner", "next_action"]) {
    invalid(record => {
      record.required_regions = record.required_regions.filter(key => key !== field);
    }, new RegExp(field));
  }
  invalid(record => { delete record.decision_rules.Hold; }, /Invalid release decisions/);
  invalid(record => { record.decision_rules.Review = {}; }, /Invalid release decisions/);
  invalid(record => { record.decision_rules.Hold.meaning = " "; }, /Hold requires a meaning/);
  for (const field of ["unresolved_issue", "reevaluation_condition"]) {
    invalid(record => { record.required_regions.push(field); }, /outside Hold/);
    invalid(record => {
      const hold = record.decision_rules.Hold;
      hold.additional_required_regions = hold.additional_required_regions.filter(key => key !== field);
    }, /Hold has incorrect/);
    for (const decision of ["Advance", "Reject"]) {
      invalid(record => { record.decision_rules[decision].additional_required_regions.push(field); },
        new RegExp(decision + " has incorrect"));
    }
  }
  for (const id of ["review_record", "approval_path", "control_surface"]) {
    invalid((record, patterns) => {
      patterns.find(item => item.id === id).decision_rules = record.decision_rules;
    }, /cannot define release decisions/);
  }
});

test("the documented Hold requires an issue and reevaluation condition, unlike Advance and Reject", () => {
  const { patterns } = JSON.parse(read(published + "pattern-contracts.json"));
  const release = patterns.find(item => item.id === "release_record");
  const example = read("docs/specs/release-decisions.md").match(/```json\s+([\s\S]*?)```/);
  assert(example, "Missing release decision example");
  const hold = JSON.parse(example[1]);

  function check(record) {
    assert(Object.hasOwn(release.decision_rules, record.decision), "Unknown decision");
    const rule = release.decision_rules[record.decision];
    for (const key of [...release.required_regions, ...rule.additional_required_regions]) {
      assert(typeof record[key] === "string" && record[key].trim(), "Missing " + key);
    }
  }

  assert.equal(hold.decision, "Hold");
  check(hold);
  for (const field of ["owner", "next_action", "unresolved_issue", "reevaluation_condition"]) {
    const incomplete = { ...hold };
    delete incomplete[field];
    assert.throws(() => check(incomplete), new RegExp(field));
    assert.throws(() => check({ ...hold, [field]: "  " }), new RegExp(field));
  }
  assert.throws(() => check({ ...hold, decision: "Review" }), /Unknown decision/);
  const common = Object.fromEntries(release.required_regions.map(key => [key, hold[key]]));
  check({ ...common, decision: "Advance", gate_status: "passed",
    evidence: "Focus visible on build 42.", next_action: "Proceed." });
  check({ ...common, decision: "Reject", gate_status: "failed",
    evidence: "No focus ring on build 42.", next_action: "Restore the ring." });
});

test("component references and published product dimensions must agree", () => {
  assert.throws(() => buildContract(jsonChange(source + "component-contracts.json", data => {
    data.components.find(item => item.id === "media_card").tokens = "component.unknown";
  })), /component.proofMediaCard/);
  assert.throws(() => buildContract(jsonChange(product, data => {
    data.component.button.radius.$value = "22px";
  })), /Button radius mismatch/);
});
