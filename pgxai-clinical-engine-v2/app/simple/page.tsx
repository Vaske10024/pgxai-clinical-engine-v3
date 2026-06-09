import { PageShell } from "@/components/layout/PageShell";
import { ModeToggle } from "@/components/layout/ModeToggle";
import { SafetyDisclaimer } from "@/components/layout/SafetyDisclaimer";
import { SimpleSearchClient } from "@/components/pages/SimpleSearchClient";
export default function SimplePage() {
  return <PageShell eyebrow="Simple Search" title="Fast genotype-to-ranking review" description="Enter CYP2D6 and CYP2C19 star-allele diplotypes; PGxAI derives metabolizer phenotypes and generates a transparent antidepressant ranking." actions={<ModeToggle active="simple" />}><div className="space-y-6"><SafetyDisclaimer /><SimpleSearchClient /></div></PageShell>;
}
