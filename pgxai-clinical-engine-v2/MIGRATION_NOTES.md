# Migration Notes

## Project name

The merged project is named `pgxai-clinical-engine-v2`.

## Source projects

- `PGxAI_fixed_rankings(2).zip` was used as the base app and UI/product shell.
- `pgx_antidepressant_explorer_web_demo(3).zip` was used as the stronger reasoning/rule-system reference.

## Major changes

- Replaced the old simplified ranking engine with the canonical `lib/pgx-engine` TypeScript module.
- Removed duplicate/conflicting legacy rule logic and converted legacy entrypoints under `lib/engine` into re-exports.
- Added external JSON data registries for drugs, genes, alleles, pathways, sources, rules, and schemas.
- Added CYP2B6 support and optional secondary gene infrastructure.
- Added phenoconversion that changes functional phenotype used in scoring.
- Added pathway-weighted exposure modeling.
- Added multidimensional score breakdown and confidence score.
- Added clinical safety, contraindication, preference, prior-history, dose-context, missing-data, and answer-quality layers.
- Expanded antidepressant coverage to 18 medications.
- Added developer pages for rules, coverage, and sources.
- Added validators and golden tests.
- Updated UI result tables/cards to show final score, confidence, bucket, top reasons, warnings, rules fired, missing data, and counterfactuals.
- Updated language to emphasize educational decision support rather than direct clinical instruction.

## Compatibility notes

Existing UI code importing from `@/lib/engine/evaluatePatient` or `@/lib/types` continues to work through compatibility re-exports. New code should import from `@/lib/pgx-engine` directly.

## Validation performed

- `npm run validate:rules` passed
- `npm run test:coverage` passed
- `npm test` passed
- `npm run lint` passed
- `npm run build` passed

## Known gaps

- Rule content is not a complete clinical knowledge base.
- Medication normalization is a prototype list, not RxNorm-backed.
- Dose context influences caution and confidence but does not provide dosing instructions.
- Clinical use would require expert review, source verification, governance, audit persistence, and validation.

## Migration: generated ClinPGx-backed PGx rules

Existing local PGx rules remain in `lib/pgx-engine/data/rules/pgx_rules.json`. New generated PGx rules live in `lib/pgx-engine/data/generated/clinpgx_pgx_rules.generated.json` and are loaded before active local fallback PGx rules. Runtime exact overlaps are resolved by `ruleLoader.ts`; generated rules are not merged into the local prototype rule file.

To refresh generated rules in an offline environment, run:

```bash
npm run refresh:rules -- --fixtures
```

Review reports in `reports/clinpgx-import/` after each refresh.
