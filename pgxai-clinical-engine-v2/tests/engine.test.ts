import { describe, expect, it } from "vitest";
import { evaluatePatient, resolveDiplotype } from "@/lib/pgx-engine";
import type { PatientInput, PriorMedicationTrial, RiskFactors } from "@/lib/pgx-engine/types";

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

function base(overrides: Partial<PatientInput> = {}): PatientInput {
  return {
    mode: "detailed",
    genotypes: {
      CYP2D6: "*1/*1",
      CYP2C19: "*1/*1",
      CYP2B6: "*1/*1"
    },
    testingMethod: "sequencing_plus_cnv",
    currentMedications: [],
    currentMedicationListKnown: true,
    riskFactors: lowRisk,
    preferences: {},
    priorTrials: [],
    priorTreatmentHistoryKnown: true,
    doseContext: { doseRangePosition: "unknown", titrationSpeed: "normal" },
    ...overrides
  };
}

function resultFor(input: PatientInput, drugId: string) {
  const report = evaluatePatient(input);
  const result = report.results.find((item) => item.drugId === drugId);
  expect(result, `Expected result for ${drugId}`).toBeDefined();
  return { report, result: result! };
}

describe("genotype resolution", () => {
  it("maps core CYP2D6 and CYP2C19 diplotypes with confidence and assumptions", () => {
    expect(resolveDiplotype("CYP2D6", "*1/*4", "panel_genotyping").phenotype).toBe("intermediate");
    expect(resolveDiplotype("CYP2D6", "*4/*4", "panel_genotyping").phenotype).toBe("poor");
    expect(resolveDiplotype("CYP2D6", "*1xN/*1", "sequencing_plus_cnv").phenotype).toBe("ultrarapid");

    const cyp2c19 = resolveDiplotype("CYP2C19", "*2/*17", "panel_genotyping");
    expect(cyp2c19.phenotype).toBe("intermediate");
    expect(cyp2c19.warnings.join(" ").toLowerCase()).toContain("uncertain");
  });
});

describe("clinical engine scoring and guardrails", () => {
  it("CYP2D6 poor + CYP2C19 ultrarapid mentions both genes and avoids casual TCA preference", () => {
    const { report, result } = resultFor(
      base({ genotypes: { CYP2D6: "*4/*4", CYP2C19: "*17/*17", CYP2B6: "*1/*1" } }),
      "amitriptyline"
    );

    expect(report.pgxFindings.join(" ")).toContain("CYP2D6");
    expect(report.pgxFindings.join(" ")).toContain("CYP2C19");
    expect(["preferred", "reasonable"]).not.toContain(result.bucket);
    expect(result.rulesFired.some((rule) => rule.ruleId.includes("cyp2d6") || rule.ruleId.includes("cyp2c19"))).toBe(true);
  });

  it("bupropion phenoconverts CYP2D6 normal metabolizer and affects CYP2D6 substrate interpretation", () => {
    const { report, result } = resultFor(
      base({ currentMedications: ["bupropion"], currentMedicationListKnown: true }),
      "paroxetine"
    );

    expect(report.geneticPhenotypes.CYP2D6.phenotype).toBe("normal");
    expect(report.functionalPhenotypes.CYP2D6.phenotype).not.toBe(report.geneticPhenotypes.CYP2D6.phenotype);
    expect(report.phenoconversionWarnings.some((warning) => warning.affectedGene === "CYP2D6")).toBe(true);
    expect(result.rulesFired.some((rule) => rule.layer === "pgx" && rule.gene === "CYP2D6")).toBe(true);
    expect(result.interactionRisk).toBeGreaterThanOrEqual(20);
  });

  it("missing CYP2C19 reduces confidence for citalopram, escitalopram, sertraline, and TCAs", () => {
    const report = evaluatePatient(base({ genotypes: { CYP2D6: "*1/*1", CYP2B6: "*1/*1" } }));
    for (const drugId of ["citalopram", "escitalopram", "sertraline", "amitriptyline"]) {
      const result = report.results.find((item) => item.drugId === drugId);
      expect(result, drugId).toBeDefined();
      expect(result!.missingData.some((item) => item.missingField === "CYP2C19")).toBe(true);
      expect(result!.confidenceScore).toBeLessThan(85);
    }
    expect(report.missingDataWarnings.some((item) => item.missingField === "CYP2C19")).toBe(true);
  });

  it("seizure risk prevents bupropion from being preferred", () => {
    const { result } = resultFor(base({ riskFactors: { ...lowRisk, seizureRisk: "yes" } }), "bupropion");
    expect(result.bucket).toBe("avoid");
    expect(result.clinicalSafety).toBeLessThan(45);
    expect(result.rulesFired.some((rule) => rule.ruleId === "safety_bupropion_seizure_history_hard_stop_v1")).toBe(true);
  });

  it("QT risk downgrades citalopram and escitalopram with safety warnings", () => {
    const report = evaluatePatient(base({ riskFactors: { ...lowRisk, qtRisk: "yes" } }));
    for (const drugId of ["citalopram", "escitalopram"]) {
      const result = report.results.find((item) => item.drugId === drugId)!;
      expect(["clinical_review_required", "use_with_caution", "consider_alternative", "avoid"]).toContain(result.bucket);
      expect(result.warnings.some((warning) => warning.message.toLowerCase().includes("qt"))).toBe(true);
      expect(result.clinicalSafety).toBeLessThan(85);
    }
  });

  it("prior severe adverse event creates a clinical-review flag for the affected drug", () => {
    const priorTrials: PriorMedicationTrial[] = [
      { drug: "sertraline", durationWeeks: 8, response: "unknown", adverseEffects: ["severe agitation"], severeAdverseEvent: true }
    ];
    const { result } = resultFor(base({ priorTrials }), "sertraline");

    expect(["clinical_review_required", "use_with_caution", "consider_alternative"]).toContain(result.bucket);
    expect(result.rulesFired.some((rule) => rule.ruleId === "prior_severe_adverse_event_sertraline")).toBe(true);
  });

  it("preferences can adjust close options but cannot override safety hard stops", () => {
    const report = evaluatePatient(
      base({
        preferences: { avoidSexualSideEffects: true, preferEnergizingProfile: true },
        riskFactors: { ...lowRisk, seizureRisk: "yes" }
      })
    );
    const bupropion = report.results.find((item) => item.drugId === "bupropion")!;
    expect(bupropion.rulesFired.some((rule) => rule.layer === "preference")).toBe(true);
    expect(bupropion.bucket).toBe("avoid");
  });
});
