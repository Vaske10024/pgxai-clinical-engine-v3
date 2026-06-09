import type { ActivatedRule, CounterfactualExplanation, DrugDefinition, GenePhenotypeResult, MissingDataImpact, Warning } from "../types";
import { phenotypeLabel } from "./activityScore";

export function buildCounterfactuals(args: {
  drug: DrugDefinition;
  rules: ActivatedRule[];
  missingData: MissingDataImpact[];
  geneticPhenotypes: Record<string, GenePhenotypeResult>;
  functionalPhenotypes: Record<string, GenePhenotypeResult>;
  warnings: Warning[];
}): CounterfactualExplanation[] {
  const { drug, rules, missingData, geneticPhenotypes, functionalPhenotypes, warnings } = args;
  const items: CounterfactualExplanation[] = [];
  const pgxRule = rules.find((rule) => rule.layer === "pgx" || rule.layer === "combined");
  if (pgxRule?.gene) {
    const phenotype = functionalPhenotypes[pgxRule.gene]?.phenotype;
    if (phenotype && phenotype !== "normal") {
      items.push({
        label: `${pgxRule.gene} normal metabolizer scenario`,
        explanation: `If ${pgxRule.gene} were normal instead of ${phenotypeLabel(phenotype)}, ${drug.name} would likely rank higher on metabolism fit in this prototype.`,
        expectedDirection: "rank_higher"
      });
    }
  }
  const changed = Object.keys(functionalPhenotypes).find((gene) => geneticPhenotypes[gene]?.phenotype !== functionalPhenotypes[gene]?.phenotype);
  if (changed) {
    items.push({
      label: "Phenoconversion removed",
      explanation: `If the modeled ${changed} inhibitor were absent or clinically irrelevant, the functional ${changed} phenotype could move back toward the genetic phenotype and CYP-substrate rankings could change.`,
      expectedDirection: "uncertain"
    });
  }
  const missing = missingData.find((item) => item.affectedDrugs.includes(drug.id));
  if (missing) {
    items.push({
      label: `Add ${missing.missingField}`,
      explanation: `Adding ${missing.missingField} could increase confidence for ${drug.name} and may change its rank if the result is not normal/negative.`,
      expectedDirection: "confidence_higher"
    });
  }
  const safety = warnings.find((warning) => warning.severity === "critical" || warning.severity === "warning");
  if (safety) {
    items.push({
      label: "Safety context clarified",
      explanation: `Clarifying or resolving the safety concern (${safety.message}) could reduce the safety downgrade, but only a clinician can determine whether that context applies.`,
      expectedDirection: "safety_review_less"
    });
  }
  if (!items.length) {
    items.push({
      label: "More complete context",
      explanation: "Current medications, key safety risks, dose context, and prior trial history are the most likely additions to change confidence or rank.",
      expectedDirection: "confidence_higher"
    });
  }
  return items.slice(0, 5);
}
