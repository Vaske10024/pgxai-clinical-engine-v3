import { PageShell } from "@/components/layout/PageShell";
import { SafetyDisclaimer } from "@/components/layout/SafetyDisclaimer";
import { CompareClient } from "@/components/pages/CompareClient";
export default function ComparePage() {
  return <PageShell eyebrow="Drug Comparison" title="Compare two or three antidepressants" description="Enter shared CYP2D6/CYP2C19 diplotypes, derive metabolizer phenotypes, then review PGx fit, safety warnings, preference fit, evidence category, and rule explanations side by side."><div className="space-y-6"><SafetyDisclaimer /><CompareClient /></div></PageShell>;
}
