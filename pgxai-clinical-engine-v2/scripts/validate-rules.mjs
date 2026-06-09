import fs from "node:fs";
import path from "node:path";
const root = process.cwd();
const dataDir = path.join(root, "lib/pgx-engine/data");
const read = (p) => JSON.parse(fs.readFileSync(path.join(dataDir, p), "utf8"));
const readOptional = (p, fallback) => {
  const file = path.join(dataDir, p);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : fallback;
};
const drugs = read("drugs.json").drugs;
const genes = read("genes.json").genes;
const sources = [...read("sources.json").sources, ...(readOptional("generated/clinpgx_sources.generated.json", { sources: [] }).sources ?? [])];
const drugIds = new Set(drugs.map((d) => d.id));
const drugClasses = new Set(drugs.map((d) => d.drugClass));
const geneIds = new Set(genes.map((g) => g.gene));
const sourceIds = new Set(sources.map((s) => s.source_id));
const validPhenotypes = new Set(read("genes.json").phenotypes);
const validBuckets = new Set(["preferred","reasonable","reasonable_with_monitoring","use_with_caution","clinical_review_required","consider_alternative","avoid","insufficient_information"]);
const ruleFiles = ["rules/pgx_rules.json","generated/clinpgx_pgx_rules.generated.json","rules/combined_rules.json","rules/phenoconversion_rules.json","rules/clinical_safety_rules.json","rules/preference_rules.json","rules/contraindication_rules.json"];
const answerQuality = read("rules/answer_quality_rules.json").rules;
const errors = [];
const seen = new Set();
function checkCond(cond, ruleId) {
  if (!cond || typeof cond !== "object") return;
  if (cond.gene && !geneIds.has(cond.gene)) errors.push(`${ruleId}: unknown condition gene ${cond.gene}`);
  for (const ph of cond.phenotypeIn ?? []) if (!validPhenotypes.has(ph)) errors.push(`${ruleId}: invalid phenotype ${ph}`);
  if (cond.phenotype && !validPhenotypes.has(cond.phenotype)) errors.push(`${ruleId}: invalid phenotype ${cond.phenotype}`);
  for (const child of cond.anyOf ?? []) checkCond(child, ruleId);
  for (const child of cond.allOf ?? []) checkCond(child, ruleId);
}
function checkDelta(rule, key) {
  const value = rule.effect?.[key];
  if (value === undefined) return;
  if (typeof value !== "number" || value < -100 || value > 100) errors.push(`${rule.rule_id}: ${key} must be between -100 and 100`);
}
let count = 0;
for (const file of ruleFiles) {
  const rules = read(file).rules ?? [];
  for (const rule of rules) {
    count += 1;
    if (!rule.rule_id) errors.push(`${file}: missing rule_id`);
    if (seen.has(rule.rule_id)) errors.push(`${rule.rule_id}: duplicate rule_id`);
    seen.add(rule.rule_id);
    if (rule.drug && !drugIds.has(rule.drug)) errors.push(`${rule.rule_id}: unknown drug ${rule.drug}`);
    if (rule.drug_class && !drugClasses.has(rule.drug_class)) errors.push(`${rule.rule_id}: unknown drug_class ${rule.drug_class}`);
    if (rule.affected_gene && !geneIds.has(rule.affected_gene)) errors.push(`${rule.rule_id}: unknown affected_gene ${rule.affected_gene}`);
    if (!rule.evidence?.source_id || !sourceIds.has(rule.evidence.source_id)) errors.push(`${rule.rule_id}: unknown or missing source_id ${rule.evidence?.source_id}`);
    if ((rule.evidence?.level === "high" || rule.evidence?.source_id?.startsWith("cpic") || rule.generatedFrom === "clinpgx") && !rule.evidence?.source_version) errors.push(`${rule.rule_id}: high/guideline/generated rule missing source_version`);
    if (!rule.recommendation?.patientText || !rule.recommendation?.clinicianText) errors.push(`${rule.rule_id}: missing patientText or clinicianText`);
    if (rule.recommendation?.bucketImpact && !validBuckets.has(rule.recommendation.bucketImpact)) errors.push(`${rule.rule_id}: invalid bucketImpact ${rule.recommendation.bucketImpact}`);
    if (rule.effect?.bucketOverride && !validBuckets.has(rule.effect.bucketOverride)) errors.push(`${rule.rule_id}: invalid bucketOverride ${rule.effect.bucketOverride}`);
    if (rule.effect?.hardStop && !rule.recommendation?.patientText) errors.push(`${rule.rule_id}: hard-stop rule missing explanation`);
    if (rule.generatedFrom === "clinpgx" && !rule.sourceObjectId) errors.push(`${rule.rule_id}: generated rule missing sourceObjectId`);
    for (const key of ["metabolismFitDelta","exposureRiskDelta","efficacyRiskDelta","interactionRiskDelta","clinicalSafetyDelta","preferenceFitDelta","evidenceConfidenceDelta","missingDataPenaltyDelta"]) checkDelta(rule, key);
    for (const cond of rule.conditions?.all ?? []) checkCond(cond, rule.rule_id);
    for (const cond of rule.conditions?.any ?? []) checkCond(cond, rule.rule_id);
  }
}
for (const rule of answerQuality) {
  if (!rule.rule_id || !rule.forbiddenText || !rule.replacementText) errors.push(`answer quality rule invalid: ${JSON.stringify(rule)}`);
  if (seen.has(rule.rule_id)) errors.push(`${rule.rule_id}: duplicate with scoring rule`);
  seen.add(rule.rule_id);
}
if (errors.length) {
  console.error(`Rule validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`Rule validation passed: ${count} scoring rules + ${answerQuality.length} answer-quality rules, ${drugs.length} drugs, ${sources.length} sources.`);
