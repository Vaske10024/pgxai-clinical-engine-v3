import { PageShell } from "@/components/layout/PageShell";
import { ModeToggle } from "@/components/layout/ModeToggle";
import { SafetyDisclaimer } from "@/components/layout/SafetyDisclaimer";
import { DetailedSearchClient } from "@/components/pages/DetailedSearchClient";
export default function DetailedPage() {
  return <PageShell eyebrow="Detailed Search" title="Medication-safety report with clinical context" description="Add PGx diplotypes, medications, prior treatment, clinical risk factors, and preferences to generate an explainable report." actions={<ModeToggle active="detailed" />}><div className="space-y-6"><SafetyDisclaimer /><DetailedSearchClient /></div></PageShell>;
}
