"use client";
import { useMemo, useState } from "react";
import { interpretPgxProfile } from "@/lib/data/genotypes";
import { evaluatePatient } from "@/lib/engine/evaluatePatient";
import type { PatientContext, TestingMethod } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { GenotypeInput } from "@/components/forms/GenotypeInput";
import { RecommendationCard } from "@/components/results/RecommendationCard";
import { DrugRankTable } from "@/components/results/DrugRankTable";
import { ActivatedRulesPanel } from "@/components/results/ActivatedRulesPanel";
import { MissingDataPanel } from "@/components/results/MissingDataPanel";
import { PgxFindingsPanel } from "@/components/results/PgxFindingsPanel";
import { ReportActions } from "@/components/results/ReportActions";

export function SimpleSearchClient() {
  const [cyp2d6Diplotype, setCyp2d6Diplotype] = useState("*1/*1");
  const [cyp2c19Diplotype, setCyp2c19Diplotype] = useState("*1/*1");
  const [cyp2b6Diplotype, setCyp2b6Diplotype] = useState("unknown");
  const [testingMethod, setTestingMethod] = useState<TestingMethod>("panel_genotyping");
  const [submitted, setSubmitted] = useState<PatientContext | null>(null);

  const genotypeProfile = useMemo(() => interpretPgxProfile({ cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod }), [cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod]);

  const context = useMemo<PatientContext>(() => ({
    mode: "simple",
    cyp2d6Diplotype,
    cyp2c19Diplotype,
    cyp2b6Diplotype,
    testingMethod,
    currentMedicationListKnown: false,
    priorTreatmentHistoryKnown: false,
    riskFactors: { qtRisk: "unknown", seizureRisk: "unknown", hepaticImpairment: "unknown", renalImpairment: "unknown", pregnancyLactation: "not_reported", suicideOverdoseRisk: "unknown", bipolarHistory: "unknown", bleedingRisk: "unknown", elderlyFallRisk: "unknown", eatingDisorderHistory: "unknown" },
    preferences: {}
  }), [cyp2d6Diplotype, cyp2c19Diplotype, cyp2b6Diplotype, testingMethod]);

  const report = submitted ? evaluatePatient(submitted) : null;

  return <div className="space-y-6"><Card><CardHeader eyebrow="Simple mode" title="Enter genotype, derive metabolizer phenotype" description="Simple Search starts from CYP2D6, CYP2C19, and optional CYP2B6 star-allele diplotypes. Missing clinical context lowers confidence rather than creating certainty." action={<Button onClick={() => setSubmitted(context)}>Evaluate</Button>} /><GenotypeInput cyp2d6Diplotype={cyp2d6Diplotype} cyp2c19Diplotype={cyp2c19Diplotype} cyp2b6Diplotype={cyp2b6Diplotype} testingMethod={testingMethod} cyp2d6Interpretation={genotypeProfile.cyp2d6} cyp2c19Interpretation={genotypeProfile.cyp2c19} cyp2b6Interpretation={genotypeProfile.cyp2b6} onCyp2d6DiplotypeChange={setCyp2d6Diplotype} onCyp2c19DiplotypeChange={setCyp2c19Diplotype} onCyp2b6DiplotypeChange={setCyp2b6Diplotype} onTestingMethodChange={setTestingMethod} /></Card>{!report ? <Card className="border-dashed shadow-none"><p className="text-sm leading-6 text-slate-600">Run an evaluation to generate ranked antidepressants, score breakdowns, activated rules, missing-data warnings, phenoconversion assessment, and exportable report data.</p></Card> : <section className="space-y-6"><div className="no-print flex justify-end"><ReportActions data={report} filename="pgxai-clinical-engine-v2-simple-report.json" /></div><PgxFindingsPanel report={report} /><div className="grid gap-4 lg:grid-cols-3">{report.results.slice(0, 3).map((result, index) => <RecommendationCard key={result.drugId} result={result} featured={index === 0} />)}</div><Card><CardHeader title="Ranked antidepressants" description="Rank is deterministic, educational, and not a prescription." /><DrugRankTable results={report.results} /></Card><ActivatedRulesPanel rules={report.activatedRules} /><MissingDataPanel warnings={report.missingDataWarnings} /></section>}</div>;
}
