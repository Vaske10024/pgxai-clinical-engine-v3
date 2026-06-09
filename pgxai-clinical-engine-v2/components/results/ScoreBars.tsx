import type { ScoreBreakdown } from "@/lib/types";
const labels: Array<[keyof ScoreBreakdown, string, string]> = [
  ["finalScore", "Final score", "higher is more compatible"],
  ["confidenceScore", "Confidence", "higher is more certain"],
  ["metabolismFit", "Metabolism fit", "higher is better"],
  ["exposureRisk", "Exposure risk", "higher is worse"],
  ["efficacyRisk", "Efficacy risk", "higher is worse"],
  ["interactionRisk", "Interaction risk", "higher is worse"],
  ["clinicalSafety", "Clinical safety", "higher is better"],
  ["preferenceFit", "Preference fit", "higher is better"],
  ["evidenceConfidence", "Evidence", "higher is better"],
  ["missingDataPenalty", "Missing-data penalty", "higher is worse"]
];
export function ScoreBars({ scores }: { scores: ScoreBreakdown }) {
  return <div className="space-y-2">{labels.map(([key, label, hint]) => <div key={key}><div className="flex justify-between gap-3 text-xs font-bold text-slate-600"><span>{label}<span className="ml-1 font-medium text-slate-400">({hint})</span></span><span>{scores[key]}</span></div><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-teal-700" style={{ width: `${Math.max(0, Math.min(100, scores[key]))}%` }} /></div></div>)}</div>;
}
