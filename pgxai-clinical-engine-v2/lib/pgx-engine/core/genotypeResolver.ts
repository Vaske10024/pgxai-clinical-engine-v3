import cyp2d6Data from "../data/alleles/cyp2d6.json";
import cyp2c19Data from "../data/alleles/cyp2c19.json";
import cyp2b6Data from "../data/alleles/cyp2b6.json";
import type { ConfidenceLevel, Gene, GenePhenotypeResult, Phenotype, TestingMethod } from "../types";
import { phenotypeFromCyp2d6Activity, phenotypeFromSimpleActivity, phenotypeLabel } from "./activityScore";

const missingTokens = new Set(["", "unknown", "no call", "no-call", "nocall", "not provided", "not_provided", "na", "n/a", "null", "undefined"]);

type AlleleActivity = { function: string; activity?: number; label: string };

type ActivityGeneData = { alleles: Record<string, AlleleActivity> };
type Cyp2c19Data = { alleles: Record<string, { function: string; label: string }>; phenotypeMap: Record<string, Phenotype> };

function cleanDiplotype(value?: string): string {
  return (value ?? "").trim().replaceAll("\\", "/").replace(/\s+/g, "");
}

function normalizeAllele(raw: string): string {
  const cleaned = raw.trim();
  return cleaned.startsWith("*") ? cleaned : `*${cleaned}`;
}

function splitDiplotype(value?: string): string[] {
  const cleaned = cleanDiplotype(value);
  if (!cleaned) return [];
  return cleaned.split(/[\/|+]/).map(normalizeAllele).filter(Boolean);
}

function parseCopyNumber(raw: string): { base: string; copies: number; duplicated: boolean } {
  const allele = normalizeAllele(raw);
  const match = allele.match(/^(\*\d+)(?:x|XN|xN)(\d+|N)$/i);
  if (!match) return { base: allele, copies: 1, duplicated: false };
  const copies = match[2]?.toUpperCase() === "N" ? 2 : Number(match[2]);
  return { base: match[1] ?? allele, copies: Number.isFinite(copies) && copies > 0 ? copies : 2, duplicated: true };
}

function methodAssumption(testingMethod?: TestingMethod): string {
  switch (testingMethod) {
    case "sequencing_plus_cnv":
      return "Sequencing plus copy-number testing selected; simplified copy-number examples can be interpreted.";
    case "sequencing":
      return "Sequencing selected; copy-number calls may still need separate confirmation.";
    case "panel_genotyping":
      return "Panel genotyping selected; phenotype confidence depends on allele coverage.";
    case "targeted_genotyping":
      return "Targeted genotyping selected; untested alleles may not be represented.";
    case "phenotype_only":
      return "Phenotype-only method selected; diplotype evidence is not available.";
    default:
      return "Testing method was not provided; genotype-to-phenotype confidence is reduced.";
  }
}

function unknownResult(gene: Gene, diplotype?: string, reason = "No interpretable diplotype was provided.", testingMethod?: TestingMethod): GenePhenotypeResult {
  return {
    gene,
    diplotype: diplotype || undefined,
    phenotype: missingTokens.has((diplotype ?? "").toLowerCase()) ? "unknown" : "indeterminate",
    confidence: "low",
    warnings: [reason],
    assumptions: [methodAssumption(testingMethod)],
    alleleDetails: [],
    methodNote: methodAssumption(testingMethod),
    interpretation: `${gene} could not be resolved confidently; the engine lowers confidence instead of assuming a phenotype.`
  };
}

function confidenceFor(unknownAlleles: string[], duplicated: boolean, testingMethod?: TestingMethod): ConfidenceLevel {
  if (unknownAlleles.length > 0) return "low";
  if (duplicated && testingMethod !== "sequencing_plus_cnv") return "medium";
  if (!testingMethod || testingMethod === "not_provided" || testingMethod === "phenotype_only") return "medium";
  return "high";
}

function resolveActivityGene(gene: Extract<Gene, "CYP2D6" | "CYP2B6">, diplotype?: string, data?: ActivityGeneData, testingMethod?: TestingMethod): GenePhenotypeResult {
  const cleaned = cleanDiplotype(diplotype);
  if (missingTokens.has(cleaned.toLowerCase())) return unknownResult(gene, diplotype, "No-call or missing diplotype.", testingMethod);
  const alleles = splitDiplotype(diplotype);
  if (alleles.length !== 2) return unknownResult(gene, diplotype, "Diplotype should contain two star alleles such as *1/*4.", testingMethod);
  let activityScore = 0;
  const details: string[] = [];
  const warnings: string[] = [];
  const assumptions = [methodAssumption(testingMethod)];
  const unknownAlleles: string[] = [];
  let duplicated = false;
  for (const allele of alleles) {
    const parsed = parseCopyNumber(allele);
    duplicated = duplicated || parsed.duplicated;
    const def = data?.alleles[parsed.base];
    if (!def) {
      unknownAlleles.push(allele);
      details.push(`${allele}: not present in the simplified ${gene} allele table`);
      continue;
    }
    activityScore += (def.activity ?? 0) * parsed.copies;
    details.push(`${allele}: ${def.label}${parsed.duplicated ? `, modeled as ${parsed.copies} copies` : ""}`);
  }
  if (unknownAlleles.length > 0) warnings.push(`Unknown or unsupported ${gene} allele(s): ${unknownAlleles.join(", ")}.`);
  if (duplicated && testingMethod !== "sequencing_plus_cnv") warnings.push("Copy-number allele entered without sequencing_plus_cnv testing method; confidence is reduced.");
  const phenotype = gene === "CYP2D6" ? phenotypeFromCyp2d6Activity(activityScore) : phenotypeFromSimpleActivity(activityScore);
  const confidence = confidenceFor(unknownAlleles, duplicated, testingMethod);
  return {
    gene,
    diplotype: cleaned,
    phenotype,
    activityScore,
    confidence,
    warnings,
    assumptions,
    alleleDetails: details,
    methodNote: methodAssumption(testingMethod),
    interpretation: `${gene} ${cleaned} maps to ${phenotypeLabel(phenotype)} in the prototype resolver.`
  };
}

function resolveCyp2c19(diplotype?: string, testingMethod?: TestingMethod): GenePhenotypeResult {
  const cleaned = cleanDiplotype(diplotype);
  if (missingTokens.has(cleaned.toLowerCase())) return unknownResult("CYP2C19", diplotype, "No-call or missing diplotype.", testingMethod);
  const alleles = splitDiplotype(diplotype);
  if (alleles.length !== 2) return unknownResult("CYP2C19", diplotype, "Diplotype should contain two star alleles such as *1/*2.", testingMethod);
  const data = cyp2c19Data as Cyp2c19Data;
  const functions: string[] = [];
  const details: string[] = [];
  const warnings: string[] = [];
  const unknownAlleles: string[] = [];
  for (const allele of alleles) {
    const def = data.alleles[allele];
    if (!def) {
      unknownAlleles.push(allele);
      details.push(`${allele}: not present in the simplified CYP2C19 allele table`);
      continue;
    }
    functions.push(def.function);
    details.push(`${allele}: ${def.label}`);
  }
  if (unknownAlleles.length > 0 || functions.length !== 2) {
    return {
      ...unknownResult("CYP2C19", diplotype, `Unknown or unsupported CYP2C19 allele(s): ${unknownAlleles.join(", ")}.`, testingMethod),
      alleleDetails: details
    };
  }
  const key = functions.slice().sort().join("+") as keyof typeof data.phenotypeMap;
  const directKey = functions.join("+") as keyof typeof data.phenotypeMap;
  const phenotype = data.phenotypeMap[directKey] ?? data.phenotypeMap[key] ?? "indeterminate";
  if (functions.includes("no_function") && functions.includes("increased")) {
    warnings.push("Mixed no-function and increased-function CYP2C19 diplotype has uncertain net function; it is modeled conservatively as intermediate.");
  }
  return {
    gene: "CYP2C19",
    diplotype: cleaned,
    phenotype,
    confidence: warnings.length ? "medium" : confidenceFor([], false, testingMethod),
    warnings,
    assumptions: [methodAssumption(testingMethod)],
    alleleDetails: details,
    methodNote: methodAssumption(testingMethod),
    interpretation: `CYP2C19 ${cleaned} maps to ${phenotypeLabel(phenotype)} in the prototype resolver.`
  };
}

export function resolveGenePhenotype(gene: Gene, diplotype?: string, testingMethod?: TestingMethod): GenePhenotypeResult {
  if (gene === "CYP2D6") return resolveActivityGene("CYP2D6", diplotype, cyp2d6Data as ActivityGeneData, testingMethod);
  if (gene === "CYP2C19") return resolveCyp2c19(diplotype, testingMethod);
  if (gene === "CYP2B6") return resolveActivityGene("CYP2B6", diplotype, cyp2b6Data as ActivityGeneData, testingMethod);
  return unknownResult(gene, diplotype, `${gene} diplotype resolution is not implemented in this prototype.`, testingMethod);
}

export function resolvePatientGenotypes(input: { cyp2d6Diplotype?: string; cyp2c19Diplotype?: string; cyp2b6Diplotype?: string; genotypes?: Partial<Record<Gene, string>>; testingMethod?: TestingMethod }): Record<string, GenePhenotypeResult> {
  const genotypes = input.genotypes ?? {};
  return {
    CYP2D6: resolveGenePhenotype("CYP2D6", input.cyp2d6Diplotype ?? genotypes.CYP2D6, input.testingMethod),
    CYP2C19: resolveGenePhenotype("CYP2C19", input.cyp2c19Diplotype ?? genotypes.CYP2C19, input.testingMethod),
    CYP2B6: resolveGenePhenotype("CYP2B6", input.cyp2b6Diplotype ?? genotypes.CYP2B6, input.testingMethod)
  };
}
