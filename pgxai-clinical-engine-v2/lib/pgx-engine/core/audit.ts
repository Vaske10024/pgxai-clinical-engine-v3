import type { DrugDefinition, DrugScore, EngineRule, MissingDataImpact, PatientInput } from "../types";
import { ruleSets } from "./ruleLoader";

const forbidden = (ruleSets.answer_quality as Array<{ forbiddenText: string }>).map((rule) => rule.forbiddenText);

export function sanitizeEducationalLanguage(value: string): string {
  let output = value;
  const replacements: Record<string, string> = {
    "you should take": "may be more PGx-compatible in this prototype",
    "best medication": "highest-ranked option in this prototype",
    "guaranteed response": "uncertain response",
    "will work": "may fit the entered data",
    "safe": "lower modeled safety concern",
    "no risk": "no modeled high-priority warning"
  };
  for (const phrase of forbidden) {
    const replacement = replacements[phrase] ?? "educational decision-support wording";
    output = output.replace(new RegExp(phrase, "gi"), replacement);
  }
  return output;
}

export function answerQualitySummary() {
  return {
    disclaimer: "Educational decision-support output only. This prototype does not diagnose, prescribe, or replace clinician judgment.",
    forbiddenPhrases: forbidden,
    preferredPhrases: [
      "more PGx-compatible in this prototype",
      "may require clinical review",
      "consider discussing with a clinician",
      "educational decision-support output",
      "confidence is limited because"
    ]
  };
}

export function auditTrail(patient: PatientInput, drug: DrugDefinition, result: Pick<DrugScore, "finalScore" | "confidenceScore" | "bucket">, missing: MissingDataImpact[], rules: EngineRule[]): string[] {
  return [
    `Mode: ${patient.mode ?? "detailed"}.`,
    `Drug: ${drug.name} (${drug.drugClass}).`,
    `Final bucket: ${result.bucket}; score ${result.finalScore}; confidence ${result.confidenceScore}.`,
    `Rules evaluated from external JSON; activated count ${rules.length}.`,
    missing.length ? `Missing data impacting this drug: ${missing.map((m) => m.missingField).join(", ")}.` : "No drug-specific missing-data penalty beyond global uncertainty."
  ];
}
