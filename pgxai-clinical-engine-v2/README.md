# PGxAI Clinical Engine v2

PGxAI Clinical Engine v2 is a merged, upgraded educational prototype for pharmacogenomic antidepressant ranking. It keeps the stronger PGxAI product shell and Next.js user experience, while replacing the original simplified ranking logic with a modular evidence-aware PGx clinical reasoning engine inspired by the antidepressant expert-system reference project.

> **Safety scope:** This is a research and education decision-support prototype, not medical advice. It does not diagnose, prescribe, guarantee response, or replace clinician judgment. Outputs describe relative PGx compatibility in this prototype and require professional interpretation before any clinical action.

## What was merged

- **From PGxAI:** Next.js app shell, landing/simple/detailed/compare workflows, reusable Tailwind UI components, report export/print actions, product framing, and explainable result cards.
- **From `pgx_antidepressant_explorer_web_demo`:** richer rule-engine concepts, external rule files, rule-layer separation, source/evidence modeling, golden clinical scenario testing, and conservative PGx clinical reasoning patterns.
- **New in v2:** a canonical TypeScript engine under `lib/pgx-engine`, JSON rule/data registries, validation scripts, expanded antidepressant coverage, CYP2B6 support, phenoconversion, multidimensional scoring, missing-data confidence penalties, safety hard stops, prior-trial/dose-context handling, developer rule views, and answer-quality guardrails.

## Antidepressant coverage

The project includes 18 antidepressants:

- SSRIs: citalopram, escitalopram, sertraline, fluoxetine, fluvoxamine, paroxetine
- SNRIs: venlafaxine, duloxetine, desvenlafaxine
- TCAs: amitriptyline, nortriptyline, imipramine, clomipramine, doxepin
- Atypical/other: bupropion, mirtazapine, vortioxetine, trazodone

Coverage depth varies by drug. CPIC-style PGx rules are modeled more explicitly for SSRIs and TCAs, while drugs with weaker or less direct PGx actionability use lower-confidence pathway fallback logic and conservative wording.

## Inputs supported

The UI and engine support:

- CYP2D6, CYP2C19, and CYP2B6 diplotypes/genotypes
- Optional current medication list for drug-drug interaction and phenoconversion modeling
- Clinical risk factors, including QT risk, seizure risk, hepatic/renal impairment, pregnancy/lactation, bipolar/mania history, bleeding risk, overdose risk, elderly/fall risk, and eating-disorder history
- Patient preferences such as avoiding sedation, weight gain, sexual side effects, nausea, activation/anxiety, and anticholinergic effects
- Prior antidepressant trials with response, duration, dose, adverse effects, and severe adverse event flags
- Dose context with dose-range position and titration speed

## Outputs produced

Each drug result includes:

- ranked position
- recommendation bucket
- final score and confidence score
- metabolism fit, exposure risk, efficacy risk, interaction risk, clinical safety, preference fit, evidence confidence, and missing-data penalty
- genetic and functional phenotypes
- rules fired
- warnings
- missing-data impacts
- top reasons
- layered explanations
- counterfactual “what would change this result?” notes
- source/evidence categories

Recommendation buckets are intentionally cautious:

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

The UI avoids direct clinical instruction language such as “you should take” or “best medication.”

## Architecture

```text
app/
  page.tsx
  simple/page.tsx
  detailed/page.tsx
  compare/page.tsx
  methodology/page.tsx
  roadmap/page.tsx
  rules/page.tsx
  rules/coverage/page.tsx
  rules/sources/page.tsx
components/
  forms/
  layout/
  pages/
  results/
  ui/
lib/
  pgx-engine/
    index.ts
    evaluatePatient.ts
    rankDrugs.ts
    explain.ts
    core/
      inputNormalizer.ts
      genotypeResolver.ts
      phenotypeResolver.ts
      activityScore.ts
      phenoconversion.ts
      medicationNormalizer.ts
      ruleLoader.ts
      ruleMatcher.ts
      scorer.ts
      ranker.ts
      confidence.ts
      safetyGate.ts
      explanationBuilder.ts
      counterfactuals.ts
      missingData.ts
      audit.ts
    data/
      genes.json
      drugs.json
      pathways.json
      sources.json
      alleles/
      rules/
      schemas/
lib/engine/
  compatibility re-exports to the v2 engine
scripts/
  validate-rules.mjs
  validate-coverage.mjs
tests/
  engine.test.ts
  golden.test.ts
```

`lib/pgx-engine` is the canonical engine. The legacy `lib/engine` entrypoints now re-export v2 functionality so older UI imports do not keep a conflicting second engine alive.

## Engine overview

The engine pipeline is:

1. Normalize patient inputs and medication names.
2. Resolve genetic phenotypes from CYP2D6/CYP2C19/CYP2B6 diplotypes.
3. Apply phenoconversion rules to create functional phenotypes.
4. Estimate pathway-weighted clearance/exposure for each drug.
5. Match external JSON rules across PGx, combined, phenoconversion, clinical safety, preference, contraindication, prior-history, and dose-context layers.
6. Apply evidence-weighted score deltas.
7. Apply missing-data confidence penalties.
8. Apply hard safety gates and bucket overrides.
9. Build explanations, warnings, counterfactuals, and audit text.
10. Rank drugs by safety-gated score and confidence.

The final score uses multidimensional scoring rather than one single PGx score:

```text
finalScore =
  0.30 * metabolismFit
+ 0.18 * (100 - exposureRisk)
+ 0.14 * (100 - efficacyRisk)
+ 0.14 * (100 - interactionRisk)
+ 0.12 * clinicalSafety
+ 0.07 * preferenceFit
+ 0.05 * evidenceConfidence
- missingDataPenalty
```

Hard-stop and high-priority safety rules override the numerical score. For example, seizure-risk context prevents bupropion from ranking as preferred even when other dimensions are favorable.

See [ENGINE_DESIGN.md](./ENGINE_DESIGN.md) for details.

## Rule schema

Rules are externalized in `lib/pgx-engine/data/rules/*.json`. A scoring rule has this shape:

```json
{
  "rule_id": "pgx_escitalopram_cyp2c19_pm_v1",
  "layer": "pgx",
  "drug": "escitalopram",
  "conditions": {
    "all": [
      { "gene": "CYP2C19", "phenotype": "poor", "phenotypeType": "functional" }
    ]
  },
  "effect": {
    "metabolismFitDelta": -28,
    "exposureRiskDelta": 32,
    "clinicalSafetyDelta": -6
  },
  "recommendation": {
    "bucketImpact": "use_with_caution",
    "action": "review_exposure_context",
    "patientText": "CYP2C19 poor metabolism may increase exposure.",
    "clinicianText": "Reduced CYP2C19 function may increase escitalopram exposure; review dose and monitoring context."
  },
  "evidence": {
    "level": "high",
    "source_id": "cpic_sri_2023",
    "source_version": "2023",
    "confidence": "high"
  },
  "explainability": {
    "mechanism": "Reduced CYP2C19 metabolism",
    "expectedEffect": "higher plasma exposure",
    "riskType": "toxicity_exposure"
  },
  "last_reviewed": "2026-05-14"
}
```

Rule layers included:

- `pgx_rules.json`
- `combined_rules.json`
- `phenoconversion_rules.json`
- `clinical_safety_rules.json`
- `preference_rules.json`
- `contraindication_rules.json`
- `answer_quality_rules.json`

See [RULE_AUTHORING.md](./RULE_AUTHORING.md) for authoring and validation guidance.

## Source registry

`lib/pgx-engine/data/sources.json` stores versioned evidence metadata. Source tiers are weighted so stronger evidence has greater impact than weaker heuristics:

```ts
{
  guideline_high: 1.00,
  guideline_moderate: 0.80,
  label: 0.75,
  pharmgkb_annotation: 0.65,
  pk_study: 0.55,
  mechanistic: 0.35,
  local_demo: 0.15
}
```

The source registry is intentionally transparent. It does not imply the prototype is clinically validated.

## Developer rule views

The app includes developer-readable pages:

- `/rules` — list and filter rules by layer, drug, source, and evidence
- `/rules/coverage` — drug × gene coverage matrix and coverage notes
- `/rules/sources` — source registry, evidence tier, version, and review metadata

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Test and validation commands

```bash
npm run validate:rules
npm run test:engine
npm run test:golden
npm run test:coverage
npm run test
npm run lint
npm run build
```

Current validation status in this build:

- `npm run validate:rules` passed: 167 scoring rules + 6 answer-quality rules, 18 drugs, 7 sources
- `npm run test:coverage` passed
- `npm test` passed: 13 tests
- `npm run lint` passed
- `npm run build` passed

## Add a new drug

1. Add the drug to `lib/pgx-engine/data/drugs.json`.
2. Add pathway weights to the drug definition.
3. Add safety/tolerability flags.
4. Add source references to `sources.json` if needed.
5. Add PGx, safety, preference, or fallback rules as appropriate.
6. Run `npm run validate:rules`, `npm run test:coverage`, and `npm test`.
7. Add or update golden tests for clinically important scenarios.

## Add a new rule

1. Choose the correct rule file under `lib/pgx-engine/data/rules/`.
2. Use a unique `rule_id` with a version suffix such as `_v1`.
3. Reference an existing `drug`, `drug_class`, gene, phenotype, and `source_id`.
4. Keep score deltas within -100 to +100.
5. Use cautious patient-facing language.
6. Include clinician/audit explanation text and source version.
7. Run `npm run validate:rules`.

## Limitations

- This is not a certified medical device and must not be used for diagnosis, prescribing, or treatment decisions.
- Rules are simplified demonstrations inspired by public PGx concepts and the source projects; they are not a complete CPIC, DPWG, FDA, PharmGKB, PharmVar, RxNorm, or DailyMed implementation.
- Some drugs rely on lower-confidence pathway modeling because guideline-strength antidepressant PGx actionability is uneven across the class.
- Medication normalization is intentionally small and does not replace a real drug-interaction engine.
- Dose context changes confidence and caution level but does not provide dosing instructions.
- CYP2D6 copy-number and ambiguous diplotypes are simplified for prototype use.
- The UI is local-only and does not include authentication, audit persistence, FHIR/CDS Hooks, or clinician sign-off workflows.

## Future work

- Add full guideline ingestion and review workflow.
- Add PharmVar-backed allele definitions and CNV handling.
- Integrate RxNorm/DailyMed medication normalization.
- Add FHIR/CDS Hooks interfaces.
- Add versioned audit logs and rule provenance UI.
- Expand clinical scenario tests with expert-reviewed acceptance criteria.
- Add deployment hardening, authentication, and clinical governance.

## ClinPGx / PharmGKB / CPIC import support

The engine now includes a build-time ClinPGx import subsystem under `scripts/clinpgx/`. It imports ClinPGx / PharmGKB / CPIC-style structured data, caches raw records, normalizes them into neutral gene-drug impact records, converts those impacts into PGxAI rule JSON through a local evidence policy, validates the generated output, and loads the generated rules locally at runtime.

Runtime patient evaluation remains offline and local. Patient data is never sent to ClinPGx/PharmGKB during evaluation.

### Generated runtime files

```text
lib/pgx-engine/data/generated/clinpgx_pgx_rules.generated.json
lib/pgx-engine/data/generated/clinpgx_sources.generated.json
lib/pgx-engine/data/generated/clinpgx_gene_drug_impacts.generated.json
lib/pgx-engine/data/imported/clinpgx/manifest.json
```

### Run the app

```bash
npm install
npm run dev
```

### Refresh ClinPGx-backed rules

Use fixtures when network access is unavailable or when you want deterministic local tests:

```bash
npm run refresh:rules -- --fixtures
```

For a live sync attempt:

```bash
npm run sync:clinpgx
npm run build:clinpgx-rules
npm run validate:all
```

The live fetch client caches raw responses and falls back to fixtures if the public API cannot be reached in the current environment.

### Validation and tests

```bash
npm run validate:clinpgx
npm run validate:rules
npm run test:coverage
npm run test:engine
npm run test:golden
npm test
npm run lint
npm run build
```

### Generated rules vs local rules

Generated ClinPGx-backed PGx rules load before local PGx fallback rules. If a generated rule targets the same drug, gene, phenotype, and layer as a local demo rule, the generated rule wins at runtime. The local rule remains in the repository and the supersession is reported in `reports/clinpgx-import/generated-rule-diff.md` and visible on `/rules`.

ClinPGx-derived source records provide PGx knowledge and source metadata. Numeric score deltas and buckets are generated by PGxAI `evidence-policy.json`; they are app-specific and should not be described as direct ClinPGx or CPIC numeric recommendations.

### Review reports

Import reports are generated in `reports/clinpgx-import/`:

- `import-summary.md`
- `skipped-records.md`
- `requires-review.md`
- `generated-rule-diff.md`
- `antidepressant-coverage.md`

Use these files to review skipped records, generated coverage, rules marked for human review, and local fallback rules superseded by generated rules.

### Add a new drug or mapping

1. Add the drug to `lib/pgx-engine/data/drugs.json`.
2. Add names and source IDs to `lib/pgx-engine/data/curation/drug-map.json`.
3. Confirm relevant genes and phenotype terms are present in `gene-map.json` and `phenotype-map.json`.
4. Run `npm run refresh:rules -- --fixtures` or a live sync.
5. Review reports and run validation/tests.

### Limitations and safety note

The bundled fixture import is intentionally small and does not represent complete clinical coverage. The app remains an educational decision-support prototype, not medical advice, prescribing guidance, or a substitute for clinician interpretation.
