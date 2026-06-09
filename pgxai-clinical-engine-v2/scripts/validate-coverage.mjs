import fs from "node:fs";
import path from "node:path";
const root = process.cwd();
const dataDir = path.join(root, "lib/pgx-engine/data");
const read = (p) => JSON.parse(fs.readFileSync(path.join(dataDir, p), "utf8"));
const drugs = read("drugs.json").drugs;
const pgx = [...read("generated/clinpgx_pgx_rules.generated.json").rules, ...read("rules/pgx_rules.json").rules];
const combined = read("rules/combined_rules.json").rules;
const clinical = read("rules/clinical_safety_rules.json").rules;
const contraindication = read("rules/contraindication_rules.json").rules;
const errors = [];
const warnings = [];
for (const drug of drugs) {
  for (const [gene, weight] of Object.entries(drug.pathways)) {
    if (gene === "other" || weight < 0.2) continue;
    const explicit = pgx.some((rule) => rule.drug === drug.id && JSON.stringify(rule.conditions).includes(gene));
    if (!explicit && ["CYP2D6", "CYP2C19", "CYP2B6"].includes(gene)) warnings.push(`${drug.id}: no explicit PGx rule for ${gene} despite weight ${weight}; pathway fallback will handle lower-confidence scoring.`);
  }
}
for (const expected of ["phenoconversion_cyp2d6_strong_inhibitor_v1", "safety_bupropion_seizure_history_hard_stop_v1", "combined_sertraline_cyp2c19_pm_cyp2b6_poor_v1"]) {
  const exists = [...pgx, ...combined, ...clinical, ...contraindication, ...read("rules/phenoconversion_rules.json").rules].some((rule) => rule.rule_id === expected);
  if (!exists) errors.push(`Missing required rule ${expected}`);
}
for (const drug of ["citalopram", "escitalopram", "sertraline", "amitriptyline", "nortriptyline", "venlafaxine", "bupropion"]) {
  if (!drugs.some((item) => item.id === drug)) errors.push(`Missing desired drug ${drug}`);
}
if (!pgx.some((rule) => rule.generatedFrom === "clinpgx")) errors.push("No generated ClinPGx PGx rules are loaded for coverage validation.");
if (!clinical.some((rule) => rule.rule_id.includes("qt_risk"))) errors.push("No QT risk safety rules found.");
if (!clinical.some((rule) => rule.rule_id.includes("bleeding"))) errors.push("No bleeding risk safety rules found.");
if (!contraindication.some((rule) => rule.rule_id.includes("maoi"))) errors.push("No MAOI contraindication rules found.");
if (errors.length) {
  console.error(`Coverage validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
console.log(`Coverage validation passed for ${drugs.length} drugs with ${pgx.filter((rule) => rule.generatedFrom === "clinpgx").length} generated ClinPGx-backed PGx rules.`);
for (const warning of warnings.slice(0, 12)) console.log(`Coverage note: ${warning}`);
if (warnings.length > 12) console.log(`Coverage note: ${warnings.length - 12} additional fallback-only combinations intentionally use lower-confidence pathway modeling.`);
