import type { ActivatedRule, CounterfactualExplanation, DrugDefinition, ExplanationBlock, GenePhenotypeResult, MissingDataImpact, PathwayAssessment, ScoreBreakdown, Warning } from "../types";
import { phenotypeLabel } from "./activityScore";
import { confidenceNarrative } from "./confidence";
import { sanitizeEducationalLanguage } from "./audit";

export function buildTopReasons(drug: DrugDefinition, rules: ActivatedRule[], missingData: MissingDataImpact[], scores: ScoreBreakdown, warnings: Warning[]): string[] {
  const reasons: string[] = [];
  const priorityRules = rules.filter((rule) => rule.severity === "critical" || rule.severity === "warning" || rule.layer === "pgx" || rule.layer === "combined");
  for (const rule of priorityRules.slice(0, 4)) reasons.push(rule.explanation);
  if (warnings.length) reasons.push(warnings[0]?.message ?? "Safety warning present.");
  if (missingData.length) reasons.push(`Confidence reduced by missing data: ${missingData.slice(0, 2).map((item) => item.missingField).join(", ")}.`);
  if (!reasons.length) reasons.push(`${drug.name} has a balanced modeled PGx/safety profile for the entered data.`);
  if (scores.confidenceScore < 55) reasons.push(confidenceNarrative(scores, missingData));
  return reasons.map(sanitizeEducationalLanguage).slice(0, 6);
}

export function buildSummaryExplanation(drug: DrugDefinition, bucket: string, topReasons: string[]): string {
  const reasonText = topReasons.slice(0, 2).join(" ");
  return sanitizeEducationalLanguage(`${drug.name} is ranked as ${bucket.replaceAll("_", " ")} in this educational prototype. ${reasonText}`);
}

export function buildExplanationBlocks(args: {
  drug: DrugDefinition;
  scores: ScoreBreakdown;
  rules: ActivatedRule[];
  missingData: MissingDataImpact[];
  geneticPhenotypes: Record<string, GenePhenotypeResult>;
  functionalPhenotypes: Record<string, GenePhenotypeResult>;
  pathwayAssessment: PathwayAssessment;
  warnings: Warning[];
  counterfactuals: CounterfactualExplanation[];
}): ExplanationBlock[] {
  const { drug, scores, rules, missingData, geneticPhenotypes, functionalPhenotypes, pathwayAssessment, warnings, counterfactuals } = args;
  const phenotypeItems = Object.keys(functionalPhenotypes).map((gene) => {
    const genetic = geneticPhenotypes[gene];
    const functional = functionalPhenotypes[gene];
    const changed = genetic?.phenotype !== functional?.phenotype;
    return `${gene}: genetic ${phenotypeLabel(genetic?.phenotype ?? "unknown")}; functional ${phenotypeLabel(functional?.phenotype ?? "unknown")}${changed ? " after phenoconversion modeling" : ""}.`;
  });
  return [
    {
      level: "patient",
      title: "Plain-language interpretation",
      items: buildTopReasons(drug, rules, missingData, scores, warnings)
    },
    {
      level: "score",
      title: "Score breakdown",
      items: [
        `Final score: ${scores.finalScore}/100`,
        `Confidence score: ${scores.confidenceScore}/100`,
        `Metabolism fit: ${scores.metabolismFit}/100`,
        `Exposure risk: ${scores.exposureRisk}/100 (higher is worse)`,
        `Efficacy risk: ${scores.efficacyRisk}/100 (higher is worse)`,
        `Interaction risk: ${scores.interactionRisk}/100 (higher is worse)`,
        `Clinical safety: ${scores.clinicalSafety}/100`,
        `Preference fit: ${scores.preferenceFit}/100`,
        `Evidence confidence: ${scores.evidenceConfidence}/100`,
        `Missing-data penalty: ${scores.missingDataPenalty}`
      ]
    },
    {
      level: "rules",
      title: "Rules fired",
      items: rules.length
        ? rules.map((rule) =>
            `${rule.ruleId}: ${rule.explanation}${
              rule.generatedFrom === "clinpgx"
                ? " This source-backed PGx rule was generated from ClinPGx/PharmGKB-style source data and converted through PGxAI scoring policy."
                : ""
            }${rule.sourceObjectId ? ` Source object: ${rule.sourceObjectId}.` : ""}`
          )
        : ["No drug-specific rule fired; pathway, safety, and missing-data models drove this result."]
    },
    {
      level: "audit",
      title: "Clinician/audit trace",
      items: [
        ...phenotypeItems,
        `Modeled clearance ${pathwayAssessment.effectiveClearance}; exposure index ${pathwayAssessment.exposureIndex}.`,
        ...pathwayAssessment.notes.slice(0, 5),
        ...(missingData.length ? missingData.map((item) => item.message) : ["No major drug-specific missing-data issue was detected."])
      ]
    },
    {
      level: "counterfactual",
      title: "What would change this result?",
      items: counterfactuals.map((item) => item.explanation)
    }
  ];
}
