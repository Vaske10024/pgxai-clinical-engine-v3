import type { ActivatedRule, RecommendationBucket, ScoreBreakdown } from "../types";

const bucketSeverity: Record<RecommendationBucket, number> = {
  preferred: 0,
  reasonable: 1,
  reasonable_with_monitoring: 2,
  use_with_caution: 3,
  clinical_review_required: 4,
  consider_alternative: 5,
  avoid: 6,
  insufficient_information: 4
};

export function moreSevereBucket(a: RecommendationBucket, b: RecommendationBucket): RecommendationBucket {
  return bucketSeverity[a] >= bucketSeverity[b] ? a : b;
}

export function bucketFromScores(scores: ScoreBreakdown, rules: ActivatedRule[]): RecommendationBucket {
  let bucket: RecommendationBucket = "reasonable";
  if (scores.confidenceScore < 32 || scores.evidenceConfidence < 28) bucket = "insufficient_information";
  else if (scores.finalScore >= 80 && scores.metabolismFit >= 72 && scores.clinicalSafety >= 72 && scores.exposureRisk < 45 && scores.interactionRisk < 45) bucket = "preferred";
  else if (scores.finalScore >= 70) bucket = "reasonable";
  else if (scores.finalScore >= 60) bucket = "reasonable_with_monitoring";
  else if (scores.finalScore >= 48) bucket = "use_with_caution";
  else bucket = "consider_alternative";

  for (const rule of rules) {
    if (rule.scoreDeltas.bucketOverride) bucket = moreSevereBucket(bucket, rule.scoreDeltas.bucketOverride);
    if (rule.bucketImpact) bucket = moreSevereBucket(bucket, rule.bucketImpact);
  }

  if (rules.some((rule) => rule.scoreDeltas.hardStop && (rule.bucketImpact === "avoid" || rule.scoreDeltas.bucketOverride === "avoid"))) return "avoid";
  if (bucket === "preferred" && rules.some((rule) => rule.severity === "critical" || rule.severity === "warning")) return "reasonable_with_monitoring";
  if (bucket === "preferred" && (scores.exposureRisk >= 45 || scores.interactionRisk >= 45 || scores.clinicalSafety < 72)) return "reasonable_with_monitoring";
  return bucket;
}

export function bucketRank(bucket: RecommendationBucket): number {
  return bucketSeverity[bucket];
}
