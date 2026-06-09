import { REQUIRED_DISCLAIMER } from "@/lib/constants";
import { Card } from "@/components/ui/Card";
export function SafetyDisclaimer() {
  return <Card className="border-amber-200 bg-amber-50 shadow-none"><p className="text-sm font-bold uppercase tracking-[.18em] text-amber-900">Safety disclaimer</p><p className="mt-2 text-sm leading-6 text-amber-950">{REQUIRED_DISCLAIMER}</p></Card>;
}
