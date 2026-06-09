import path from "node:path";
import { readCache, readJson, writeJson, ensureDir } from "./cache.mjs";
import { generatedDir, importedGeneratedDir, normalizedDir, reportsDir } from "./config.mjs";
import { normalizeRaw } from "./normalization-utils.mjs";

const categories = [
  ["guidelineAnnotations", "guideline_annotation", "guideline_moderate", "guideline_impacts.json"],
  ["labelAnnotations", "drug_label", "label", "label_impacts.json"],
  ["clinicalAnnotations", "clinical_annotation", "clinical_annotation", "clinical_annotation_impacts.json"],
  ["pathways", "pathway", "pathway", "pathway_impacts.json"]
];

const allImpacts = [];
const allSkipped = [];
const counts = {};
for (const [cacheKey, sourceObjectType, sourceEvidenceLevel, outputFile] of categories) {
  const result = normalizeRaw(readCache(cacheKey) ?? { data: [] }, { sourceObjectType, sourceEvidenceLevel });
  writeJson(path.join(normalizedDir, outputFile), result);
  counts[cacheKey] = { impacts: result.impacts.length, skipped: result.skipped.length };
  allImpacts.push(...result.impacts);
  allSkipped.push(...result.skipped.map((item) => ({ ...item, category: cacheKey })));
}

const byId = new Map();
for (const impact of allImpacts) {
  const key = `${impact.drugId}|${impact.gene}|${impact.phenotype}|${impact.sourceObjectType}|${impact.sourceId}`;
  if (!byId.has(key)) byId.set(key, impact);
}
const impacts = [...byId.values()].sort((a, b) => `${a.drugId}${a.gene}${a.phenotype}${a.sourceId}`.localeCompare(`${b.drugId}${b.gene}${b.phenotype}${b.sourceId}`));

const payload = {
  version: "generated-1",
  generatedAt: new Date().toISOString(),
  records: impacts,
  skipped: allSkipped
};
writeJson(path.join(generatedDir, "clinpgx_gene_drug_impacts.generated.json"), payload);
writeJson(path.join(normalizedDir, "gene_drug_impacts.json"), payload);
writeJson(path.join(importedGeneratedDir, "gene_drug_impacts.generated.json"), payload);

ensureDir(reportsDir);
const skippedLines = ["# ClinPGx skipped records", "", `Generated: ${payload.generatedAt}`, "", `Skipped records: ${allSkipped.length}`, ""];
if (!allSkipped.length) skippedLines.push("No records were skipped in the current import run.");
for (const item of allSkipped) skippedLines.push(`- ${item.category} ${item.sourceId || "unknown"}: ${item.reason}`);
await import("node:fs").then((fs) => fs.default.writeFileSync(path.join(reportsDir, "skipped-records.md"), `${skippedLines.join("\n")}\n`));

console.log(`[clinpgx] built ${impacts.length} normalized gene-drug impact(s); skipped ${allSkipped.length}.`);
console.log(`[clinpgx] category counts: ${JSON.stringify(counts)}`);
