import { describe, expect, it } from "vitest";
import { evaluatePatient } from "@/lib/pgx-engine";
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

describe("golden clinical scenarios", () => {
  it("CYP2D6 poor + CYP2C19 ultrarapid uses cautionary language for CYP2D6 substrates and TCAs", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*4/*4", CYP2C19: "*17/*17", CYP2B6: "*1/*1" } }));
    const ids = ["paroxetine", "venlafaxine", "amitriptyline", "nortriptyline"];
    for (const id of ids) {
      const item = report.results.find((r) => r.drugId === id)!;
      expect(["preferred", "reasonable"]).not.toContain(item.bucket);
      expect(item.summaryExplanation.toLowerCase()).not.toContain("best medication");
    }
  });

  it("current bupropion creates explicit phenoconversion explanation", () => {
    const report = evaluatePatient(patient({ currentMedications: ["bupropion"] }));
    expect(report.phenoconversionWarnings.length).toBeGreaterThan(0);
    expect(report.pgxFindings.join(" ").toLowerCase()).toContain("functional");
  });

  it("missing medications and dose context reduce confidence without guessing", () => {
    const report = evaluatePatient(patient({ currentMedicationListKnown: false, doseContext: undefined }));
    expect(report.missingDataWarnings.some((item) => item.missingField === "currentMedications")).toBe(true);
    expect(report.missingDataWarnings.some((item) => item.missingField === "doseContext")).toBe(true);
    expect(report.results[0].confidenceScore).toBeLessThan(90);
  });

  it("bleeding-risk context with SSRI/SNRI plus NSAID produces safety warnings", () => {
    const report = evaluatePatient(patient({ currentMedications: ["ibuprofen"], riskFactors: { ...lowRisk, bleedingRisk: "yes" } }));
    const sertraline = report.results.find((item) => item.drugId === "sertraline")!;
    expect(sertraline.rulesFired.some((rule) => rule.ruleId.includes("bleeding"))).toBe(true);
    expect(sertraline.warnings.some((warning) => warning.message.toLowerCase().includes("bleeding"))).toBe(true);
  });

  it("answer text uses educational guardrails", () => {
    const report = evaluatePatient(patient());
    expect(report.disclaimer.toLowerCase()).toContain("not medical advice");
    for (const result of report.results.slice(0, 5)) {
      expect(result.summaryExplanation.toLowerCase()).not.toContain("you should take");
      expect(result.summaryExplanation.toLowerCase()).not.toContain("guaranteed");
    }
  });
});

describe("gene-first generated ClinPGx-backed scenarios", () => {
  it("CYP2C19 poor + escitalopram triggers generated source-backed PGx review", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*1/*1", CYP2C19: "*2/*2", CYP2B6: "*1/*1" } }));
    const escitalopram = report.results.find((item) => item.drugId === "escitalopram")!;
    expect(escitalopram.rulesFired.some((rule) => rule.generatedFrom === "clinpgx" && rule.gene === "CYP2C19")).toBe(true);
    expect(["preferred", "reasonable"]).not.toContain(escitalopram.bucket);
  });

  it("CYP2C19 ultrarapid + citalopram triggers generated lower-exposure PGx review", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*1/*1", CYP2C19: "*17/*17", CYP2B6: "*1/*1" } }));
    const citalopram = report.results.find((item) => item.drugId === "citalopram")!;
    expect(citalopram.rulesFired.some((rule) => rule.generatedFrom === "clinpgx" && rule.gene === "CYP2C19")).toBe(true);
    expect(citalopram.efficacyRisk).toBeGreaterThanOrEqual(20);
  });

  it("CYP2D6 poor + paroxetine triggers generated PGx rule", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*4/*4", CYP2C19: "*1/*1", CYP2B6: "*1/*1" } }));
    const paroxetine = report.results.find((item) => item.drugId === "paroxetine")!;
    expect(paroxetine.rulesFired.some((rule) => rule.generatedFrom === "clinpgx" && rule.gene === "CYP2D6")).toBe(true);
    expect(["preferred", "reasonable"]).not.toContain(paroxetine.bucket);
  });

  it("CYP2D6 poor + venlafaxine triggers generated metabolite-balance review", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*4/*4", CYP2C19: "*1/*1", CYP2B6: "*1/*1" } }));
    const venlafaxine = report.results.find((item) => item.drugId === "venlafaxine")!;
    expect(venlafaxine.rulesFired.some((rule) => rule.generatedFrom === "clinpgx" && rule.expectedEffect?.includes("metabolite"))).toBe(true);
  });

  it("CYP2D6 poor + CYP2C19 poor + TCA fires multiple gene-first signals", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*4/*4", CYP2C19: "*2/*2", CYP2B6: "*1/*1" } }));
    const amitriptyline = report.results.find((item) => item.drugId === "amitriptyline")!;
    expect(amitriptyline.rulesFired.filter((rule) => rule.generatedFrom === "clinpgx").length).toBeGreaterThanOrEqual(2);
    expect(amitriptyline.rulesFired.some((rule) => rule.layer === "combined")).toBe(true);
    expect(["preferred", "reasonable"]).not.toContain(amitriptyline.bucket);
  });

  it("CYP2B6 unknown reduces confidence for relevant modeled drugs", () => {
    const report = evaluatePatient(patient({ genotypes: { CYP2D6: "*1/*1", CYP2C19: "*1/*1", CYP2B6: "unknown" } }));
    const bupropion = report.results.find((item) => item.drugId === "bupropion")!;
    expect(bupropion.missingData.some((item) => item.missingField === "CYP2B6")).toBe(true);
    expect(bupropion.confidenceScore).toBeLessThan(90);
  });
});
