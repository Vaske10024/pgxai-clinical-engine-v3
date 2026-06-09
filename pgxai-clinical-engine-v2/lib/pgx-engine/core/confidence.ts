import type { GenePhenotypeResult, MissingDataImpact, ScoreBreakdown } from "../types";

const confidencePenalty = { high: 0, medium: 4, low: 10 } as const;

export function genotypeConfidencePenalty(phenotypes: Record<string, GenePhenotypeResult>): number {
  return Object.values(phenotypes).reduce((sum, result) => sum + confidencePenalty[result.confidence], 0);
}

export function confidenceNarrative(scores: ScoreBreakdown, missingData: MissingDataImpact[]): string {
  if (scores.confidenceScore < 35) return `Confidence is low because ${missingData.slice(0, 3).map((m) => m.missingField).join(", ") || "key inputs"} are missing or uncertain.`;
  if (scores.confidenceScore < 65) return "Confidence is moderate; some PGx, medication, dose, or safety inputs are incomplete.";
  return "Confidence is relatively higher for this prototype, but the output remains educational and requires clinician interpretation.";
}
