import type { DrugDefinition, EngineRule, MedicationEntry, PatientInput, RuleCondition } from "../types";
import { medicationCategories } from "./medicationNormalizer";

type MatchContext = {
  patient: PatientInput;
  drug: DrugDefinition;
  geneticPhenotypes: Record<string, { phenotype: string }>;
  functionalPhenotypes: Record<string, { phenotype: string }>;
  medications: MedicationEntry[];
  missingFields: Set<string>;
};

function valueMatches(actual: unknown, condition: RuleCondition): boolean {
  if (condition.valueIn) return condition.valueIn.includes(actual as string | boolean | number);
  if (Object.prototype.hasOwnProperty.call(condition, "value")) return actual === condition.value;
  return Boolean(actual);
}

function conditionMatches(condition: RuleCondition, ctx: MatchContext): boolean {
  if (condition.anyOf) return condition.anyOf.some((child) => conditionMatches(child, ctx));
  if (condition.allOf) return condition.allOf.every((child) => conditionMatches(child, ctx));

  if (condition.drug && condition.drug !== ctx.drug.id) return false;
  if (condition.drug_class && condition.drug_class !== ctx.drug.drugClass) return false;

  if (condition.gene) {
    const phenotypes = condition.phenotypeType === "genetic" ? ctx.geneticPhenotypes : ctx.functionalPhenotypes;
    const actual = phenotypes[condition.gene]?.phenotype;
    const allowed = condition.phenotypeIn ?? (condition.phenotype ? [condition.phenotype] : []);
    return allowed.includes(actual as never);
  }

  if (condition.riskFactor) {
    const actual = ctx.patient.riskFactors?.[condition.riskFactor];
    return valueMatches(actual, condition);
  }

  if (condition.preference) {
    const actual = ctx.patient.preferences?.[condition.preference] ?? false;
    return valueMatches(actual, condition);
  }

  if (condition.medicationCategory) {
    return medicationCategories(ctx.medications).has(condition.medicationCategory);
  }

  if (condition.currentMedication) {
    return ctx.medications.some((med) => med.canonical === condition.currentMedication || med.normalized.includes(condition.currentMedication ?? ""));
  }

  if (condition.drugFlag) {
    return valueMatches(ctx.drug.flags[condition.drugFlag], condition);
  }

  if (condition.missingField) {
    return ctx.missingFields.has(condition.missingField);
  }

  return true;
}

export function ruleApplies(rule: EngineRule, ctx: MatchContext): boolean {
  if (rule.drug && rule.drug !== ctx.drug.id) return false;
  if (rule.drug_class && rule.drug_class !== ctx.drug.drugClass) return false;
  if (rule.affected_gene && !ctx.drug.pathways[rule.affected_gene]) return false;
  const all = rule.conditions.all ?? [];
  const any = rule.conditions.any ?? [];
  if (all.length && !all.every((condition) => conditionMatches(condition, ctx))) return false;
  if (any.length && !any.some((condition) => conditionMatches(condition, ctx))) return false;
  return true;
}

export function matchingRules(rules: EngineRule[], ctx: MatchContext): EngineRule[] {
  return rules.filter((rule) => ruleApplies(rule, ctx));
}
