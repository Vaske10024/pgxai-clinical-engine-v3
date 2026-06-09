import type { DoseContext, PatientInput, PriorMedicationTrial, RiskFactors } from "../types";
import { normalizeMedications } from "./medicationNormalizer";

export const defaultRiskFactors: RiskFactors = {
  qtRisk: "unknown",
  seizureRisk: "unknown",
  hepaticImpairment: "unknown",
  renalImpairment: "unknown",
  pregnancyLactation: "not_reported",
  suicideOverdoseRisk: "unknown",
  bipolarHistory: "unknown",
  bleedingRisk: "unknown",
  elderlyFallRisk: "unknown",
  eatingDisorderHistory: "unknown"
};

export const defaultDoseContext: DoseContext = {
  doseRangePosition: "unknown",
  titrationSpeed: "normal"
};

export function normalizePatientInput(input: PatientInput): Required<Pick<PatientInput, "mode" | "testingMethod" | "currentMedications" | "currentMedicationListKnown" | "riskFactors" | "preferences" | "priorTrials" | "priorTreatmentHistoryKnown" | "doseContext">> & PatientInput {
  const priorTrials: PriorMedicationTrial[] = [
    ...(input.priorTrials ?? []),
    ...(input.priorFailedAntidepressants ?? []).map((drug) => ({ drug, response: "none" as const, adverseEffects: [], reasonStopped: "Prior failed antidepressant checkbox" })),
    ...(input.priorGoodAntidepressants ?? []).map((drug) => ({ drug, response: "good" as const, adverseEffects: [], reasonStopped: "Prior good response checkbox" }))
  ];

  return {
    ...input,
    mode: input.mode ?? "detailed",
    testingMethod: input.testingMethod ?? "not_provided",
    currentMedications: input.currentMedications ?? [],
    currentMedicationListKnown: input.currentMedicationListKnown ?? false,
    riskFactors: { ...defaultRiskFactors, ...(input.riskFactors ?? {}) },
    preferences: input.preferences ?? {},
    priorTrials,
    priorTreatmentHistoryKnown: input.priorTreatmentHistoryKnown ?? false,
    doseContext: { ...defaultDoseContext, ...(input.doseContext ?? {}) }
  };
}

export function normalizePatientMedications(input: PatientInput) {
  return normalizeMedications(input.currentMedications);
}
