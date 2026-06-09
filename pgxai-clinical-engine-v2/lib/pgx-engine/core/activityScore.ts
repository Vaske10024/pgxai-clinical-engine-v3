import type { Phenotype } from "../types";

export const phenotypeActivity: Record<Phenotype, number | null> = {
  poor: 0.1,
  intermediate: 0.5,
  normal: 1,
  rapid: 1.35,
  ultrarapid: 1.75,
  indeterminate: null,
  unknown: null
};

export function phenotypeFromCyp2d6Activity(activityScore: number | null): Phenotype {
  if (activityScore === null || Number.isNaN(activityScore)) return "unknown";
  if (activityScore <= 0) return "poor";
  if (activityScore <= 1.0) return "intermediate";
  if (activityScore <= 2.25) return "normal";
  return "ultrarapid";
}

export function phenotypeFromSimpleActivity(activityScore: number | null): Phenotype {
  if (activityScore === null || Number.isNaN(activityScore)) return "unknown";
  if (activityScore <= 0.25) return "poor";
  if (activityScore <= 1.25) return "intermediate";
  return "normal";
}

export function phenotypeLabel(phenotype: Phenotype): string {
  const labels: Record<Phenotype, string> = {
    poor: "poor metabolizer",
    intermediate: "intermediate metabolizer",
    normal: "normal metabolizer",
    rapid: "rapid metabolizer",
    ultrarapid: "ultrarapid metabolizer",
    indeterminate: "indeterminate",
    unknown: "unknown"
  };
  return labels[phenotype];
}
