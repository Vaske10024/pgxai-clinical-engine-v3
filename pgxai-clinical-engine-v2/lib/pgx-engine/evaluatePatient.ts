import { REQUIRED_DISCLAIMER } from "@/lib/constants";
import type { ActivatedRule, DrugDefinition, DrugScore, EvaluationReport, MissingDataImpact, PatientInput, PriorMedicationTrial, RecommendationBucket, RuleEffect, Severity, Warning } from "./types";
import { auditTrail, answerQualitySummary, sanitizeEducationalLanguage } from "./core/audit";
import { buildCounterfactuals } from "./core/counterfactuals";
import { findMissingData, missingDataForDrug } from "./core/missingData";
import { normalizePatientInput, normalizePatientMedications } from "./core/inputNormalizer";
import { applyPhenoconversion } from "./core/phenoconversion";
import { resolvePatientGenotypes } from "./core/genotypeResolver";
import { drugs, loadRules, sourceById } from "./core/ruleLoader";
import { matchingRules } from "./core/ruleMatcher";
import { activatedRuleFrom, applyActivatedRule, applyMissingData, finalizeScores, initialScoreForDrug } from "./core/scorer";
import { bucketFromScores } from "./core/safetyGate";
import { rankDrugScores } from "./core/ranker";
import { buildExplanationBlocks, buildSummaryExplanation, buildTopReasons } from "./core/explanationBuilder";
import { phenotypeLabel } from "./core/activityScore";

function warningFromRule(rule: ActivatedRule): Warning {
  return {
    id: `warning_${rule.ruleId}`,
    severity: rule.severity,
    message: rule.explanation,
    layer: rule.layer,
    drugId: rule.drugId,
    gene: rule.gene,
    ruleId: rule.ruleId
  };
}

function makeInternalRule(args: {
  id: string;
  layer: ActivatedRule["layer"];
  drug: DrugDefinition;
  title: string;
  severity: Severity;
  explanation: string;
  recommendationText: string;
  bucketImpact?: RecommendationBucket;
  scoreDeltas: RuleEffect;
}): ActivatedRule {
  return {
    id: args.id,
    ruleId: args.id,
    layer: args.layer,
    title: args.title,
    drugId: args.drug.id,
    drugName: args.drug.name,
    severity: args.severity,
    evidenceLevel: "demo",
    sourceId: "local_demo_rulebase_v2",
    sourceCategory: "local_heuristic",
    explanation: sanitizeEducationalLanguage(args.explanation),
    recommendationText: sanitizeEducationalLanguage(args.recommendationText),
    bucketImpact: args.bucketImpact,
    scoreDeltas: args.scoreDeltas,
    evidenceWeight: args.layer === "preference" ? 0.4 : 0.35
  };
}

function priorTrialRules(drug: DrugDefinition, trials: PriorMedicationTrial[]): ActivatedRule[] {
  return trials
    .filter((trial) => trial.drug === drug.id)
    .flatMap((trial) => {
      const rules: ActivatedRule[] = [];
      const adequate = (trial.durationWeeks ?? 0) >= 6 || (trial.maxDose ?? 0) > 0;
      if (trial.response === "good") {
        rules.push(makeInternalRule({
          id: `prior_good_response_${drug.id}`,
          layer: "prior_history",
          drug,
          title: "Prior good response",
          severity: "info",
          explanation: `Prior good response to ${drug.name} modestly improves confidence/preference unless safety issues are present.`,
          recommendationText: "Prior response is supportive context but does not override PGx or safety.",
          bucketImpact: "reasonable",
          scoreDeltas: { preferenceFitDelta: 10, evidenceConfidenceDelta: 3 }
        }));
      }
      if (trial.response === "none" && adequate) {
        rules.push(makeInternalRule({
          id: `prior_adequate_no_response_${drug.id}`,
          layer: "prior_history",
          drug,
          title: "Prior adequate no-response",
          severity: "caution",
          explanation: `Prior adequate no-response to ${drug.name} lowers efficacy fit for this drug in the prototype.`,
          recommendationText: "Prior adequate no-response should be reviewed before re-challenge.",
          bucketImpact: "reasonable_with_monitoring",
          scoreDeltas: { efficacyRiskDelta: 18, preferenceFitDelta: -8 }
        }));
      }
      if (trial.severeAdverseEvent || trial.adverseEffects.some((effect) => effect.toLowerCase().includes("severe"))) {
        rules.push(makeInternalRule({
          id: `prior_severe_adverse_event_${drug.id}`,
          layer: "prior_history",
          drug,
          title: "Prior severe adverse event",
          severity: "warning",
          explanation: `Prior severe adverse event reported for ${drug.name}; this creates a clinical-review-required flag.`,
          recommendationText: "Prior severe adverse reaction should be reviewed clinically before reuse.",
          bucketImpact: "clinical_review_required",
          scoreDeltas: { clinicalSafetyDelta: -35, preferenceFitDelta: -18 }
        }));
      }
      for (const effect of trial.adverseEffects) {
        const normalized = effect.toLowerCase();
        if (normalized.includes("sedation") && drug.flags.sedation !== "low") {
          rules.push(makeInternalRule({
            id: `prior_sedation_${drug.id}`,
            layer: "prior_history",
            drug,
            title: "Prior sedation adverse effect",
            severity: "caution",
            explanation: `${drug.name} has ${drug.flags.sedation} modeled sedation burden and prior sedation was reported.`,
            recommendationText: "Prior tolerability should be reviewed clinically.",
            bucketImpact: "reasonable_with_monitoring",
            scoreDeltas: { clinicalSafetyDelta: -8, preferenceFitDelta: -8 }
          }));
        }
        if (normalized.includes("sexual") && drug.flags.sexualSideEffects !== "low") {
          rules.push(makeInternalRule({
            id: `prior_sexual_side_effect_${drug.id}`,
            layer: "prior_history",
            drug,
            title: "Prior sexual adverse effect",
            severity: "caution",
            explanation: `${drug.name} has ${drug.flags.sexualSideEffects} modeled sexual-side-effect burden and prior sexual side effects were reported.`,
            recommendationText: "Prior tolerability should be reviewed clinically.",
            bucketImpact: "reasonable_with_monitoring",
            scoreDeltas: { preferenceFitDelta: -10 }
          }));
        }
      }
      return rules;
    });
}

function doseContextRules(drug: DrugDefinition, patient: PatientInput): ActivatedRule[] {
  const dose = patient.doseContext;
  if (!dose) return [];
  const rules: ActivatedRule[] = [];
  if (dose.doseRangePosition === "high" && (drug.flags.qt !== "low" || drug.flags.seizure !== "low" || drug.flags.overdoseToxicity !== "low")) {
    rules.push(makeInternalRule({
      id: `dose_high_safety_context_${drug.id}`,
      layer: "dose_context",
      drug,
      title: "High dose context",
      severity: "caution",
      explanation: `High dose-range context was entered; ${drug.name} safety and exposure interpretation is more conservative.`,
      recommendationText: "Dose-sensitive safety and exposure concerns require clinician review.",
      bucketImpact: "reasonable_with_monitoring",
      scoreDeltas: { exposureRiskDelta: 10, clinicalSafetyDelta: -8, missingDataPenaltyDelta: -1 }
    }));
  }
  if (dose.titrationSpeed === "fast" && (drug.flags.activation !== "low" || drug.flags.nausea !== "low")) {
    rules.push(makeInternalRule({
      id: `dose_fast_titration_${drug.id}`,
      layer: "dose_context",
      drug,
      title: "Fast titration context",
      severity: "info",
      explanation: `Fast titration was entered; tolerability uncertainty increases for ${drug.name}.`,
      recommendationText: "Titration speed affects tolerability interpretation but is not a stand-alone medication recommendation.",
      bucketImpact: "reasonable_with_monitoring",
      scoreDeltas: { exposureRiskDelta: 4, preferenceFitDelta: -4 }
    }));
  }
  return rules;
}

function sourceCategories(rules: ActivatedRule[], drug: DrugDefinition): string[] {
  const categories = new Set<string>();
  for (const sourceId of drug.primarySources) categories.add(sourceById[sourceId]?.source_type ?? sourceId);
  for (const rule of rules) categories.add(sourceById[rule.sourceId]?.source_type ?? rule.sourceCategory);
  return Array.from(categories);
}

function evidenceLevelFor(rules: ActivatedRule[], drug: DrugDefinition): "high" | "moderate" | "low" | "limited" | "demo" {
  if (rules.some((rule) => rule.evidenceLevel === "high") || drug.evidenceTier === "guideline_high") return "high";
  if (rules.some((rule) => rule.evidenceLevel === "moderate") || drug.evidenceTier === "guideline_moderate") return "moderate";
  if (drug.evidenceTier === "limited") return "limited";
  return "low";
}

function warningsForDrug(rules: ActivatedRule[], missing: MissingDataImpact[]): Warning[] {
  const ruleWarnings = rules.filter((rule) => rule.severity !== "info").map(warningFromRule);
  const missingWarnings = missing.filter((item) => item.severity !== "info").map((item) => ({
    id: item.id,
    severity: item.severity,
    message: item.message,
    layer: "missing_data" as const
  }));
  return [...ruleWarnings, ...missingWarnings];
}

export function evaluatePatient(input: PatientInput): EvaluationReport {
  const patient = normalizePatientInput(input);
  const medications = normalizePatientMedications(patient);
  const geneticPhenotypes = resolvePatientGenotypes(patient);
  const { functionalPhenotypes, events } = applyPhenoconversion(geneticPhenotypes, medications);
  const allMissing = findMissingData(patient, drugs, geneticPhenotypes);
  const rules = loadRules(["phenoconversion", "pgx", "combined", "clinical_safety", "preference", "contraindication"]);
  const activeRules: ActivatedRule[] = [];

  const drugResults: DrugScore[] = drugs.map((drug) => {
    const { scores: initialScores, pathwayAssessment } = initialScoreForDrug(drug, functionalPhenotypes);
    const drugMissing = missingDataForDrug(allMissing, drug.id);
    const missingFields = new Set(drugMissing.map((item) => item.missingField));
    const matchedRules = matchingRules(rules, { patient, drug, geneticPhenotypes, functionalPhenotypes, medications, missingFields });
    const activatedRules = matchedRules.map((rule) => activatedRuleFrom(rule, drug));
    const priorRules = priorTrialRules(drug, patient.priorTrials);
    const doseRules = doseContextRules(drug, patient);
    const allDrugRules = [...activatedRules, ...priorRules, ...doseRules];

    const workingScores = { ...initialScores };
    for (const rule of allDrugRules) applyActivatedRule(workingScores, rule);
    applyMissingData(workingScores, drugMissing);
    const finalScores = finalizeScores(workingScores);
    const bucket = bucketFromScores(finalScores, allDrugRules);
    const warnings = warningsForDrug(allDrugRules, drugMissing);
    const counterfactuals = buildCounterfactuals({ drug, rules: allDrugRules, missingData: drugMissing, geneticPhenotypes, functionalPhenotypes, warnings });
    const topReasons = buildTopReasons(drug, allDrugRules, drugMissing, finalScores, warnings);
    const summaryExplanation = buildSummaryExplanation(drug, bucket, topReasons);
    const explanation = buildExplanationBlocks({ drug, scores: finalScores, rules: allDrugRules, missingData: drugMissing, geneticPhenotypes, functionalPhenotypes, pathwayAssessment, warnings, counterfactuals });
    activeRules.push(...allDrugRules);

    const resultCore = {
      ...finalScores,
      rank: 0,
      drugId: drug.id,
      drugName: drug.name,
      drug,
      finalBucket: bucket,
      bucket,
      geneticPhenotypes,
      functionalPhenotypes,
      pathwayAssessment,
      rulesFired: allDrugRules,
      activatedRules: allDrugRules,
      warnings,
      missingData: drugMissing,
      explanation,
      summaryExplanation,
      topReasons,
      why: topReasons,
      counterfactuals,
      sourceCategories: sourceCategories(allDrugRules, drug),
      evidenceLevel: evidenceLevelFor(allDrugRules, drug),
      scores: finalScores
    } satisfies DrugScore;

    resultCore.explanation.push({ level: "audit", title: "Audit summary", items: auditTrail(patient, drug, resultCore, drugMissing, matchedRules) });
    return resultCore;
  });

  const results = rankDrugScores(drugResults);
  const dedupedActiveRules = Array.from(new Map(activeRules.map((rule) => [`${rule.ruleId}-${rule.drugId}`, rule])).values());
  const phenoconversionWarnings = events.map((event) => ({
    id: event.ruleId,
    affectedGene: event.affectedGene,
    medication: event.perpetrators.map((med) => med.canonical).join(", ") || "current medication",
    message: `${event.perpetrators.map((med) => med.canonical).join(", ") || "A current medication"} modeled as ${event.inhibitorStrength} inhibitor of ${event.affectedGene}.`,
    functionalEffect: `Genetic ${event.affectedGene}: ${phenotypeLabel(event.geneticPhenotype)}; functional ${event.affectedGene}: ${phenotypeLabel(event.functionalPhenotype)}.`,
    severity: event.geneticPhenotype !== event.functionalPhenotype ? "warning" as const : "info" as const
  }));

  const pgxFindings = [
    ...Object.values(geneticPhenotypes).map((item) => `${item.gene} ${item.diplotype ?? "not provided"} -> genetic ${phenotypeLabel(item.phenotype)}. ${item.interpretation}`),
    ...Object.keys(functionalPhenotypes).map((gene) => {
      const genetic = geneticPhenotypes[gene];
      const functional = functionalPhenotypes[gene];
      return `${gene} functional phenotype used for scoring: ${phenotypeLabel(functional.phenotype)}${genetic?.phenotype !== functional.phenotype ? ` (genetic was ${phenotypeLabel(genetic?.phenotype ?? "unknown")})` : ""}.`;
    }),
    `Medication list reviewed: ${patient.currentMedicationListKnown ? "yes" : "no"}.`,
    `Testing method: ${patient.testingMethod.replaceAll("_", " ")}.`,
    "SLC6A4 and HTR2A are not used for ranking in this prototype because clinical actionability is not modeled here."
  ];

  return {
    generatedAt: new Date().toISOString(),
    mode: patient.mode,
    disclaimer: REQUIRED_DISCLAIMER,
    patientContext: patient,
    normalizedMedications: medications,
    geneticPhenotypes,
    functionalPhenotypes,
    phenoconversionEvents: events,
    phenoconversionWarnings,
    clinicalSafetyWarnings: dedupedActiveRules.filter((rule) => rule.layer === "clinical_safety" || rule.layer === "contraindication"),
    missingDataWarnings: allMissing,
    activatedRules: dedupedActiveRules,
    pgxFindings: pgxFindings.map(sanitizeEducationalLanguage),
    results,
    answerQuality: answerQualitySummary()
  };
}
