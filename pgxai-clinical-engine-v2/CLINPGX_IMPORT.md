# ClinPGx / PharmGKB / CPIC import pipeline

This project now supports a build-time import pipeline that converts ClinPGx / PharmGKB / CPIC-style structured data into local PGxAI rule files.

The runtime engine remains local:

```text
ClinPGx / PharmGKB / CPIC source data
-> raw cache
-> normalized gene-drug impacts
-> generated PGxAI rules
-> validation and reports
-> local patient evaluation
```

Patient evaluation does not call ClinPGx live and does not send patient data to any source API.

## Main commands

```bash
npm run sync:clinpgx -- --fixtures
npm run build:clinpgx-rules
npm run validate:clinpgx
npm run refresh:rules -- --fixtures
```

`--fixtures` uses small bundled ClinPGx-shaped snapshots so the importer and tests work without network access. Running without `--fixtures` attempts the configured PharmGKB API endpoints first and falls back to fixtures if live access fails.

## Generated files

Generated runtime files live in:

```text
lib/pgx-engine/data/generated/
  clinpgx_pgx_rules.generated.json
  clinpgx_sources.generated.json
  clinpgx_gene_drug_impacts.generated.json
```

Import working files and manifest live in:

```text
lib/pgx-engine/data/imported/clinpgx/
  raw/
  normalized/
  generated/
  manifest.json
```

Reports are written to:

```text
reports/clinpgx-import/
  import-summary.md
  skipped-records.md
  requires-review.md
  generated-rule-diff.md
  antidepressant-coverage.md
```

## Curation maps

Curation files live in `lib/pgx-engine/data/curation/`:

- `drug-map.json` maps PGxAI drug IDs to source names and IDs.
- `gene-map.json` normalizes source gene symbols.
- `phenotype-map.json` normalizes metabolizer phenotype terms.
- `evidence-policy.json` maps normalized impact direction and magnitude to PGxAI score deltas.
- `rule-overrides.json` is reserved for documented manual overrides.
- `excluded-imports.json` lists source record IDs that should be skipped with an explicit report entry.

ClinPGx/PharmGKB-style source data supplies PGx knowledge and source metadata. PGxAI owns numeric scoring, bucket logic, explanation formatting, confidence handling, and educational language guardrails.

## Conflict handling

Generated ClinPGx-backed PGx rules are loaded before local PGx fallback rules. If a generated rule and a local demo rule target the same drug, gene, phenotype, and layer, the generated rule wins at runtime and the local rule remains in the repository as a documented fallback. Superseded local rules are listed in `reports/clinpgx-import/generated-rule-diff.md` and on the `/rules` developer page.

If two imported rules disagree for the same drug/gene/phenotype, both may be retained only when they represent different mechanisms; otherwise lower-priority duplicates are suppressed and reported. Rules that require curation are marked with `requiresHumanReview`.

## Validation

`npm run validate:clinpgx` checks generated JSON, source attribution, valid drug/gene/phenotype references, source object traceability, safe educational language, skipped-record reporting, review reporting, and local PGx fallback validity.

