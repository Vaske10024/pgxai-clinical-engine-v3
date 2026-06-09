"use client";
import { useMemo, useState } from "react";
import { antidepressants } from "@/lib/data/antidepressants";
import { interpretPgxProfile } from "@/lib/data/genotypes";
import { evaluatePatient } from "@/lib/engine/evaluatePatient";
import type { DrugId, Preferences, RiskFactors, TestingMethod } from "@/lib/types";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Select } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { GenotypeInput } from "@/components/forms/GenotypeInput";
import { RiskFactorForm } from "@/components/forms/RiskFactorForm";
import { PreferenceForm } from "@/components/forms/PreferenceForm";
import { DrugComparisonTable } from "@/components/results/DrugComparisonTable";
import { ActivatedRulesPanel } from "@/components/results/ActivatedRulesPanel";
import { ReportActions } from "@/components/results/ReportActions";

const defaultRisks: RiskFactors = { qtRisk: "unknown", seizureRisk: "unknown", suicideOverdoseRisk: "unknown", hepaticImpairment: "unknown", renalImpairment: "unknown", pregnancyLactation: "not_reported", bipolarHistory: "unknown", bleedingRisk: "unknown", elderlyFallRisk: "unknown", eatingDisorderHistory: "unknown" };
function DrugSelect({ label, value, onChange }: { label: string; value: DrugId; onChange: (value: DrugId) => void }) {
  return <Field label={label}><Select value={value} onChange={(event) => onChange(event.target.value as DrugId)}>{antidepressants.map((drug) => <option key={drug.id} value={drug.id}>{drug.name}</option>)}</Select></Field>;
}
export function CompareClient() {
  const [cyp2d6Diplotype, setCyp2d6Diplotype] = useState("*1/*1");
  const [cyp2c19Diplotype, setCyp2c19Diplotype] = useState("*1/*1");
  const [cyp2b6Diplotype, setCyp2b6Diplotype] = useState("unknown");
  const [testingMethod, setTestingMethod] = useState<TestingMethod>("panel_genotyping");
  const [a, setA] = useState<DrugId>("escitalopram");
  const [b, setB] = useState<DrugId>("sertraline");
  const [c, setC] = useState<DrugId | "none">("bupropion");
  const [risks, setRisks] = useState<RiskFactors>(defaultRisks);
  const [preferences, setPreferences] = useState<Preferences>({});
  const [ran, setRan] = useState(false);
  const ids = useMemo(() => Array.from(new Set([a, b, c].filter((item): item is DrugId => item !== "none"))).slice(0, 3), [a, b, c]);
  const genotypeProfile = useMemo(() => interpretPgxProfile({ cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod }), [cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod]);
  const report = ran ? evaluatePatient({ mode: "compare", cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod, currentMedicationListKnown: false, priorTreatmentHistoryKnown: false, riskFactors: risks, preferences }) : null;
  const selected = report?.results.filter((result) => ids.includes(result.drugId)) ?? [];
  return <div className="space-y-6"><Card><CardHeader title="Select 2 or 3 antidepressants" /><div className="grid gap-4 md:grid-cols-3"><DrugSelect label="Drug A" value={a} onChange={setA} /><DrugSelect label="Drug B" value={b} onChange={setB} /><Field label="Drug C optional"><Select value={c} onChange={(event) => setC(event.target.value as DrugId | "none")}><option value="none">None</option>{antidepressants.map((drug) => <option key={drug.id} value={drug.id}>{drug.name}</option>)}</Select></Field></div></Card><Card><CardHeader title="Shared PGx genotype context" description="Enter diplotypes once; the comparison table uses functional metabolizer phenotypes after phenoconversion modeling." /><GenotypeInput cyp2d6Diplotype={cyp2d6Diplotype} cyp2c19Diplotype={cyp2c19Diplotype} cyp2b6Diplotype={cyp2b6Diplotype} testingMethod={testingMethod} cyp2d6Interpretation={genotypeProfile.cyp2d6} cyp2c19Interpretation={genotypeProfile.cyp2c19} cyp2b6Interpretation={genotypeProfile.cyp2b6} onCyp2d6DiplotypeChange={setCyp2d6Diplotype} onCyp2c19DiplotypeChange={setCyp2c19Diplotype} onCyp2b6DiplotypeChange={setCyp2b6Diplotype} onTestingMethodChange={setTestingMethod} /></Card><Card><CardHeader title="Shared clinical safety context" /><RiskFactorForm value={risks} onChange={setRisks} /></Card><Card><CardHeader title="Shared preferences" /><PreferenceForm value={preferences} onChange={setPreferences} /></Card><div className="no-print flex justify-end"><Button onClick={() => setRan(true)}>Compare selected drugs</Button></div>{report && <section className="space-y-6"><div className="no-print flex justify-end"><ReportActions data={{ ...report, selectedDrugIds: ids }} filename="pgxai-clinical-engine-v2-comparison.json" /></div><DrugComparisonTable results={selected} /><ActivatedRulesPanel rules={selected.flatMap((result) => result.activatedRules)} title="Activated rules for selected drugs" /></section>}</div>;
}
