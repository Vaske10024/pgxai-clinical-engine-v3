import type { Phenotype, TestingMethod } from "@/lib/types";
export const phenotypeOptions: { value: Phenotype; label: string; description: string }[] = [
  { value: "unknown", label: "Unknown", description: "No phenotype provided" },
  { value: "poor", label: "Poor metabolizer", description: "Reduced or absent enzyme activity" },
  { value: "intermediate", label: "Intermediate metabolizer", description: "Reduced activity" },
  { value: "normal", label: "Normal metabolizer", description: "Expected activity" },
  { value: "rapid", label: "Rapid metabolizer", description: "Increased activity" },
  { value: "ultrarapid", label: "Ultrarapid metabolizer", description: "Markedly increased activity" },
  { value: "indeterminate", label: "Indeterminate", description: "Ambiguous or unsupported input" }
];
export const testingMethodOptions: { value: TestingMethod; label: string }[] = [
  { value: "not_provided", label: "Not provided" },
  { value: "phenotype_only", label: "Phenotype only" },
  { value: "targeted_genotyping", label: "Targeted genotyping" },
  { value: "panel_genotyping", label: "Panel genotyping" },
  { value: "sequencing", label: "Sequencing" },
  { value: "sequencing_plus_cnv", label: "Sequencing + CYP2D6 CNV" }
];
