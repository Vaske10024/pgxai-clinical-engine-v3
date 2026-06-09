import type { EngineRule, Gene, GenePhenotypeResult, MedicationEntry, PhenoconversionEvent, Phenotype } from "../types";
import { phenotypeLabel } from "./activityScore";
import { medicationCategories, medicationsInCategory } from "./medicationNormalizer";
import { ruleSets } from "./ruleLoader";

function copyResult(result: GenePhenotypeResult): GenePhenotypeResult {
  return {
    ...result,
    warnings: [...result.warnings],
    assumptions: [...result.assumptions],
    alleleDetails: [...result.alleleDetails]
  };
}

function categoryForRule(rule: EngineRule): string | undefined {
  const all = rule.conditions.all ?? [];
  return all.find((condition) => condition.medicationCategory)?.medicationCategory;
}

function strengthFromCategory(category?: string): "strong" | "moderate" | "weak" | "unknown" {
  if (!category) return "unknown";
  if (category.includes("strong")) return "strong";
  if (category.includes("moderate")) return "moderate";
  if (category.includes("weak")) return "weak";
  return "unknown";
}

export function applyPhenoconversion(geneticPhenotypes: Record<string, GenePhenotypeResult>, medications: MedicationEntry[]): { functionalPhenotypes: Record<string, GenePhenotypeResult>; events: PhenoconversionEvent[] } {
  const functionalPhenotypes = Object.fromEntries(Object.entries(geneticPhenotypes).map(([gene, result]) => [gene, copyResult(result)])) as Record<string, GenePhenotypeResult>;
  const categories = medicationCategories(medications);
  const events: PhenoconversionEvent[] = [];

  for (const rule of ruleSets.phenoconversion as EngineRule[]) {
    const gene = rule.affected_gene as Gene | undefined;
    if (!gene || !functionalPhenotypes[gene]) continue;
    const category = categoryForRule(rule);
    if (!category || !categories.has(category)) continue;
    const current = functionalPhenotypes[gene];
    const from = current.phenotype;
    const to = (rule.effect.convert?.[from] ?? from) as Phenotype;
    const perpetrators = medicationsInCategory(medications, category);
    if (to !== from) {
      functionalPhenotypes[gene] = {
        ...current,
        phenotype: to,
        confidence: current.confidence === "high" ? "medium" : current.confidence,
        warnings: [...current.warnings, `${rule.recommendation.patientText} Perpetrator(s): ${perpetrators.map((med) => med.canonical).join(", ")}.`],
        assumptions: [...current.assumptions, `Phenoconversion applied by ${rule.rule_id}: ${phenotypeLabel(from)} -> ${phenotypeLabel(to)}.`],
        interpretation: `${gene} genetic phenotype is ${phenotypeLabel(from)}; functional phenotype is modeled as ${phenotypeLabel(to)} because of current medication inhibition.`
      };
    }
    events.push({
      ruleId: rule.rule_id,
      affectedGene: gene,
      perpetrators,
      inhibitorStrength: strengthFromCategory(category),
      geneticPhenotype: from,
      functionalPhenotype: to,
      confidence: rule.evidence.confidence,
      explanation: rule.recommendation.patientText
    });
  }

  return { functionalPhenotypes, events };
}
