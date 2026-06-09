import { describe, expect, it } from "vitest";
import { generatedClinpgxRules, ruleSets } from "@/lib/pgx-engine/core/ruleLoader";

const unsafe = [/you should take/i, /best medication/i, /guaranteed/i, /will work/i, /\bsafe\b/i, /no risk/i, /\bcure\b/i];

describe("generated ClinPGx rules", () => {
  it("have unique IDs and source attribution", () => {
    const ids = new Set<string>();
    for (const rule of generatedClinpgxRules) {
      expect(ids.has(rule.rule_id)).toBe(false);
      ids.add(rule.rule_id);
      expect(rule.generatedFrom).toBe("clinpgx");
      expect(rule.sourceObjectId).toBeTruthy();
      expect(rule.sourceObjectType).toBeTruthy();
      expect(rule.evidence.source_id).toMatch(/^clinpgx_/);
    }
  });

  it("uses educational, non-prescriptive wording", () => {
    for (const rule of generatedClinpgxRules) {
      const text = `${rule.recommendation.patientText} ${rule.recommendation.clinicianText}`;
      for (const pattern of unsafe) expect(text).not.toMatch(pattern);
      expect(text).toMatch(/prototype|educational|clinician|review|app-specific/i);
    }
  });

  it("improves explicit PGx coverage beyond local fallback loading", () => {
    expect(generatedClinpgxRules.length).toBeGreaterThan(0);
    expect(ruleSets.pgx.some((rule) => rule.generatedFrom === "clinpgx")).toBe(true);
    expect(generatedClinpgxRules.some((rule) => rule.drug === "escitalopram" && JSON.stringify(rule.conditions).includes("CYP2C19"))).toBe(true);
    expect(generatedClinpgxRules.some((rule) => rule.drug === "bupropion" && JSON.stringify(rule.conditions).includes("CYP2B6"))).toBe(true);
  });
});
