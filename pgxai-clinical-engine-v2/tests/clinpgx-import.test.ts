import { describe, expect, it } from "vitest";
import { evaluatePatient } from "@/lib/pgx-engine";
import { generatedClinpgxRules, getClinpgxDeveloperSummary, sourceById, supersededLocalPgxRules } from "@/lib/pgx-engine/core/ruleLoader";
import impacts from "@/lib/pgx-engine/data/generated/clinpgx_gene_drug_impacts.generated.json";
import manifest from "@/lib/pgx-engine/data/imported/clinpgx/manifest.json";
import type { PatientInput, RiskFactors } from "@/lib/pgx-engine/types";

const lowRisk: RiskFactors = {
  qtRisk: "no",
  seizureRisk: "no",
  hepaticImpairment: "no",
  renalImpairment: "no",
  pregnancyLactation: "none",
  suicideOverdoseRisk: "no",
  bipolarHistory: "no",
  bleedingRisk: "no",
  elderlyFallRisk: "no",
  eatingDisorderHistory: "no"
};

function patient(overrides: Partial<PatientInput> = {}): PatientInput {
  return {
    mode: "detailed",
    genotypes: { CYP2D6: "*1/*1", CYP2C19: "*1/*1", CYP2B6: "*1/*1" },
    testingMethod: "sequencing_plus_cnv",
    currentMedications: [],
    currentMedicationListKnown: true,
    riskFactors: lowRisk,
    preferences: {},
    priorTrials: [],
    priorTreatmentHistoryKnown: true,
    ...overrides
  };
}

describe("ClinPGx import artifacts", () => {
  it("loads generated rules, generated source metadata, and a manifest", () => {
    const summary = getClinpgxDeveloperSummary();
    expect(generatedClinpgxRules.length).toBeGreaterThan(0);
    expect(summary.generatedPgxRules).toBe(generatedClinpgxRules.length);
    expect(summary.normalizedImpacts).toBe((impacts.records ?? []).length);
    expect(manifest.source).toContain("ClinPGx");
    expect(manifest.generatedRules).toBe(generatedClinpgxRules.length);
    for (const rule of generatedClinpgxRules) expect(sourceById[rule.evidence.source_id]).toBeDefined();
  });

  it("keeps local fallback rules but supersedes exact generated PGx overlaps at runtime", () => {
    expect(supersededLocalPgxRules.length).toBeGreaterThan(0);
    expect(supersededLocalPgxRules.some((item) => item.localRule.rule_id.includes("cyp2c19_pm"))).toBe(true);
  });

  it("evaluates a patient using source-backed generated rules without live API calls", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*1/*1", CYP2C19: "*2/*2", CYP2B6: "*1/*1" } }));
    const escitalopram = report.results.find((item) => item.drugId === "escitalopram")!;
    expect(escitalopram.rulesFired.some((rule) => rule.generatedFrom === "clinpgx" && rule.sourceObjectId)).toBe(true);
    expect(escitalopram.explanation.flatMap((block) => block.items ?? []).join(" ")).toContain("source-backed PGx rule");
  });
});
