// @vitest-environment jsdom
import React from "react";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { ReferencePageView } from "@/app/design-system/ReferenceShell";
import {
  approvalSteps, componentExamples, currentReference, evidenceRows, pages,
  productTokens, releaseRecordRows, resources, type ReferenceSlug,
} from "@/app/design-system/referenceContent";

function artifact(name: string) {
  return JSON.parse(readFileSync("public/design-system/" + name + ".json", "utf8"));
}

function render(slug: ReferenceSlug) {
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(<ReferencePageView page={pages[slug]} />);
  return root;
}

it("links the same release and semantic tokens as the public reference", () => {
  const { designSystem, requiredArtifacts, owner } = artifact("manifest");
  const adapter = artifact("visual-token-adapter");
  expect(owner).toBe(currentReference.owner);
  expect(currentReference.version).toBe("Version " + designSystem.version.split(".").slice(0, 2).join("."));
  const downloads = resources.map(resource => resource.href);
  expect(downloads).toContain(requiredArtifacts.manifest);
  for (const file of ["surfaces.css", "surfaces.tokens.json", "surfaces.product.tokens.json"]) {
    expect(downloads).toContain(designSystem.resources[file].path);
  }
  const shell = readFileSync("app/design-system/reference.module.css", "utf8");
  expect(shell).toContain("font-family: var(" + adapter.reference_page.body + ")");
  expect(shell).toContain("outline: 2px solid var(" + adapter.reference_page.focus + ")");
  const properties = adapter.css_custom_properties.map(({ name }: { name: string }) => name);
  for (const [, name] of productTokens) expect(properties).toContain(name);
  const roles = adapter.token_roles.map(({ role }: { role: string }) => role);
  for (const property of adapter.css_custom_properties) expect(roles).toContain(property.role);
  for (const target of Object.values(adapter.aliases)) expect(roles).toContain(target);
});

it("covers the reference components, review record and review path", () => {
  const { components } = artifact("component-contracts");
  const { patterns } = artifact("pattern-contracts");
  const labels = components.map(({ label }: { label: string }) => label);
  for (const { title } of componentExamples) expect(labels).toContain(title);
  const record = patterns.find(({ id }: { id: string }) => id === "review_record");
  expect(record.required_regions).toEqual(releaseRecordRows.map(([key]) => key.toLowerCase().replaceAll(" ", "_")));
  expect(patterns.find(({ id }: { id: string }) => id === "approval_path").steps).toEqual(approvalSteps);
  const page = render("patterns");
  for (const [key, value] of releaseRecordRows) {
    const field = Array.from(page.querySelectorAll("dt")).find(dt => dt.textContent === key);
    expect(field?.nextElementSibling?.textContent).toBe(value);
  }
});

it("renders scoped headers and visible text for every review and question row", () => {
  for (const section of ["patterns", "components"] as const) {
    const table = render(section).querySelector("table")!;
    expect(table.querySelectorAll('thead th[scope="col"]')).toHaveLength(3);
    const rows = Array.from(table.querySelectorAll("tbody tr"));
    expect(rows).toHaveLength(section === "patterns" ? evidenceRows.length : 2);
    for (const row of rows) {
      expect(row.querySelector('th[scope="row"]')?.textContent).toBeTruthy();
      expect(row.lastElementChild?.textContent).toMatch(/^(Visible|Review)$/);
    }
  }
});
