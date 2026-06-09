import type { EvidenceLevel, RecommendationBucket, Severity } from "@/lib/types";
export const bucketLabels: Record<RecommendationBucket, string> = {
  preferred: "More compatible",
  reasonable: "Reasonable",
  reasonable_with_monitoring: "Reasonable + monitoring",
  use_with_caution: "Use with caution",
  clinical_review_required: "Clinical review required",
  consider_alternative: "Consider alternative",
  avoid: "Avoid / hard safety gate",
  insufficient_information: "Insufficient information"
};
export const severityLabels: Record<Severity, string> = { info: "Info", caution: "Caution", warning: "Warning", critical: "Critical" };
export const evidenceLabels: Record<EvidenceLevel, string> = { high: "High", moderate: "Moderate", low: "Low", limited: "Limited", demo: "Demo" };
export function titleCase(value: string): string {
  return value.split(/[\s_-]+/).filter(Boolean).map((part) => `${part[0]?.toUpperCase() ?? ""}${part.slice(1)}`).join(" ");
}
