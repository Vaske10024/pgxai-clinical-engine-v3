import type { EvidenceLevel, RecommendationBucket, Severity } from "@/lib/types";
import { bucketLabels, evidenceLabels, severityLabels } from "@/lib/utils/format";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
export function BucketBadge({ bucket }: { bucket: RecommendationBucket }) {
  const tone: BadgeTone = bucket === "avoid" || bucket === "consider_alternative" || bucket === "clinical_review_required" ? "red" : bucket === "use_with_caution" || bucket === "reasonable_with_monitoring" || bucket === "insufficient_information" ? "amber" : bucket === "preferred" ? "green" : "blue";
  return <Badge tone={tone}>{bucketLabels[bucket]}</Badge>;
}
export function EvidenceBadge({ level }: { level: EvidenceLevel }) {
  return <Badge tone={level === "high" ? "green" : level === "moderate" ? "blue" : level === "demo" || level === "limited" ? "slate" : "amber"}>Evidence: {evidenceLabels[level]}</Badge>;
}
export function SeverityBadge({ severity }: { severity: Severity }) {
  return <Badge tone={severity === "critical" ? "red" : severity === "warning" ? "amber" : severity === "caution" ? "blue" : "slate"}>{severityLabels[severity]}</Badge>;
}
