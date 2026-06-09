import type { DrugDefinition, DrugId, Gene, GenePhenotypeResult, MissingDataImpact, PatientInput, Severity } from "../types";

function impact(id: string, missingField: string, affectedDrugs: DrugId[], confidencePenalty: number, message: string, severity: Severity = "caution", fieldLabel?: string): MissingDataImpact {
  return { id, missingField, field: fieldLabel ?? missingField, affectedDrugs, confidencePenalty, confidenceImpact: -confidencePenalty, severity, message };
}

export function findMissingData(patient: PatientInput, drugs: DrugDefinition[], geneticPhenotypes: Record<string, GenePhenotypeResult>): MissingDataImpact[] {
  const impacts: MissingDataImpact[] = [];
  const drugIds = drugs.map((drug) => drug.id);
  const risks = patient.riskFactors ?? {};

  const missingGene = (gene: Gene) => !geneticPhenotypes[gene] || geneticPhenotypes[gene].phenotype === "unknown" || geneticPhenotypes[gene].phenotype === "indeterminate";
  for (const gene of ["CYP2D6", "CYP2C19", "CYP2B6"] as Gene[]) {
    if (!missingGene(gene)) continue;
    const affected = drugs.filter((drug) => (drug.pathways[gene] ?? 0) >= (gene === "CYP2B6" ? 0.2 : 0.15)).map((drug) => drug.id);
    if (affected.length) impacts.push(impact(`missing_${gene.toLowerCase()}`, gene, affected, gene === "CYP2B6" ? 5 : 8, `${gene} is missing, ambiguous, or no-call; confidence is reduced for drugs with relevant ${gene} pathway weight.`));
  }

  if (patient.currentMedicationListKnown !== true) impacts.push(impact("missing_current_medications", "currentMedications", drugIds, 8, "Current medications were not marked reviewed; phenoconversion and drug-drug interaction confidence are reduced.", "warning", "current medications"));
  if (!patient.priorTreatmentHistoryKnown) impacts.push(impact("missing_prior_trials", "priorTrials", drugIds, 3, "Prior treatment history was not marked reviewed; response/tolerability personalization is limited.", "info", "prior antidepressant trials"));
  if (!patient.doseContext || !patient.doseContext.doseRangePosition || patient.doseContext.doseRangePosition === "unknown") impacts.push(impact("missing_dose_context", "doseContext", drugIds, 2, "Dose context is missing; dose-sensitive PGx and safety interpretation remains conservative.", "info", "dose context"));

  const riskFields: Array<[keyof typeof risks, string, DrugId[], number]> = [
    ["qtRisk", "QT risk", drugs.filter((drug) => drug.flags.qt !== "low").map((drug) => drug.id), 4],
    ["seizureRisk", "seizure risk", drugs.filter((drug) => drug.flags.seizure !== "low").map((drug) => drug.id), 4],
    ["hepaticImpairment", "hepatic impairment", drugs.filter((drug) => drug.flags.hepaticCaution).map((drug) => drug.id), 3],
    ["renalImpairment", "renal impairment", drugs.filter((drug) => drug.flags.renalCaution).map((drug) => drug.id), 3],
    ["bipolarHistory", "bipolar/mania history", drugIds, 4],
    ["bleedingRisk", "bleeding risk", drugs.filter((drug) => drug.flags.bleeding !== "low").map((drug) => drug.id), 3]
  ];
  for (const [key, label, affected, penalty] of riskFields) {
    if (!risks[key] || risks[key] === "unknown") impacts.push(impact(`missing_${String(key)}`, String(key), affected, penalty, `${label} was not marked yes/no; confidence is reduced for affected drugs.`, "info", label));
  }
  return impacts;
}

export function missingDataForDrug(missing: MissingDataImpact[], drugId: DrugId): MissingDataImpact[] {
  return missing.filter((item) => item.affectedDrugs.includes(drugId));
}
