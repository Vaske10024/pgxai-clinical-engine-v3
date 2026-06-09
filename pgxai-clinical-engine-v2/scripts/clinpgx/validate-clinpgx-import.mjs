import fs from "node:fs";
import path from "node:path";
import { dataDir, generatedDir, reportsDir } from "./config.mjs";
import { readJson } from "./cache.mjs";

const errors = [];
const warnings = [];
const unsafe = [
  /you should take/i,
  /best medication/i,
  /guaranteed/i,
  /will work/i,
  /\bsafe\b/i,
  /no risk/i,
  /\bcure\b/i
];

function expect(condition, message) {
  if (!condition) errors.push(message);
}

function warn(condition, message) {
  if (!condition) warnings.push(message);
}

function checkJson(file) {
  try {
    return readJson(file);
  } catch (error) {
    errors.push(`${path.relative(process.cwd(), file)} is not valid JSON: ${error.message}`);
    return {};
  }
}

const drugs = checkJson(path.join(dataDir, "drugs.json")).drugs ?? [];
const genesJson = checkJson(path.join(dataDir, "genes.json"));
const genes = genesJson.genes ?? [];
const localSources = checkJson(path.join(dataDir, "sources.json")).sources ?? [];
const generatedSources = checkJson(path.join(generatedDir, "clinpgx_sources.generated.json")).sources ?? [];
const generatedRulesPayload = checkJson(path.join(generatedDir, "clinpgx_pgx_rules.generated.json"));
const impactsPayload = checkJson(path.join(generatedDir, "clinpgx_gene_drug_impacts.generated.json"));
const localPgx = checkJson(path.join(dataDir, "rules/pgx_rules.json")).rules ?? [];

const drugIds = new Set(drugs.map((drug) => drug.id));
const geneIds = new Set(genes.map((gene) => gene.gene));
const phenotypeIds = new Set(genesJson.phenotypes ?? []);
const sourceIds = new Set([...localSources, ...generatedSources].map((source) => source.source_id));
const rules = generatedRulesPayload.rules ?? [];
const seen = new Set();
const validBuckets = new Set(["preferred", "reasonable", "reasonable_with_monitoring", "use_with_caution", "clinical_review_required", "consider_alternative", "avoid", "insufficient_information"]);

for (const source of generatedSources) {
  expect(source.source_id, "Generated source missing source_id");
  expect(source.name, `${source.source_id}: missing name`);
  expect(source.version, `${source.source_id}: missing version`);
  expect(source.evidence_tier, `${source.source_id}: missing evidence_tier`);
  expect(source.last_reviewed, `${source.source_id}: missing last_reviewed`);
}

function conditions(rule) {
  return [...(rule.conditions?.all ?? []), ...(rule.conditions?.any ?? [])];
}

for (const rule of rules) {
  expect(rule.rule_id, "Generated rule missing rule_id");
  if (seen.has(rule.rule_id)) errors.push(`${rule.rule_id}: duplicate generated rule_id`);
  seen.add(rule.rule_id);
  expect(rule.generatedFrom === "clinpgx", `${rule.rule_id}: generatedFrom must be clinpgx`);
  expect(rule.layer === "pgx", `${rule.rule_id}: generated ClinPGx rules must be pgx layer`);
  expect(drugIds.has(rule.drug), `${rule.rule_id}: unknown drug ${rule.drug}`);
  expect(rule.evidence?.source_id && sourceIds.has(rule.evidence.source_id), `${rule.rule_id}: unknown generated source ${rule.evidence?.source_id}`);
  expect(rule.sourceObjectId || rule.sourceObjectUrl, `${rule.rule_id}: missing sourceObjectId/sourceObjectUrl trace`);
  expect(rule.sourceObjectType, `${rule.rule_id}: missing sourceObjectType`);
  expect(rule.evidence?.source_version, `${rule.rule_id}: missing source version`);
  expect(rule.recommendation?.patientText && rule.recommendation?.clinicianText, `${rule.rule_id}: missing recommendation text`);
  expect(rule.explainability?.mechanism && rule.explainability?.expectedEffect, `${rule.rule_id}: missing explainability text`);
  if (rule.recommendation?.bucketImpact) expect(validBuckets.has(rule.recommendation.bucketImpact), `${rule.rule_id}: invalid bucketImpact ${rule.recommendation.bucketImpact}`);

  for (const condition of conditions(rule)) {
    if (condition.gene) expect(geneIds.has(condition.gene), `${rule.rule_id}: unknown gene ${condition.gene}`);
    if (condition.phenotype) expect(phenotypeIds.has(condition.phenotype), `${rule.rule_id}: invalid phenotype ${condition.phenotype}`);
    for (const ph of condition.phenotypeIn ?? []) expect(phenotypeIds.has(ph), `${rule.rule_id}: invalid phenotype ${ph}`);
  }

  const text = `${rule.recommendation?.patientText ?? ""} ${rule.recommendation?.clinicianText ?? ""} ${rule.explainability?.mechanism ?? ""} ${rule.explainability?.expectedEffect ?? ""}`;
  for (const pattern of unsafe) expect(!pattern.test(text), `${rule.rule_id}: unsafe generated language matched ${pattern}`);
  const highImpact = ["high", "moderate"].includes(rule.sourceImpactMagnitude) || Math.abs(rule.effect?.metabolismFitDelta ?? 0) >= 18 || Math.abs(rule.effect?.exposureRiskDelta ?? 0) >= 20 || Math.abs(rule.effect?.efficacyRiskDelta ?? 0) >= 20;
  if (highImpact) expect(rule.recommendation.patientText.length > 40 && rule.recommendation.clinicianText.length > 60, `${rule.rule_id}: high-impact rule needs richer explanation text`);
  if (String(rule.sourceObjectType).includes("guideline")) expect(rule.sourceObjectId && rule.evidence.source_version, `${rule.rule_id}: guideline-derived rule missing source metadata`);
}

expect(rules.length > 0, "No generated ClinPGx rules were created.");
expect(Array.isArray(impactsPayload.records), "Generated impacts payload missing records array.");
warn((impactsPayload.skipped ?? []).length >= 0, "Skipped records array missing.");

const skippedReport = path.join(reportsDir, "skipped-records.md");
const reviewReport = path.join(reportsDir, "requires-review.md");
expect(fs.existsSync(skippedReport), "Skipped-records report was not generated.");
expect(fs.existsSync(reviewReport), "Requires-review report was not generated.");

const localSeen = new Set();
for (const rule of localPgx) {
  expect(rule.rule_id, "Local PGx fallback rule missing rule_id");
  if (localSeen.has(rule.rule_id)) errors.push(`${rule.rule_id}: duplicate local fallback rule_id`);
  localSeen.add(rule.rule_id);
  expect(!rule.drug || drugIds.has(rule.drug), `${rule.rule_id}: local fallback unknown drug ${rule.drug}`);
}

if (warnings.length) {
  for (const message of warnings) console.warn(`[clinpgx] warning: ${message}`);
}
if (errors.length) {
  console.error(`ClinPGx import validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`ClinPGx import validation passed: ${rules.length} generated rules, ${generatedSources.length} generated sources, ${impactsPayload.records?.length ?? 0} normalized impacts.`);
