"use client";
import { useEffect, useMemo, useState } from "react";
import { antidepressants } from "@/lib/data/antidepressants";
import { interpretPgxProfile } from "@/lib/data/genotypes";
import { evaluatePatient } from "@/lib/engine/evaluatePatient";
import type { DoseContext, DrugId, PatientContext, Preferences, PriorMedicationTrial, RiskFactors, TestingMethod } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Checkbox, Field, Select, TextInput } from "@/components/ui/Field";
import { GenotypeInput } from "@/components/forms/GenotypeInput";
import { MedicationInput, parseMedicationText } from "@/components/forms/MedicationInput";
import { RiskFactorForm } from "@/components/forms/RiskFactorForm";
import { PreferenceForm } from "@/components/forms/PreferenceForm";
import { RecommendationCard } from "@/components/results/RecommendationCard";
import { DrugRankTable } from "@/components/results/DrugRankTable";
import { ActivatedRulesPanel } from "@/components/results/ActivatedRulesPanel";
import { MissingDataPanel } from "@/components/results/MissingDataPanel";
import { PgxFindingsPanel } from "@/components/results/PgxFindingsPanel";
import { ReportActions } from "@/components/results/ReportActions";
import { DnaLoadingScreen } from "@/components/results/DnaLoadingScreen";

const adverse = [["sedation", "Sedation"], ["weight_gain", "Weight gain"], ["sexual", "Sexual side effects"], ["nausea", "Nausea/GI intolerance"], ["severe adverse event", "Severe adverse event"]] as const;
const defaultRisks: RiskFactors = { qtRisk: "unknown", seizureRisk: "unknown", hepaticImpairment: "unknown", renalImpairment: "unknown", pregnancyLactation: "not_reported", suicideOverdoseRisk: "unknown", bipolarHistory: "unknown", bleedingRisk: "unknown", elderlyFallRisk: "unknown", eatingDisorderHistory: "unknown" };

function DoseContextForm({ value, onChange }: { value: DoseContext; onChange: (value: DoseContext) => void }) {
  return <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"><Field label="Current dose mg" hint="optional"><TextInput type="number" value={value.currentDoseMg ?? ""} onChange={(e) => onChange({ ...value, currentDoseMg: e.target.value ? Number(e.target.value) : undefined })} /></Field><Field label="Target dose mg" hint="optional"><TextInput type="number" value={value.targetDoseMg ?? ""} onChange={(e) => onChange({ ...value, targetDoseMg: e.target.value ? Number(e.target.value) : undefined })} /></Field><Field label="Dose range position"><Select value={value.doseRangePosition ?? "unknown"} onChange={(e) => onChange({ ...value, doseRangePosition: e.target.value as DoseContext["doseRangePosition"] })}><option value="unknown">Unknown</option><option value="low">Low</option><option value="standard">Standard</option><option value="high">High</option></Select></Field><Field label="Titration speed"><Select value={value.titrationSpeed ?? "normal"} onChange={(e) => onChange({ ...value, titrationSpeed: e.target.value as DoseContext["titrationSpeed"] })}><option value="slow">Slow</option><option value="normal">Normal</option><option value="fast">Fast</option></Select></Field></div>;
}

export function DetailedSearchClient() {
  const [cyp2d6Diplotype, setCyp2d6Diplotype] = useState("*1/*1");
  const [cyp2c19Diplotype, setCyp2c19Diplotype] = useState("*1/*1");
  const [cyp2b6Diplotype, setCyp2b6Diplotype] = useState("unknown");
  const [testingMethod, setTestingMethod] = useState<TestingMethod>("panel_genotyping");
  const [meds, setMeds] = useState("");
  const [medsKnown, setMedsKnown] = useState(false);
  const [risks, setRisks] = useState<RiskFactors>(defaultRisks);
  const [preferences, setPreferences] = useState<Preferences>({});
  const [failed, setFailed] = useState<DrugId[]>([]);
  const [good, setGood] = useState<DrugId[]>([]);
  const [adverseEntries, setAdverseEntries] = useState<{ drug: DrugId; effects: string[] }[]>([{ drug: "sertraline", effects: [] }]);
  const [priorKnown, setPriorKnown] = useState(false);
  const [doseContext, setDoseContext] = useState<DoseContext>({ doseRangePosition: "unknown", titrationSpeed: "normal" });
  const [submitted, setSubmitted] = useState<PatientContext | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);

  const genotypeProfile = useMemo(() => interpretPgxProfile({ cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod }), [cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod]);
  const priorTrials = useMemo<PriorMedicationTrial[]>(() => {
    const trials: PriorMedicationTrial[] = [
      ...failed.map((drug) => ({ drug, response: "none" as const, durationWeeks: 8, adverseEffects: [] })),
      ...good.map((drug) => ({ drug, response: "good" as const, adverseEffects: [] })),
    ];
    for (const entry of adverseEntries) {
      if (entry.effects.length > 0) {
        trials.push({ drug: entry.drug, response: "unknown", adverseEffects: entry.effects, severeAdverseEvent: entry.effects.includes("severe adverse event") });
      }
    }
    return trials;
  }, [failed, good, adverseEntries]);

  const context = useMemo<PatientContext>(() => ({
    mode: "detailed",
    cyp2d6Diplotype,
    cyp2c19Diplotype,
    cyp2b6Diplotype,
    testingMethod,
    currentMedications: parseMedicationText(meds),
    currentMedicationListKnown: medsKnown,
    priorTrials,
    priorTreatmentHistoryKnown: priorKnown,
    doseContext,
    riskFactors: risks,
    preferences,
  }), [cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod, meds, medsKnown, priorTrials, priorKnown, doseContext, risks, preferences]);

  const report = useMemo(() => submitted ? evaluatePatient(submitted) : null, [submitted]);

  useEffect(() => {
    if (isCalculating) {
      const timer = setTimeout(() => setIsCalculating(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isCalculating]);

  const handleSubmit = () => {
    setSubmitted(context);
    setIsCalculating(true);
  };

  const toggle = <T extends string,>(arr: T[], value: T, checked: boolean) => checked ? [...arr, value] : arr.filter((item) => item !== value);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader eyebrow="Detailed mode" title="PGx genotype section" description="Enter CYP2D6, CYP2C19, and optional CYP2B6 star-allele diplotypes. The engine separates genetic phenotype from functional phenotype after phenoconversion." />
        <GenotypeInput cyp2d6Diplotype={cyp2d6Diplotype} cyp2c19Diplotype={cyp2c19Diplotype} cyp2b6Diplotype={cyp2b6Diplotype} testingMethod={testingMethod} cyp2d6Interpretation={genotypeProfile.cyp2d6} cyp2c19Interpretation={genotypeProfile.cyp2c19} cyp2b6Interpretation={genotypeProfile.cyp2b6} onCyp2d6DiplotypeChange={setCyp2d6Diplotype} onCyp2c19DiplotypeChange={setCyp2c19Diplotype} onCyp2b6DiplotypeChange={setCyp2b6Diplotype} onTestingMethodChange={setTestingMethod} />
      </Card>
      <Card>
        <CardHeader title="Current medication section" description="Strong CYP2D6 inhibitors such as fluoxetine, paroxetine, and bupropion can phenoconvert CYP2D6 in the scoring engine." />
        <MedicationInput value={meds} onChange={setMeds} known={medsKnown} onKnownChange={setMedsKnown} />
      </Card>
      <Card>
        <CardHeader title="Clinical risk factor section" description="Safety rules can override numerical scores." />
        <RiskFactorForm value={risks} onChange={setRisks} />
      </Card>
      <Card>
        <CardHeader title="Dose context" description="Dose context is optional. Missing dose lowers confidence; high-dose or fast-titration context can strengthen caution language." />
        <DoseContextForm value={doseContext} onChange={setDoseContext} />
      </Card>
      <Card>
        <CardHeader title="Prior treatment section" description="Prior response, adequate no-response, and severe adverse events affect confidence and ranking but do not override hard safety gates." />
        <div className="space-y-4">
          <Checkbox label="Prior treatment history reviewed" checked={priorKnown} onChange={(event) => setPriorKnown(event.target.checked)} />
          <p className="text-sm font-semibold">Prior adequate no-response / failed antidepressants</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {antidepressants.map((drug) => <Checkbox key={drug.id} label={drug.name} checked={failed.includes(drug.id)} onChange={(event) => setFailed(toggle(failed, drug.id, event.target.checked))} />)}
          </div>
          <p className="text-sm font-semibold">Prior good response</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {antidepressants.map((drug) => <Checkbox key={drug.id} label={drug.name} checked={good.includes(drug.id)} onChange={(event) => setGood(toggle(good, drug.id, event.target.checked))} />)}
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold">Drugs with prior adverse effects</p>
            {adverseEntries.map((entry, idx) => (
              <div key={idx} className="grid gap-4 lg:grid-cols-3 items-start border border-gray-200 dark:border-gray-700 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <Field label="Drug">
                    <Select value={entry.drug} onChange={(event) => { const next = [...adverseEntries]; next[idx] = { ...next[idx], drug: event.target.value as DrugId }; setAdverseEntries(next); }}>
                      {antidepressants.map((drug) => <option key={drug.id} value={drug.id}>{drug.name}</option>)}
                    </Select>
                  </Field>
                  <button type="button" aria-label="Remove" onClick={() => setAdverseEntries(adverseEntries.filter((_, i) => i !== idx))} className="mt-6 text-gray-400 hover:text-red-500 transition-colors text-xl leading-none">&times;</button>
                </div>
                <div className="lg:col-span-2">
                  <p className="mb-2 text-sm font-semibold">Adverse effects</p>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {adverse.map(([value, label]) => <Checkbox key={value} label={label} checked={entry.effects.includes(value)} onChange={(event) => { const next = [...adverseEntries]; next[idx] = { ...next[idx], effects: toggle(next[idx].effects, value, event.target.checked) }; setAdverseEntries(next); }} />)}
                  </div>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setAdverseEntries([...adverseEntries, { drug: "sertraline", effects: [] }])} className="text-sm text-blue-600 dark:text-blue-400 hover:underline">+ Add another drug with adverse effect</button>
          </div>
        </div>
      </Card>
      <Card>
        <CardHeader title="Preferences section" description="Preferences can reorder close options, but they cannot override hard safety rules." />
        <PreferenceForm value={preferences} onChange={setPreferences} />
      </Card>
      <div className="no-print flex justify-end">
        <Button onClick={handleSubmit}>Generate detailed report</Button>
      </div>

      {isCalculating && <DnaLoadingScreen />}

      {!isCalculating && report && (
        <section className="space-y-6">
          <div className="no-print flex justify-end">
            <ReportActions data={report} filename="pgxai-clinical-engine-v2-detailed-report.json" />
          </div>
          <PgxFindingsPanel report={report} />
          <RecommendationCard result={report.results[0]} featured />
          <Card>
            <CardHeader title="Ranked antidepressants" description="Every row includes final score, confidence, dimensional scores, reasons, and warnings." />
            <DrugRankTable results={report.results} />
          </Card>
          <ActivatedRulesPanel rules={report.activatedRules} />
          <MissingDataPanel warnings={report.missingDataWarnings} />
        </section>
      )}
    </div>
  );
}