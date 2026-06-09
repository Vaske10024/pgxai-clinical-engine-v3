import type { PregnancyLactationStatus, RiskFactors, RiskFlag } from "@/lib/types";
import { Field, Select } from "@/components/ui/Field";
const riskFields: { key: keyof RiskFactors; label: string }[] = [
  { key: "qtRisk", label: "QT risk" },
  { key: "seizureRisk", label: "Seizure risk" },
  { key: "hepaticImpairment", label: "Hepatic impairment" },
  { key: "renalImpairment", label: "Renal impairment" },
  { key: "suicideOverdoseRisk", label: "Suicide or overdose risk" },
  { key: "bipolarHistory", label: "Bipolar/mania history" },
  { key: "bleedingRisk", label: "Bleeding risk" },
  { key: "elderlyFallRisk", label: "Elderly/fall/sedation risk" },
  { key: "eatingDisorderHistory", label: "Eating-disorder history" }
];
export function RiskFactorForm({ value, onChange }: { value: RiskFactors; onChange: (v: RiskFactors) => void }) {
  const set = (key: keyof RiskFactors, next: RiskFlag | PregnancyLactationStatus) => onChange({ ...value, [key]: next });
  return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">{riskFields.map((field) => <Field key={field.key} label={field.label}><Select value={(value[field.key] as string) ?? "unknown"} onChange={(e) => set(field.key, e.target.value as RiskFlag)}><option value="unknown">Unknown</option><option value="no">No</option><option value="yes">Yes</option></Select></Field>)}<Field label="Pregnancy/lactation"><Select value={value.pregnancyLactation ?? "not_reported"} onChange={(e) => set("pregnancyLactation", e.target.value as PregnancyLactationStatus)}><option value="not_reported">Not reported</option><option value="none">None</option><option value="pregnant">Pregnant</option><option value="lactating">Lactating</option><option value="planning">Planning</option></Select></Field></div>;
}
