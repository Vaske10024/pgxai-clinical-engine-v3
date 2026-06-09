import type { ActivatedRule, DrugDefinition, EngineRule, Gene, GenePhenotypeResult, MissingDataImpact, PathwayAssessment, ScoreBreakdown, Severity } from "../types";
import { phenotypeActivity } from "./activityScore";
import { sourceById } from "./ruleLoader";

export const evidenceWeight: Record<string, number> = {
  guideline_high: 1,
  guideline_moderate: 0.8,
  label: 0.75,
  clinical_annotation: 0.65,
  pathway: 0.35,
  pharmgkb_annotation: 0.65,
  pk_study: 0.55,
  mechanistic: 0.35,
  local_demo: 0.15,
  limited: 0.25
};

const riskBurden = { low: 2, moderate: 8, high: 18 } as const;
const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));
const round2 = (value: number) => Math.round(value * 100) / 100;

export function evidenceWeightForRule(rule: EngineRule): number {
  const tier = sourceById[rule.evidence.source_id]?.evidence_tier ?? "local_demo";
  if (rule.layer === "clinical_safety" || rule.layer === "contraindication") return Math.max(evidenceWeight[tier] ?? 0.15, rule.effect.hardStop ? 1 : 0.55);
  if (rule.layer === "preference") return 0.4;
  return evidenceWeight[tier] ?? 0.15;
}

export function severityForRule(rule: EngineRule): Severity {
  if (rule.effect.hardStop || rule.effect.bucketOverride === "avoid" || rule.recommendation.bucketImpact === "avoid") return "critical";
  if (rule.recommendation.bucketImpact === "clinical_review_required" || rule.recommendation.bucketImpact === "consider_alternative") return "warning";
  if (rule.recommendation.bucketImpact === "use_with_caution" || rule.recommendation.bucketImpact === "reasonable_with_monitoring") return "caution";
  return "info";
}

function firstConditionGene(rule: EngineRule) {
  return rule.affected_gene ?? rule.conditions.all?.find((condition) => condition.gene)?.gene ?? rule.conditions.any?.find((condition) => condition.gene)?.gene;
}

export function activatedRuleFrom(rule: EngineRule, drug: DrugDefinition): ActivatedRule {
  const weight = evidenceWeightForRule(rule);
  const sourceBackedPrefix = rule.generatedFrom === "clinpgx" ? "Source-backed PGx rule: " : "";
  const reviewSuffix = rule.requiresHumanReview ? " Requires clinician review before use beyond this educational prototype." : "";
  return {
    id: rule.rule_id,
    ruleId: rule.rule_id,
    layer: rule.layer,
    title: rule.rule_id.replaceAll("_", " "),
    drugId: drug.id,
    drugName: drug.name,
    gene: firstConditionGene(rule),
    severity: severityForRule(rule),
    evidenceLevel: rule.evidence.level === "high" ? "high" : rule.evidence.level === "moderate" ? "moderate" : "low",
    sourceId: rule.evidence.source_id,
    sourceCategory: sourceById[rule.evidence.source_id]?.source_type ?? rule.evidence.source_id,
    explanation: `${sourceBackedPrefix}${rule.recommendation.patientText}${reviewSuffix}`,
    recommendationText: rule.recommendation.clinicianText || rule.recommendation.patientText,
    bucketImpact: rule.recommendation.bucketImpact,
    scoreDeltas: rule.effect,
    evidenceWeight: weight,
    mechanism: rule.explainability.mechanism,
    expectedEffect: rule.explainability.expectedEffect,
    generatedFrom: rule.generatedFrom,
    sourceObjectId: rule.sourceObjectId,
    sourceObjectType: rule.sourceObjectType,
    requiresHumanReview: rule.requiresHumanReview,
    supersedesLocalRuleIds: rule.supersedesLocalRuleIds
  };
}

export function assessPathway(drug: DrugDefinition, phenotypes: Record<string, GenePhenotypeResult>): PathwayAssessment {
  let effectiveClearance = 0;
  const missingGenes: Gene[] = [];
  const modeledGenes: Gene[] = [];
  const notes: string[] = [];

  for (const [rawGene, weight] of Object.entries(drug.pathways)) {
    const gene = rawGene as Gene;
    if (gene === "other") {
      effectiveClearance += weight;
      continue;
    }
    const result = phenotypes[gene];
    if (!result || result.phenotype === "unknown" || result.phenotype === "indeterminate") {
      missingGenes.push(gene);
      effectiveClearance += weight; // assume normal for point estimate, penalize confidence separately
      notes.push(`${gene} is missing/unknown; normal activity was assumed only for the pathway point estimate.`);
      continue;
    }
    const activity = phenotypeActivity[result.phenotype] ?? 1;
    effectiveClearance += weight * activity;
    modeledGenes.push(gene);
    notes.push(`${gene} ${result.phenotype} contributes weight ${weight}.`);
  }
  const safeClearance = Math.max(0.1, effectiveClearance);
  return { effectiveClearance: round2(safeClearance), exposureIndex: round2(1 / safeClearance), missingGenes, modeledGenes, notes };
}

export function initialScoreForDrug(drug: DrugDefinition, phenotypes: Record<string, GenePhenotypeResult>): { scores: ScoreBreakdown; pathwayAssessment: PathwayAssessment } {
  const pathwayAssessment = assessPathway(drug, phenotypes);
  const clearanceDelta = Math.abs(Math.log2(Math.max(0.15, pathwayAssessment.effectiveClearance)));
  const metabolismFit = clamp(84 - clearanceDelta * 28);
  const exposureRisk = clamp(12 + Math.max(0, pathwayAssessment.exposureIndex - 1) * 48 + riskBurden[drug.flags.qt] * 0.15 + riskBurden[drug.flags.overdoseToxicity] * 0.12);
  const efficacyRisk = clamp(10 + Math.max(0, pathwayAssessment.effectiveClearance - 1.15) * 55);
  const interactionRisk = clamp(10 + riskBurden[drug.flags.bleeding] * 0.3 + (drug.pathways.CYP2D6 ? 4 : 0) + (drug.pathways.CYP3A4 ? 3 : 0));
  const safetyBurden =
    riskBurden[drug.flags.qt] * 0.9 +
    riskBurden[drug.flags.seizure] * 0.8 +
    riskBurden[drug.flags.overdoseToxicity] * 0.9 +
    riskBurden[drug.flags.anticholinergic] * 0.7 +
    (drug.flags.hepaticCaution ? 3 : 0) +
    (drug.flags.renalCaution ? 3 : 0);
  const clinicalSafety = clamp(96 - safetyBurden);
  const preferenceBurden = riskBurden[drug.flags.sedation] * 0.35 + riskBurden[drug.flags.weightGain] * 0.35 + riskBurden[drug.flags.sexualSideEffects] * 0.35 + riskBurden[drug.flags.nausea] * 0.2;
  const preferenceFit = clamp(86 - preferenceBurden);

  return {
    pathwayAssessment,
    scores: {
      finalScore: 0,
      confidenceScore: 0,
      metabolismFit,
      exposureRisk,
      efficacyRisk,
      interactionRisk,
      clinicalSafety,
      preferenceFit,
      evidenceConfidence: clamp(drug.evidenceConfidenceBase),
      missingDataPenalty: 0
    }
  };
}

export function applyActivatedRule(scores: ScoreBreakdown, rule: ActivatedRule): void {
  const w = rule.evidenceWeight;
  const clinicalWeight = rule.layer === "clinical_safety" || rule.layer === "contraindication" ? Math.max(w, 0.75) : w;
  scores.metabolismFit += (rule.scoreDeltas.metabolismFitDelta ?? 0) * w;
  scores.exposureRisk += (rule.scoreDeltas.exposureRiskDelta ?? 0) * w;
  scores.efficacyRisk += (rule.scoreDeltas.efficacyRiskDelta ?? 0) * w;
  scores.interactionRisk += (rule.scoreDeltas.interactionRiskDelta ?? 0) * clinicalWeight;
  scores.clinicalSafety += (rule.scoreDeltas.clinicalSafetyDelta ?? 0) * clinicalWeight;
  scores.preferenceFit += (rule.scoreDeltas.preferenceFitDelta ?? 0) * w;
  scores.evidenceConfidence += rule.scoreDeltas.evidenceConfidenceDelta ?? 0;
  scores.missingDataPenalty += rule.scoreDeltas.missingDataPenaltyDelta ?? 0;
}

export function applyMissingData(scores: ScoreBreakdown, missing: MissingDataImpact[]): void {
  const penalty = missing.reduce((sum, item) => sum + item.confidencePenalty, 0);
  scores.missingDataPenalty += penalty;
  scores.evidenceConfidence -= penalty * 0.55;
}

export function finalizeScores(scores: ScoreBreakdown): ScoreBreakdown {
  const metabolismFit = clamp(scores.metabolismFit);
  const exposureRisk = clamp(scores.exposureRisk);
  const efficacyRisk = clamp(scores.efficacyRisk);
  const interactionRisk = clamp(scores.interactionRisk);
  const clinicalSafety = clamp(scores.clinicalSafety);
  const preferenceFit = clamp(scores.preferenceFit);
  const evidenceConfidence = clamp(scores.evidenceConfidence);
  const missingDataPenalty = clamp(scores.missingDataPenalty);
  const finalScore = clamp(
    0.3 * metabolismFit +
      0.18 * (100 - exposureRisk) +
      0.14 * (100 - efficacyRisk) +
      0.14 * (100 - interactionRisk) +
      0.12 * clinicalSafety +
      0.07 * preferenceFit +
      0.05 * evidenceConfidence -
      missingDataPenalty
  );
  const confidenceScore = clamp(evidenceConfidence - missingDataPenalty + (clinicalSafety < 45 ? -8 : 0));
  return { finalScore, confidenceScore, metabolismFit, exposureRisk, efficacyRisk, interactionRisk, clinicalSafety, preferenceFit, evidenceConfidence, missingDataPenalty };
}
