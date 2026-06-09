import type { DrugScore } from "../types";
import { bucketRank } from "./safetyGate";

export function rankDrugScores(results: DrugScore[]): DrugScore[] {
  return results
    .slice()
    .sort((a, b) => {
      const bucketDelta = bucketRank(a.bucket) - bucketRank(b.bucket);
      if (bucketDelta) return bucketDelta;
      if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
      return b.confidenceScore - a.confidenceScore;
    })
    .map((result, index) => ({ ...result, rank: index + 1 }));
}
