import { medicationPresets } from "@/lib/data/medications";
import { Badge } from "@/components/ui/Badge";
import { Checkbox, Field, TextArea } from "@/components/ui/Field";
export const parseMedicationText = (value: string) => value.split(/[\n,;]+/).map((item) => item.trim()).filter(Boolean);
export function MedicationInput({ value, onChange, known, onKnownChange }: { value: string; onChange: (v: string) => void; known: boolean; onKnownChange: (v: boolean) => void }) {
  return <div className="space-y-4"><Checkbox label="Medication list reviewed" checked={known} onChange={(e) => onKnownChange(e.target.checked)} /><Field label="Current medications" hint="Separate by commas or new lines"><TextArea value={value} onChange={(e) => onChange(e.target.value)} placeholder="bupropion, ibuprofen" /></Field><div className="flex flex-wrap gap-2">{medicationPresets.map((m) => <Badge key={m}>{m}</Badge>)}</div></div>;
}
