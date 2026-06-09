# Rule Authoring Guide

Rules live in `lib/pgx-engine/data/rules/*.json`. Data-driven rules are preferred over hardcoded UI logic.

## Rule files

- `pgx_rules.json` — single gene-drug rules
- `combined_rules.json` — multi-gene rules
- `phenoconversion_rules.json` — medication-driven functional phenotype conversion
- `clinical_safety_rules.json` — QT, seizure, hepatic, renal, bleeding, serotonin, pregnancy/lactation, bipolar/mania, overdose, falls, hyponatremia, and anticholinergic cautions
- `preference_rules.json` — lower-priority patient preference effects
- `contraindication_rules.json` — hard safety gates such as MAOI combinations
- `answer_quality_rules.json` — language guardrails

## Required scoring-rule fields

Every scoring rule needs:

```json
{
  "rule_id": "unique_rule_id_v1",
  "layer": "pgx",
  "drug": "sertraline",
  "drug_class": "SSRI",
  "conditions": { "all": [] },
  "effect": {},
  "recommendation": {
    "bucketImpact": "use_with_caution",
    "action": "review_context",
    "patientText": "Patient-safe explanation.",
    "clinicianText": "Audit-oriented explanation."
  },
  "evidence": {
    "level": "moderate",
    "source_id": "mechanistic_cyp_pathways",
    "source_version": "2.0.0",
    "confidence": "medium"
  },
  "explainability": {
    "mechanism": "Mechanism text",
    "expectedEffect": "Expected direction",
    "riskType": "toxicity_exposure"
  },
  "last_reviewed": "2026-05-14"
}
```

Use either `drug` or `drug_class` depending on scope. Use `affected_gene` for phenoconversion rules or when the rule should be suppressed unless the drug has that pathway.

## Conditions

Supported condition examples:

```json
{ "gene": "CYP2C19", "phenotype": "poor", "phenotypeType": "functional" }
{ "gene": "CYP2D6", "phenotypeIn": ["poor", "intermediate"] }
{ "riskFactor": "qtRisk", "value": "yes" }
{ "preference": "avoidSedation", "value": true }
{ "medicationCategory": "strong_cyp2d6_inhibitor" }
{ "currentMedication": "bupropion" }
{ "drugFlag": "sedation", "valueIn": ["moderate", "high"] }
{ "missingField": "CYP2C19" }
```

Combine conditions with `all`, `any`, nested `allOf`, or nested `anyOf`.

## Effects

Effects are numeric score deltas or bucket overrides:

```json
{
  "metabolismFitDelta": -20,
  "exposureRiskDelta": 25,
  "efficacyRiskDelta": 0,
  "interactionRiskDelta": 5,
  "clinicalSafetyDelta": -10,
  "preferenceFitDelta": 0,
  "evidenceConfidenceDelta": 5,
  "missingDataPenaltyDelta": 0,
  "bucketOverride": "clinical_review_required",
  "hardStop": false
}
```

Keep numeric deltas between -100 and +100. Positive exposure/efficacy/interaction deltas are worse. Positive metabolism/safety/preference/evidence deltas are better.

## Buckets

Allowed bucket impacts:

```text
preferred
reasonable
reasonable_with_monitoring
use_with_caution
clinical_review_required
consider_alternative
avoid
insufficient_information
```

Use `avoid` and `clinical_review_required` sparingly and only when the rule is safety-critical or strongly cautionary. Preferences should usually use modest score deltas and `reasonable`/`reasonable_with_monitoring`, not hard overrides.

## Patient-safe wording

Do not write:

- “you should take”
- “best medication”
- “guaranteed response”
- “will work”
- “safe”
- “no risk”

Prefer:

- “more PGx-compatible in this prototype”
- “may require clinical review”
- “consider discussing with a clinician”
- “educational decision-support output”
- “confidence is limited because...”

## Validate rules

Run:

```bash
npm run validate:rules
npm run test:coverage
npm test
```

`validate-rules.mjs` checks unique IDs, valid drugs/genes/phenotypes/source IDs, score delta ranges, source versions, hard-stop explanations, and required text fields.

`validate-coverage.mjs` checks that required core rules exist and reports fallback-only drug-gene zones.

## Adding a new source

Add the source to `lib/pgx-engine/data/sources.json` before referencing it from rules. Include:

- `source_id`
- name
- organization
- source type
- version
- evidence tier
- last reviewed date
- notes

Do not inflate `evidence_tier`. Use `local_demo` or `mechanistic` for heuristic rules.

## Generated rule authoring and curation

Do not edit generated ClinPGx-backed rules by hand unless you also document the change in curation files. Prefer one of these paths:

1. Update source mappings in `lib/pgx-engine/data/curation/`.
2. Add source IDs to `excluded-imports.json` when records should be skipped.
3. Add documented overrides to `rule-overrides.json` if a generated record needs explicit curation.
4. Re-run `npm run refresh:rules -- --fixtures` or the live sync workflow.
5. Review `reports/clinpgx-import/` before committing generated JSON.

Generated patient-facing text must remain educational and non-prescriptive. Avoid phrases such as “you should take”, “best medication”, “guaranteed”, “will work”, “safe”, “no risk”, and “cure”. Prefer language such as “may warrant clinical review”, “educational decision-support output”, “source-backed PGx rule”, and “not a substitute for medical advice”.

Generated rules must include source trace fields: `generatedFrom`, `sourceObjectId`, `sourceObjectType`, evidence source ID, source version, review flag, and last-reviewed date.
