import fs from "node:fs";
import path from "node:path";
import { fetchClinPgxCategory } from "./fetch-common.mjs";
import { antidepressantDrugIds, apiBase, dataLicense, generatedDir, hasFlag, importDir, importedGeneratedDir, normalizedDir, rawDir, reportsDir } from "./config.mjs";
import { ensureDir, readJson, writeJson } from "./cache.mjs";

for (const dir of [rawDir, normalizedDir, importedGeneratedDir, generatedDir, reportsDir]) ensureDir(dir);
const useFixtures = hasFlag("--fixtures");
const categories = ["guidelineAnnotations", "clinicalAnnotations", "labelAnnotations", "pathways"];
const objectsImported = {
  guidelineAnnotations: 0,
  clinicalAnnotations: 0,
  labelAnnotations: 0,
  pathways: 0,
  chemicals: 0,
  genes: 0
};
const modes = {};
for (const category of categories) {
  const result = await fetchClinPgxCategory(category, { fixtures: useFixtures });
  objectsImported[category] = result.count;
  modes[category] = result.mode;
  console.log(`[clinpgx] ${category}: ${result.count} object(s) via ${result.mode}`);
}

await import("./build-gene-drug-impacts.mjs");
await import("./build-rules.mjs");

const rules = readJson(path.join(generatedDir, "clinpgx_pgx_rules.generated.json"), { rules: [] }).rules ?? [];
const impacts = readJson(path.join(generatedDir, "clinpgx_gene_drug_impacts.generated.json"), { records: [] }).records ?? [];
const needsReview = rules.filter((rule) => rule.requiresHumanReview).length;

const manifest = {
  source: "ClinPGx / PharmGKB / CPIC",
  syncedAt: new Date().toISOString(),
  apiBase,
  dataLicense,
  rateLimit: "respect public API limits",
  mode: Object.values(modes).every((mode) => String(mode).startsWith("fixture")) ? "fixtures" : "live-or-cache-with-fixture-fallback",
  fetchModes: modes,
  objectsImported,
  normalizedImpacts: impacts.length,
  generatedRules: rules.length,
  generatedRulesRequiringReview: needsReview,
  antidepressantDrugIds
};
writeJson(path.join(importDir, "manifest.json"), manifest);
fs.copyFileSync(path.join(importDir, "manifest.json"), path.join(importedGeneratedDir, "manifest.json"));

console.log(`[clinpgx] manifest written. Generated rules: ${rules.length}; requiring review: ${needsReview}.`);
