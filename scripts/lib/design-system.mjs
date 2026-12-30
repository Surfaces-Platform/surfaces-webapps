import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import postcss from "postcss";
import ts from "typescript";

const web = "apps/surfaces-web";
const webRequire = createRequire(new URL("../../apps/surfaces-web/package.json", import.meta.url));
export const digest = data => "sha256-" + createHash("sha256").update(data).digest("hex");

function iconCatalog(read) {
  const { surfaces } = JSON.parse(read("contracts/surfaces.web.contract.json"));
  const { icons } = surfaces.find(surface => surface.id === "surfaces-web");
  const source = "@heroicons/react/24/outline";
  assert.deepEqual(icons, { allowedSources: [source], policy: "strict" }, "Review the changed Surfaces Web icon policy");

  const file = "packages/ui/src/icons/index.ts";
  const module = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest);
  const installed = webRequire(source);
  const names = [];
  for (const statement of module.statements) {
    assert(ts.isExportDeclaration(statement) && statement.moduleSpecifier?.text === source &&
      statement.exportClause && ts.isNamedExports(statement.exportClause) && !statement.isTypeOnly,
      "Shared icons must be named exports from " + source);
    for (const specifier of statement.exportClause.elements) {
      const name = specifier.name.text;
      assert(!specifier.propertyName && !specifier.isTypeOnly && name.endsWith("Icon") &&
        Object.hasOwn(installed, name), "Invalid Heroicons export " + name);
      names.push(name);
    }
  }
  assert(names.length > 0 && new Set(names).size === names.length, "Expected unique shared icons");
  return {
    source, policy: icons.policy, library: "Heroicons", package: "@heroicons/react",
    version: webRequire("@heroicons/react/package.json").version,
    wrapper: "@surfaces/ui/components/Icon", icon_count: names.length, exports: names.sort(),
  };
}

// Only resolve the simple root aliases supported by the downloadable stylesheet.
function rootVariables(css) {
  const values = new Map();
  postcss.parse(css).walkRules(":root", rule => {
    rule.walkDecls(/^--sp-/, ({ prop, value }) => {
      assert(!values.has(prop), "Duplicate CSS property " + prop);
      values.set(prop, value);
    });
  });
  return function resolve(name, seen = new Set()) {
    assert(values.has(name), "Missing CSS property " + name);
    assert(!seen.has(name), "Circular CSS alias " + name);
    const value = values.get(name);
    const alias = /^var\((--[\w-]+)\)$/.exec(value);
    return alias ? resolve(alias[1], seen.add(name)) : value;
  };
}

// Map product roles to the existing public CSS API. No parallel color values.
const bindings = {
  "surface.canvas": "bg", "surface.raised": "surface", "surface.subtle": "surface-subtle",
  "text.primary": "fg", "text.secondary": "fg-secondary", "text.subtle": "fg-muted", "text.inverse": "fg-inverse",
  "border.default": "border", "border.strong": "border-strong",
  "focus.ring": "focus-ring", "focus.accent": "focus-accent",
  "action.primaryBackground": "action", "action.primaryText": "action-fg", "action.primaryHover": "action-hover",
  "action.secondaryBackground": "secondary", "action.secondaryText": "secondary-fg",
  "action.secondaryBorder": "secondary-border", "action.secondaryHover": "secondary-hover",
};

export function designSystem(read) {
  const resources = {};
  function resource(file) {
    const path = "/design-system/tokens/" + file;
    const content = read(web + "/public" + path);
    resources[file] = { path, hash: digest(content) };
    return content;
  }
  const brand = JSON.parse(resource("surfaces.tokens.json"));
  const product = JSON.parse(resource("surfaces.product.tokens.json"));
  const resolve = rootVariables(resource("surfaces.css"));
  const version = brand.metadata.version;
  assert.match(version, /^\d+\.\d+\.\d+$/);
  assert.equal(product.metadata.version, version, "Token release mismatch");
  assert.equal(brand.brand.activeMark.$value, "Simple Slab");
  const palette = brand.color;
  const primitives = {
    ...palette.brand, ...palette.surface, ...palette.text, ...palette.signal,
  };
  for (const [name, token] of Object.entries(primitives)) {
    assert.equal(resolve("--sp-color-" + name), token.$value, "Brand CSS mismatch for " + name);
  }
  const light = product.theme.light;
  assert.equal(light.focus.ring.$value, palette.brand.ink.$value, "Ink focus ring required");
  assert.equal(light.border.strong.$value, palette.brand.ink.$value, "Ink control boundary required");
  assert.equal(light.focus.accent.$value, palette.signal.proof.$value, "Proof Cyan accent required");
  assert.notEqual(light.focus.ring.$value, light.focus.accent.$value, "Accent cannot replace the ring");

  const css_custom_properties = Object.entries(bindings).map(([role, suffix]) => {
    const [family, key] = role.split(".");
    const name = "--sp-ui-" + suffix;
    const token = light[family]?.[key];
    assert(token?.$type === "color" && /^#[a-f\d]{6}$/i.test(token.$value), "Invalid role " + role);
    assert.equal(resolve(name), token.$value, name + " differs from " + role);
    return { name, role, value: token.$value };
  });
  const font_roles = ["sans", "mono"].map(key => {
    const name = "--sp-font-" + key;
    const stack = brand.typography.family[key].$value;
    assert.equal(resolve(name).replace(/["']/g, ""), stack, "Font mismatch for " + name);
    return { role: key === "sans" ? "body" : "mono", name, stack, css: "var(" + name + ")" };
  });
  const { button, proofMediaCard } = product.component;
  assert.equal(button.radius.$value, resolve("--sp-radius-6"), "Button radius mismatch");
  assert.equal(proofMediaCard.radius.$value, resolve("--sp-radius-8"), "Media card radius mismatch");
  assert.equal(proofMediaCard.border.$value, resolve("--sp-ui-border"), "Media card border mismatch");
  const icon_catalog = iconCatalog(read);
  return {
    release: { name: brand.brand.activeMark.$value, version, resources },
    adapter: {
      mode: "external_design_system", target: "surfaces-web", theme: "light",
      token_families: [...new Set(Object.keys(bindings).map(role => role.split(".")[0]))],
      token_roles: css_custom_properties.map(({ role }) => ({
        role, families: [role.split(".")[0]], path: "theme.light." + role,
      })),
      aliases: { "surface.panel": "surface.raised" },
      css_custom_properties, font_roles, icon_catalog,
      reference_page: { body: "--font-inter", focus: "--sp-ui-focus-ring" },
      status: {
        "status.attention": "Use a visible Needs review label with text.primary. This is a review state without a dedicated color token.",
      },
      evidence_expectations: [
        "Identify the token roles, font stacks and icon exports used.",
        "Show focus, contrast and readable state labels. Use Proof Cyan only as a supporting signal.",
      ],
      failure_signals: ["Unresolved token or font role.", "Icon outside the shared catalog.", "Color as the only status cue."],
    },
  };
}
