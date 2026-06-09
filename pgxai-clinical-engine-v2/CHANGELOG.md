# Changelog

## 2.0.0 - PGxAI Clinical Engine v2

### Added

- Modular PGx engine under `lib/pgx-engine`.
- External JSON rule/data files and schemas.
- Source registry with evidence tiers.
- CYP2D6, CYP2C19, and CYP2B6 diplotype resolution.
- Functional phenotype modeling via phenoconversion.
- Current medication normalization and inhibitor/category tagging.
- Pathway-weighted exposure model.
- Multidimensional drug scoring and confidence scoring.
- Safety hard stops and bucket overrides.
- Prior medication trial and dose-context effects.
- Missing-data impacts and uncertainty warnings.
- Counterfactual explanations.
- Answer-quality language guardrails.
- Rule, coverage, and source developer pages.
- Rule and coverage validators.
- Engine and golden clinical tests.

### Changed

- PGxAI UI now consumes the v2 engine output shape.
- Ranking table and detail cards now show bucket, final score, confidence, reasons, warnings, rules, phenotypes, missing data, and score breakdown.
- Educational disclaimer and report language were tightened.

### Removed

- Duplicate legacy rule engine logic as the active decision path.
- Hardcoded UI-driven scoring assumptions where replaced by external rules/data.

## ClinPGx import pipeline

- Added build-time ClinPGx / PharmGKB / CPIC-style import scripts under `scripts/clinpgx/`.
- Added local fixture mode for offline generation and deterministic tests.
- Added normalized imported gene-drug impacts and generated ClinPGx-backed PGx rule/source JSON.
- Updated rule loading so generated ClinPGx-backed PGx rules take runtime priority over exact local demo fallback overlaps.
- Added curation maps, evidence policy, import manifest, validation script, reports, developer UI updates, and tests.
- Preserved the existing local engine, local fallback rule files, UI, and educational/non-prescriptive guardrails.
