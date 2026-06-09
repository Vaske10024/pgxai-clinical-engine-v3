import fs from "node:fs";
import path from "node:path";
import { generatedDir, reportsDir, dataDir, importedGeneratedDir } from "./config.mjs";
import { readJson, writeJson, ensureDir } from "./cache.mjs";
import { resolveImportedRuleConflicts, ruleConflictKeys } from "./resolve-rule-conflicts.mjs";

const today = new Date().toISOString().slice(0, 10);
const now = new Date().toISOString();
const impactsFile = path.join(generatedDir, "clinpgx_gene_drug_impacts.generated.json");
const impactsPayload = fs.existsSync(impactsFile) ? readJson(impactsFile) : { records: [] };
const impacts = impactsPayload.records ?? [];
const evidencePolicy = readJson(path.join(dataDir, "curation/evidence-policy.json"));
const drugs = readJson(path.join(dataDir, "drugs.json")).drugs;
const genes = readJson(path.join(dataDir, "genes.json")).genes;
const localPgx = readJson(path.join(dataDir, "rules/pgx_rules.json")).rules;
const localCombined = readJson(path.join(dataDir, "rules/combined_rules.json")).rules;
const drugIds = new Set(drugs.map((drug) => drug.id));
const geneIds = new Set(genes.map((gene) => gene.gene));

const sourceInfo = {
  guideline_high: { source_id: "clinpgx_guideline_high", name: "ClinPGx / CPIC-style high-confidence guideline annotation import", source_type: "guideline", evidence_tier: "guideline_high" },
  guideline_moderate: { source_id: "clinpgx_guideline_moderate", name: "ClinPGx / CPIC-style moderate-confidence guideline annotation import", source_type: "guideline", evidence_tier: "guideline_moderate" },
  label: { source_id: "clinpgx_label", name: "ClinPGx / PharmGKB drug label annotation import", source_type: "regulatory_label", evidence_tier: "label" },
  clinical_annotation: { source_id: "clinpgx_clinical_annotation", name: "ClinPGx / PharmGKB clinical annotation import", source_type: "clinical_annotation", evidence_tier: "clinical_annotation" },
  pathway: { source_id: "clinpgx_pathway", name: "ClinPGx / PharmGKB pathway annotation import", source_type: "pathway", evidence_tier: "pathway" },
  unknown: { source_id: "clinpgx_unknown", name: "ClinPGx / PharmGKB uncategorized import", source_type: "imported_reference", evidence_tier: "limited" }
};

function evidenceLevel(tier) {
  if (tier === "guideline_high" || tier === "label") return "high";
  if (tier === "guideline_moderate" || tier === "clinical_annotation") return "moderate";
  return "low";
}

function sourceIdFor(tier) {
  return (sourceInfo[tier] ?? sourceInfo.unknown).source_id;
}

function expectedEffect(direction) {
  return {
    higher_exposure: "higher exposure",
    lower_exposure: "lower exposure",
    altered_metabolite_balance: "altered metabolite balance",
    uncertain: "uncertain PGx effect",
    no_major_action: "no major modeled action"
  }[direction] ?? "uncertain PGx effect";
}

function mechanismText(gene, mechanism) {
  return {
    reduced_clearance: `reduced ${gene}-mediated clearance`,
    increased_clearance: `increased ${gene}-mediated clearance`,
    altered_metabolite_balance: `altered ${gene}-associated metabolite balance`,
    altered_activation: `altered ${gene}-associated activation pathway`,
    uncertain: `${gene} PGx association with uncertain mechanism`
  }[mechanism] ?? `${gene} PGx association with uncertain mechanism`;
}

function riskType(direction) {
  return {
    higher_exposure: "toxicity_exposure",
    lower_exposure: "efficacy_exposure",
    altered_metabolite_balance: "metabolite_balance",
    uncertain: "pgx_uncertainty",
    no_major_action: "pgx_context"
  }[direction] ?? "pgx_uncertainty";
}

function ruleIdFor(impact) {
  const base = `clinpgx_${impact.drugId}_${impact.gene.toLowerCase()}_${impact.phenotype}_${impact.sourceEvidenceLevel}_${impact.sourceId}`;
  return base.replace(/[^a-zA-Z0-9_]+/g, "_").replace(/_+/g, "_").toLowerCase().slice(0, 150);
}

function scorePolicyFor(impact) {
  const direction = evidencePolicy.impactMagnitudeToScore?.[impact.impactDirection] ? impact.impactDirection : "uncertain";
  const magnitude = evidencePolicy.impactMagnitudeToScore?.[direction]?.[impact.impactMagnitude] ? impact.impactMagnitude : "unknown";
  const policy = evidencePolicy.impactMagnitudeToScore[direction][magnitude];
  return { direction, magnitude, policy };
}

function buildRule(impact) {
  const { direction, magnitude, policy } = scorePolicyFor(impact);
  const sourceId = sourceIdFor(impact.sourceEvidenceLevel);
  const confidenceDelta = evidencePolicy.confidenceDeltas?.[impact.sourceEvidenceLevel] ?? 0;
  const clinicalSafetyDelta = evidencePolicy.clinicalSafetyDeltaByImpact?.[direction] ?? 0;
  const reviewSuffix = impact.requiresHumanReview ? " This generated rule requires human review before use outside educational testing." : "";
  return {
    rule_id: ruleIdFor(impact),
    layer: "pgx",
    drug: impact.drugId,
    conditions: { all: [{ gene: impact.gene, phenotype: impact.phenotype, phenotypeType: "functional" }] },
    effect: {
      metabolismFitDelta: policy.metabolismFitDelta,
      exposureRiskDelta: policy.exposureRiskDelta,
      efficacyRiskDelta: policy.efficacyRiskDelta,
      interactionRiskDelta: 0,
      clinicalSafetyDelta,
      evidenceConfidenceDelta: confidenceDelta
    },
    recommendation: {
      bucketImpact: policy.bucketImpact,
      action: "pgx_review",
      patientText: `${impact.gene} ${impact.phenotype} metabolizer status contributed a source-backed PGx review signal for ${impact.drugName} in this educational prototype.${reviewSuffix}`,
      clinicianText: `${impact.recommendationText || `${mechanismText(impact.gene, impact.mechanism)} is modeled as ${expectedEffect(direction)} for ${impact.drugName}.`} Converted through PGxAI scoring policy; numeric deltas are app-specific, not direct ClinPGx recommendations.`
    },
    evidence: {
      level: evidenceLevel(impact.sourceEvidenceLevel),
      source_id: sourceId,
      source_version: impact.sourceVersion || `imported-${today}`,
      confidence: impact.confidence
    },
    explainability: {
      mechanism: mechanismText(impact.gene, impact.mechanism),
      expectedEffect: expectedEffect(direction),
      riskType: riskType(direction)
    },
    generatedFrom: "clinpgx",
    sourceObjectId: impact.sourceId,
    sourceObjectType: impact.sourceObjectType,
    sourceObjectName: impact.sourceName,
    sourceObjectUrl: impact.sourceUrl,
    sourceEvidenceLevel: impact.sourceEvidenceLevel,
    sourceImpactMagnitude: magnitude,
    sourceImpactDirection: direction,
    requiresHumanReview: Boolean(impact.requiresHumanReview),
    reviewNotes: impact.reviewNotes ?? [],
    last_reviewed: today
  };
}

function localSupersededByGenerated(localRules, generatedRules) {
  const generatedKeys = new Map();
  for (const rule of generatedRules) {
    for (const key of ruleConflictKeys(rule)) generatedKeys.set(key, rule.rule_id);
  }
  const superseded = [];
  for (const rule of localRules) {
    if (rule.layer !== "pgx") continue;
    for (const key of ruleConflictKeys(rule)) {
      const generated = generatedKeys.get(key);
      if (generated && (rule.evidence?.source_id === "local_demo_rulebase_v2" || rule.rule_id.startsWith("pgx_"))) {
        superseded.push({ localRuleId: rule.rule_id, generatedRuleId: generated, key, policy: "clinpgx_guideline_or_source_backed_rule_wins_over_local_demo" });
        break;
      }
    }
  }
  return superseded;
}

const draftRules = impacts.filter((impact) => drugIds.has(impact.drugId) && geneIds.has(impact.gene)).map(buildRule);
const resolved = resolveImportedRuleConflicts(draftRules);
const generatedRules = resolved.rules;
const superseded = localSupersededByGenerated([...localPgx, ...localCombined], generatedRules);

for (const item of superseded) {
  const generated = generatedRules.find((rule) => rule.rule_id === item.generatedRuleId);
  if (generated) generated.supersedesLocalRuleIds = [...new Set([...(generated.supersedesLocalRuleIds ?? []), item.localRuleId])];
}

const rulesPayload = {
  version: "generated-1",
  generatedAt: now,
  rules: generatedRules
};
writeJson(path.join(generatedDir, "clinpgx_pgx_rules.generated.json"), rulesPayload);
writeJson(path.join(importedGeneratedDir, "clinpgx_pgx_rules.generated.json"), rulesPayload);

const usedTiers = [...new Set(generatedRules.map((rule) => rule.sourceEvidenceLevel ?? "unknown"))];
const sourcesPayload = {
  version: "generated-1",
  generatedAt: now,
  sources: usedTiers.map((tier) => {
    const info = sourceInfo[tier] ?? sourceInfo.unknown;
    return {
      source_id: info.source_id,
      name: info.name,
      organization: "ClinPGx / CPIC / PharmGKB",
      source_type: info.source_type,
      version: `imported-${today}`,
      evidence_tier: info.evidence_tier,
      last_reviewed: today,
      url: "https://api.pharmgkb.org",
      notes: "Imported from structured ClinPGx / PharmGKB style source data and converted through PGxAI scoring policy. Score deltas are app-specific."
    };
  }).sort((a, b) => a.source_id.localeCompare(b.source_id))
};
writeJson(path.join(generatedDir, "clinpgx_sources.generated.json"), sourcesPayload);
writeJson(path.join(importedGeneratedDir, "clinpgx_sources.generated.json"), sourcesPayload);

ensureDir(reportsDir);
const byDrugGenePhenotype = new Map();
for (const rule of generatedRules) {
  const cond = rule.conditions.all.find((item) => item.gene);
  const key = `${rule.drug}|${cond?.gene}|${cond?.phenotype}`;
  byDrugGenePhenotype.set(key, rule);
}
const coverageLines = ["# Antidepressant ClinPGx coverage", "", `Generated: ${now}`, "", "Drug | CYP2D6 | CYP2C19 | CYP2B6", "--- | --- | --- | ---"];
for (const drug of drugs) {
  const cells = ["CYP2D6", "CYP2C19", "CYP2B6"].map((gene) => {
    const phenotypes = ["poor", "intermediate", "rapid", "ultrarapid"].filter((phenotype) => byDrugGenePhenotype.has(`${drug.id}|${gene}|${phenotype}`));
    return phenotypes.length ? phenotypes.join(", ") : (drug.pathways[gene] ? "pathway fallback" : "-");
  });
  coverageLines.push(`${drug.id} | ${cells.join(" | ")}`);
}
fs.writeFileSync(path.join(reportsDir, "antidepressant-coverage.md"), `${coverageLines.join("\n")}\n`);

const reviewLines = ["# ClinPGx generated rules requiring review", "", `Generated: ${now}`, ""];
const needsReview = generatedRules.filter((rule) => rule.requiresHumanReview);
reviewLines.push(`Rules requiring review: ${needsReview.length}`);
reviewLines.push("");
if (!needsReview.length) reviewLines.push("No generated rules require review in this import run.");
for (const rule of needsReview) reviewLines.push(`- ${rule.rule_id}: ${(rule.reviewNotes ?? []).join("; ") || "Marked by conflict policy."}`);
fs.writeFileSync(path.join(reportsDir, "requires-review.md"), `${reviewLines.join("\n")}\n`);

const diffLines = ["# Generated rule diff", "", `Generated: ${now}`, "", `Generated imported PGx rules: ${generatedRules.length}`, `Imported duplicates suppressed: ${resolved.suppressed.length}`, `Local fallback PGx rules superseded at runtime: ${superseded.length}`, ""];
if (superseded.length) diffLines.push("## Superseded local fallback rules", "");
for (const item of superseded) diffLines.push(`- ${item.localRuleId} -> ${item.generatedRuleId} (${item.key})`);
if (resolved.suppressed.length) diffLines.push("", "## Suppressed imported duplicates", "");
for (const item of resolved.suppressed) diffLines.push(`- ${item.suppressedRuleId} suppressed by ${item.keptRuleId} (${item.reason})`);
fs.writeFileSync(path.join(reportsDir, "generated-rule-diff.md"), `${diffLines.join("\n")}\n`);

const summaryLines = [
  "# ClinPGx import summary",
  "",
  `Generated: ${now}`,
  "",
  `Normalized impacts read: ${impacts.length}`,
  `Generated engine rules: ${generatedRules.length}`,
  `Generated sources: ${sourcesPayload.sources.length}`,
  `Rules requiring review: ${needsReview.length}`,
  `Local fallback rules superseded: ${superseded.length}`,
  "",
  "Generated numeric score deltas come from PGxAI evidence-policy.json and are not direct ClinPGx numeric recommendations."
];
fs.writeFileSync(path.join(reportsDir, "import-summary.md"), `${summaryLines.join("\n")}\n`);

console.log(`[clinpgx] generated ${generatedRules.length} rule(s), ${sourcesPayload.sources.length} source record(s).`);
console.log(`[clinpgx] local fallback superseded at runtime: ${superseded.length}.`);
