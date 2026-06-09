import type { GenePhenotypeResult, Phenotype, TestingMethod } from "@/lib/types";
import { resolveGenePhenotype } from "@/lib/pgx-engine/core/genotypeResolver";
import { phenotypeLabel } from "@/lib/pgx-engine/core/activityScore";

export interface DiplotypeOption {
  value: string;
  label: string;
  exampleMeaning: string;
}

export const cyp2d6DiplotypeOptions: DiplotypeOption[] = [
  { value: "*1/*1", label: "CYP2D6 *1/*1", exampleMeaning: "normal function / normal function" },
  { value: "*1/*2", label: "CYP2D6 *1/*2", exampleMeaning: "normal function / normal function" },
  { value: "*1/*4", label: "CYP2D6 *1/*4", exampleMeaning: "normal function / no function" },
  { value: "*4/*4", label: "CYP2D6 *4/*4", exampleMeaning: "no function / no function" },
  { value: "*4/*5", label: "CYP2D6 *4/*5", exampleMeaning: "no function / deletion" },
  { value: "*10/*10", label: "CYP2D6 *10/*10", exampleMeaning: "decreased function / decreased function" },
  { value: "*1/*41", label: "CYP2D6 *1/*41", exampleMeaning: "normal function / decreased function" },
  { value: "*1xN/*1", label: "CYP2D6 *1xN/*1", exampleMeaning: "duplicated normal-function allele" },
  { value: "unknown", label: "CYP2D6 no-call / unknown", exampleMeaning: "missing or no-call" },
  { value: "custom", label: "Custom CYP2D6 diplotype", exampleMeaning: "Type a star-allele diplotype" }
];

export const cyp2c19DiplotypeOptions: DiplotypeOption[] = [
  { value: "*1/*1", label: "CYP2C19 *1/*1", exampleMeaning: "normal function / normal function" },
  { value: "*1/*2", label: "CYP2C19 *1/*2", exampleMeaning: "normal function / no function" },
  { value: "*2/*2", label: "CYP2C19 *2/*2", exampleMeaning: "no function / no function" },
  { value: "*1/*17", label: "CYP2C19 *1/*17", exampleMeaning: "normal function / increased function" },
  { value: "*17/*17", label: "CYP2C19 *17/*17", exampleMeaning: "increased function / increased function" },
  { value: "*2/*17", label: "CYP2C19 *2/*17", exampleMeaning: "no function + increased function; modeled conservatively" },
  { value: "unknown", label: "CYP2C19 no-call / unknown", exampleMeaning: "missing or no-call" },
  { value: "custom", label: "Custom CYP2C19 diplotype", exampleMeaning: "Type a star-allele diplotype" }
];

export const cyp2b6DiplotypeOptions: DiplotypeOption[] = [
  { value: "unknown", label: "CYP2B6 not provided", exampleMeaning: "optional input omitted" },
  { value: "*1/*1", label: "CYP2B6 *1/*1", exampleMeaning: "normal function / normal function" },
  { value: "*1/*6", label: "CYP2B6 *1/*6", exampleMeaning: "normal function / decreased function" },
  { value: "*6/*6", label: "CYP2B6 *6/*6", exampleMeaning: "decreased function / decreased function" },
  { value: "*1/*18", label: "CYP2B6 *1/*18", exampleMeaning: "normal function / no function" },
  { value: "custom", label: "Custom CYP2B6 diplotype", exampleMeaning: "Type a star-allele diplotype" }
];

export function formatPhenotype(phenotype: Phenotype): string {
  return phenotypeLabel(phenotype);
}

export function interpretPgxProfile({ cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod }: { cyp2d6Diplotype?: string; cyp2c19Diplotype?: string; cyp2b6Diplotype?: string; testingMethod?: TestingMethod }): { cyp2d6: GenePhenotypeResult; cyp2c19: GenePhenotypeResult; cyp2b6: GenePhenotypeResult; interpretations: GenePhenotypeResult[] } {
  const cyp2d6 = resolveGenePhenotype("CYP2D6", cyp2d6Diplotype, testingMethod);
  const cyp2c19 = resolveGenePhenotype("CYP2C19", cyp2c19Diplotype, testingMethod);
  const cyp2b6 = resolveGenePhenotype("CYP2B6", cyp2b6Diplotype ?? "unknown", testingMethod);
  return { cyp2d6, cyp2c19, cyp2b6, interpretations: [cyp2d6, cyp2c19, cyp2b6] };
}
