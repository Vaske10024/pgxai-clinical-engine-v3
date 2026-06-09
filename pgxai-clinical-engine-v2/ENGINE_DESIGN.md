# Engine Design

PGxAI Clinical Engine v2 uses a deterministic, transparent, evidence-aware reasoning engine. It is intentionally conservative: it ranks relative compatibility in an educational prototype rather than making prescribing decisions.

## Design goals

- Keep UI and engine concerns separate.
- Move clinical logic out of React components.
- Store rules and sources in external JSON files.
- Make every score explainable by rule, pathway model, or missing-data penalty.
- Keep safety gates stronger than preferences or numerical score bonuses.
- Never create high confidence when critical inputs are missing.

## Main pipeline

`evaluatePatient(input)` is the main entrypoint.

1. `inputNormalizer.ts` normalizes patient input and creates safe defaults.
2. `medicationNormalizer.ts` normalizes medication strings and tags important categories.
3. `genotypeResolver.ts` maps star-allele diplotypes to genetic phenotypes.
4. `phenoconversion.ts` applies external phenoconversion rules to produce functional phenotypes.
5. `scorer.ts` estimates pathway-weighted clearance and baseline multidimensional scores.
6. `ruleMatcher.ts` matches external rules to the patient/drug context.
7. `scorer.ts` applies evidence-weighted rule effects.
8. `missingData.ts` adds structured uncertainty penalties.
9. `safetyGate.ts` applies bucket overrides and hard stops.
10. `explanationBuilder.ts` and `counterfactuals.ts` build user-facing and audit explanations.
11. `ranker.ts` ranks by bucket severity, final score, confidence, and drug name.
12. `audit.ts` applies answer-quality guardrails.

## Genetic and functional phenotype model

The engine distinguishes:

- **Genetic phenotype:** direct result of diplotype resolution.
- **Functional phenotype:** phenotype after drug-drug-interaction phenoconversion.

Example: CYP2D6 `*1/*1` resolves to genetic normal metabolizer. If bupropion is in the current medication list, the phenoconversion layer models CYP2D6 function as reduced and uses the functional phenotype in drug scoring.

## Diplotype support

Minimum mapped examples include:

- CYP2D6: `*1/*1`, `*1/*4`, `*4/*4`, `*10/*10`, `*1xN/*1`, `*5`
- CYP2C19: `*1/*1`, `*1/*2`, `*2/*2`, `*1/*17`, `*17/*17`, `*2/*17`
- CYP2B6: simplified common-function/reduced-function examples

Unsupported or no-call diplotypes resolve to `unknown` or `indeterminate` and lower confidence instead of being silently treated as normal.

## Pathway-weight model

Each drug has pathway weights in `drugs.json`, for example:

```json
{
  "CYP2C19": 0.35,
  "CYP2B6": 0.30,
  "CYP2D6": 0.10,
  "CYP3A4": 0.10,
  "other": 0.15
}
```

Phenotypes map to activity multipliers:

```ts
poor: 0.10
intermediate: 0.50
normal: 1.00
rapid: 1.35
ultrarapid: 1.75
unknown: null
```

The engine estimates:

```text
effective_clearance = sum(pathway_weight * phenotype_activity)
exposure_index = 1 / effective_clearance
```

Unknown genes are assumed normal only for the point estimate, and separately create missing-data penalties. Guideline and safety rules override heuristic pathway estimates.

## Score dimensions

Each `DrugScore` contains:

- `metabolismFit` — higher is better
- `exposureRisk` — higher is worse
- `efficacyRisk` — higher is worse
- `interactionRisk` — higher is worse
- `clinicalSafety` — higher is better
- `preferenceFit` — higher is better
- `evidenceConfidence` — higher is better
- `missingDataPenalty` — subtracted from final score

Final score:

```text
0.30 * metabolismFit
+ 0.18 * (100 - exposureRisk)
+ 0.14 * (100 - efficacyRisk)
+ 0.14 * (100 - interactionRisk)
+ 0.12 * clinicalSafety
+ 0.07 * preferenceFit
+ 0.05 * evidenceConfidence
- missingDataPenalty
```

Confidence score is derived from evidence confidence, missing-data penalties, and safety uncertainty.

## Rule priority

Rules affect the engine in this order conceptually:

1. Contraindication and hard-stop safety rules
2. High-confidence PGx guideline-like rules
3. Combined gene rules
4. Phenoconversion-driven functional phenotype changes
5. Clinical safety cautions
6. Pathway model estimates
7. Prior-treatment context
8. Dose-context caution
9. Patient preferences
10. Missing-data/answer-quality guardrails

Preferences can reorder close options, but they cannot override a hard stop or major safety concern.

## Evidence weighting

Rules are weighted by source tier:

```ts
guideline_high: 1.00
guideline_moderate: 0.80
label: 0.75
pharmgkb_annotation: 0.65
pk_study: 0.55
mechanistic: 0.35
local_demo: 0.15
```

Clinical safety and contraindication rules have a floor so safety rules remain influential even when represented by label/demo metadata.

## Missing data model

Missing or uncertain inputs create structured `MissingDataImpact` objects. Examples:

- missing CYP2D6
- missing CYP2C19
- missing CYP2B6 where relevant
- current medications not reviewed
- clinical safety factors unknown
- dose context missing
- prior treatment history unavailable

Missing data lowers confidence and appears in both the report-level warnings and drug detail cards.

## Explanation model

Each result includes layered explanations:

- patient-level summary
- score breakdown
- rules fired
- audit/clinician explanation
- counterfactuals

Counterfactuals describe what could change the result, such as adding CYP2B6, confirming current medications, or changing a functional phenotype assumption.

## Generated ClinPGx-backed PGx rules

The engine now supports generated local PGx rules from ClinPGx / PharmGKB / CPIC-style structured data. The import pipeline is intentionally separated from runtime evaluation:

```text
source API or fixture snapshots -> raw cache -> normalized gene-drug impacts -> generated rule JSON -> validation -> local engine load
```

At runtime, `ruleLoader.ts` loads generated ClinPGx-backed PGx rules first, then active local PGx fallback rules, then combined, phenoconversion, clinical safety, contraindication, preference, and answer-quality rules. Exact local PGx fallback overlaps are superseded by generated rules but remain in the repository and are reported.

The neutral intermediate model is `ImportedGeneDrugImpact`. It preserves source object type, source ID, source version, source URL, drug, gene, phenotype, mechanism, impact direction, impact magnitude, evidence tier, confidence, and review flags. Engine rules are generated only after this normalization step.

The source supplies PGx concepts and traceability. PGxAI owns scoring policy, confidence weights, bucket mapping, explanation language, safety caps, and UI behavior.
