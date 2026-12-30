import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const repoRoot = process.cwd();
const contractRoot = path.join(repoRoot, "contracts", "design-system");
const publicRoot = path.join(
  repoRoot,
  "apps",
  "surfaces-web",
  "public",
  "design-system",
);

const contractId = "surfaces.design-contract.v1";
const version = "1.0.0";
const canonicalBase = "https://surfaces.systems/design-system";
const requiredFiles = [
  "manifest.json",
  "visual-token-adapter.json",
  "component-contracts.json",
  "pattern-contracts.json",
  "accessibility-policy.json",
];

function fail(message) {
  console.error(`[design-contract] ${message}`);
  process.exitCode = 1;
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    fail(`Invalid or missing JSON: ${path.relative(repoRoot, filePath)} (${error.message})`);
    return null;
  }
}

function stripContractHash(value) {
  if (Array.isArray(value)) {
    return value.map(stripContractHash);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([key]) => key !== "contractHash")
        .map(([key, nested]) => [key, stripContractHash(nested)]),
    );
  }

  return value;
}

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }

  return value;
}

function stableJson(value) {
  return JSON.stringify(canonicalize(value));
}

const sourcePayloads = new Map();

for (const fileName of requiredFiles) {
  const sourcePath = path.join(contractRoot, fileName);
  const publicPath = path.join(publicRoot, fileName);
  const sourcePayload = readJson(sourcePath);
  const publicPayload = readJson(publicPath);

  if (!sourcePayload || !publicPayload) continue;

  sourcePayloads.set(fileName, sourcePayload);

  if (stableJson(sourcePayload) !== stableJson(publicPayload)) {
    fail(`Published file differs from source: ${fileName}`);
  }

  if (sourcePayload.contractId !== contractId) {
    fail(`${fileName} has contractId ${sourcePayload.contractId}; expected ${contractId}`);
  }

  if (sourcePayload.version !== version) {
    fail(`${fileName} has version ${sourcePayload.version}; expected ${version}`);
  }

  const expectedSourceUri = `${canonicalBase}/${fileName}`;
  if (sourcePayload.sourceUri !== expectedSourceUri) {
    fail(`${fileName} has sourceUri ${sourcePayload.sourceUri}; expected ${expectedSourceUri}`);
  }
}

const hashInput = requiredFiles.map((fileName) => [
  fileName,
  canonicalize(stripContractHash(sourcePayloads.get(fileName))),
]);
const contractHash = `sha256-${crypto
  .createHash("sha256")
  .update(stableJson(hashInput))
  .digest("hex")}`;

for (const fileName of requiredFiles) {
  const payload = sourcePayloads.get(fileName);
  if (!payload) continue;

  if (payload.contractHash !== contractHash) {
    fail(`${fileName} has contractHash ${payload.contractHash}; expected ${contractHash}`);
  }
}

const manifest = sourcePayloads.get("manifest.json");
if (manifest) {
  for (const fileName of requiredFiles) {
    const referenced = Object.values(manifest.requiredArtifacts ?? {}).includes(
      `/design-system/${fileName}`,
    );
    if (!referenced) {
      fail(`manifest.json does not reference /design-system/${fileName}`);
    }
  }
}

if (!process.exitCode) {
  console.log(`[design-contract] ${contractId}@${version} ${contractHash}`);
}
