# PGxAI Clinical Engine

> **BIO4AI Hackathon @ BelBI 2026 — First Honorable Mention**

**PGxAI Clinical Engine** is an explainable pharmacogenomics-based clinical decision-support prototype designed to explore how a patient's genetic profile, medications, clinical risk factors, treatment history, and preferences can influence the relative suitability of antidepressant therapies.

The project was developed as our submission for the **BIO4AI Hackathon at BelBI 2026**, where it was selected as the **first honorable mention**.

---

## About the Project

Patients can respond very differently to the same antidepressant medication.

One of the reasons is genetic variation in enzymes responsible for drug metabolism. Variants in genes such as **CYP2D6, CYP2C19, and CYP2B6** can influence drug exposure, metabolism, effectiveness, and the likelihood of adverse effects.

PGxAI combines pharmacogenomic information with additional patient-specific context to generate an **explainable ranking of antidepressant medications**.

Instead of producing a single opaque recommendation, the system evaluates multiple dimensions including:

* genetic metabolism
* predicted drug exposure
* efficacy risk
* drug-drug interactions
* clinical safety
* patient preferences
* previous antidepressant response
* evidence strength
* missing clinical information

The goal of the project is to demonstrate how **pharmacogenomics, bioinformatics, and transparent computational reasoning** can be combined to support personalized clinical decision-making.

---

## BIO4AI Hackathon @ BelBI 2026

PGxAI was developed for the **BIO4AI Hackathon**, organized as part of **BelBI 2026**.

The hackathon focused on applying artificial intelligence and bioinformatics to problems in areas such as:

* biomedicine
* biotechnology
* biodiversity

PGxAI focused on the **biomedicine and precision medicine** domain by exploring how pharmacogenomic data can be transformed into interpretable and patient-specific treatment insights.

The project finished as the **first honorable mention**.

---

## Key Features

### Pharmacogenomic Analysis

The engine supports major CYP450 genes involved in antidepressant metabolism:

* **CYP2D6**
* **CYP2C19**
* **CYP2B6**

Patient diplotypes are resolved into genetic phenotypes which are then incorporated into medication-specific pharmacogenomic rules.

---

### 18 Supported Antidepressants

The system currently evaluates 18 antidepressants across several medication classes.

#### SSRIs

* Citalopram
* Escitalopram
* Sertraline
* Fluoxetine
* Fluvoxamine
* Paroxetine

#### SNRIs

* Venlafaxine
* Duloxetine
* Desvenlafaxine

#### TCAs

* Amitriptyline
* Nortriptyline
* Imipramine
* Clomipramine
* Doxepin

#### Atypical / Other

* Bupropion
* Mirtazapine
* Vortioxetine
* Trazodone

---

## Evidence-Aware Clinical Reasoning

PGxAI does not calculate medication suitability using a single compatibility score.

Each medication is evaluated across multiple dimensions:

```text
Final Evaluation
│
├── Metabolism Fit
├── Exposure Risk
├── Efficacy Risk
├── Interaction Risk
├── Clinical Safety
├── Preference Fit
├── Evidence Confidence
└── Missing Data Penalty
```

Higher-quality evidence can receive greater influence than weaker mechanistic or fallback rules.

The system also contains **safety gates**, allowing clinically significant safety concerns to override an otherwise favorable numerical score.

---

## Phenoconversion

A patient's genetic phenotype does not always fully represent their current metabolic activity.

Some medications can inhibit CYP enzymes and effectively alter how another medication is metabolized.

PGxAI therefore distinguishes between:

```text
Genetic Phenotype
        │
        ▼
Current Medication Context
        │
        ▼
Phenoconversion
        │
        ▼
Functional Phenotype
```

The resulting functional phenotype can then be used during medication evaluation.

This allows the system to account for situations where the patient's current medication regimen changes the practical effect of their genotype.

---

## Clinical Safety Context

The engine can incorporate a range of clinical risk factors, including:

* QT prolongation risk
* seizure risk
* hepatic impairment
* renal impairment
* pregnancy and lactation
* bipolar or mania history
* bleeding risk
* overdose risk
* elderly and fall risk
* eating-disorder history

High-priority clinical safety rules can limit or override normal medication rankings.

---

## Drug-Drug Interaction Context

Users can provide the patient's current medication list.

PGxAI can use this information to evaluate:

* CYP enzyme inhibition
* potential phenoconversion
* metabolic pathway interactions
* increased drug exposure risk
* clinically relevant interaction context

This enables pharmacogenomic information to be interpreted alongside the patient's actual medication regimen.

---

## Patient Preferences

Medication suitability is not determined by genetics alone.

PGxAI can also account for patient preferences related to common antidepressant side effects, such as avoiding:

* sedation
* weight gain
* sexual side effects
* nausea
* activation or anxiety
* anticholinergic effects

These preferences contribute to the final ranking while remaining separate from higher-priority safety considerations.

---

## Previous Treatment History

Previous antidepressant trials can also be incorporated into the evaluation.

The system can consider information such as:

* previous medication
* response
* treatment duration
* dose context
* adverse effects
* severe adverse events

This allows the engine to incorporate known patient experience into subsequent evaluations.

---

## Explainable Results

A major goal of PGxAI is to avoid black-box recommendations.

Each medication result can include:

* ranking position
* recommendation category
* overall score
* confidence score
* metabolism fit
* exposure risk
* efficacy risk
* interaction risk
* clinical safety
* preference fit
* genetic phenotype
* functional phenotype
* triggered rules
* warnings
* missing-data effects
* major contributing factors
* evidence information
* counterfactual explanations

Instead of only displaying:

```text
Medication A: 82/100
```

the system attempts to explain:

```text
Why did Medication A receive this score?

Which genetic, clinical, or medication-related factors influenced it?

What additional information could change the result?
```

---

## Recommendation Categories

Medications can be placed into cautious recommendation categories such as:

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

The system intentionally avoids presenting its outputs as definitive prescribing instructions.

---

## Rule-Based Clinical Engine

Clinical reasoning is implemented through externalized and versionable rule definitions.

The rule system contains several reasoning layers:

```text
Clinical Rule Engine
       │
       ├── Pharmacogenomic Rules
       ├── Combined Rules
       ├── Phenoconversion Rules
       ├── Clinical Safety Rules
       ├── Contraindication Rules
       ├── Preference Rules
       └── Answer Quality Rules
```

Separating clinical knowledge from application logic makes rules easier to:

* inspect
* validate
* update
* test
* trace back to their source

---

## ClinPGx / PharmGKB / CPIC Data Pipeline

The project includes a build-time pharmacogenomic data processing pipeline.

The pipeline can:

1. retrieve structured pharmacogenomic data
2. cache source records
3. normalize gene-drug relationships
4. transform normalized data into PGxAI rules
5. validate generated rules
6. generate review reports
7. load validated rules into the engine

This approach separates external evidence ingestion from patient evaluation.

Patient evaluation itself can therefore remain local without requiring patient data to be sent to external pharmacogenomic services.

---

## Explainability and Provenance

PGxAI includes developer-oriented tools for inspecting the reasoning process.

The application can expose information about:

* individual clinical rules
* drug × gene coverage
* evidence sources
* evidence strength
* source versions
* rule provenance
* rule activation
* scoring contributions

This makes it possible to inspect how a particular medication evaluation was produced instead of treating the system as an opaque model.

---

## Architecture

```text
User
 │
 ▼
Patient Input
 │
 ├── Genotypes
 ├── Current Medications
 ├── Clinical Risk Factors
 ├── Patient Preferences
 ├── Previous Treatments
 └── Dose Context
 │
 ▼
Input Normalization
 │
 ▼
Genotype Resolution
 │
 ▼
Phenotype Resolution
 │
 ▼
Phenoconversion
 │
 ▼
PGx + Clinical Rule Engine
 │
 ├── Pharmacogenomic Rules
 ├── Safety Rules
 ├── Interaction Rules
 ├── Preference Rules
 └── Previous Treatment Rules
 │
 ▼
Multidimensional Scoring
 │
 ▼
Safety Gates
 │
 ▼
Confidence Evaluation
 │
 ▼
Medication Ranking
 │
 ▼
Explainable Clinical Report
```

---

## Project Structure

```text
app/
├── page.tsx
├── simple/
├── detailed/
├── compare/
├── methodology/
├── roadmap/
└── rules/

components/
├── forms/
├── layout/
├── pages/
├── results/
└── ui/

lib/
└── pgx-engine/
    ├── core/
    │   ├── inputNormalizer.ts
    │   ├── genotypeResolver.ts
    │   ├── phenotypeResolver.ts
    │   ├── activityScore.ts
    │   ├── phenoconversion.ts
    │   ├── ruleLoader.ts
    │   ├── ruleMatcher.ts
    │   ├── scorer.ts
    │   ├── ranker.ts
    │   ├── confidence.ts
    │   ├── safetyGate.ts
    │   ├── explanationBuilder.ts
    │   └── counterfactuals.ts
    │
    └── data/
        ├── genes.json
        ├── drugs.json
        ├── pathways.json
        ├── sources.json
        ├── alleles/
        ├── rules/
        └── schemas/

scripts/
├── validation/
└── clinpgx/

tests/
├── engine.test.ts
└── golden.test.ts
```

---

## Tech Stack

### Frontend

* **Next.js**
* **React**
* **TypeScript**
* **Tailwind CSS**

### Clinical Engine

* TypeScript
* JSON-based clinical rule engine
* pharmacogenomic phenotype resolution
* evidence-weighted scoring
* phenoconversion modeling
* multidimensional medication evaluation
* safety-gated ranking

### Testing and Validation

* **Vitest**
* rule schema validation
* drug/gene coverage validation
* golden clinical scenario testing
* pharmacogenomic data validation
* build-time rule validation

---

## Running Locally

Clone the repository:

```bash
git clone https://github.com/Vaske10024/pgxai-clinical-engine-v3.git
```

Enter the project directory:

```bash
cd pgxai-clinical-engine-v3/pgxai-clinical-engine-v2
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Then open:

```text
http://localhost:3000
```

---

## Testing

Run all tests:

```bash
npm test
```

Validate the rule engine:

```bash
npm run validate:rules
```

Run engine tests:

```bash
npm run test:engine
```

Run golden clinical scenario tests:

```bash
npm run test:golden
```

Validate drug/gene coverage:

```bash
npm run test:coverage
```

Run the complete validation pipeline:

```bash
npm run validate:all
```

Create a production build:

```bash
npm run build
```

---

## Project Goals

PGxAI explores several concepts relevant to future clinical decision-support systems:

* personalized medicine through pharmacogenomics
* integration of genetic and clinical context
* explainable clinical reasoning
* transparent evidence provenance
* reproducible clinical rules
* explicit uncertainty handling
* missing-data awareness
* safety-first decision support
* separation of clinical knowledge from application logic

---

## Future Work

Potential future improvements include:

* broader CPIC, PharmGKB, and ClinPGx coverage
* PharmVar-backed allele definitions
* improved CYP2D6 copy-number handling
* expanded drug-drug interaction modeling
* RxNorm medication normalization
* DailyMed integration
* FHIR integration
* CDS Hooks support
* clinician review workflows
* persistent audit trails
* larger expert-reviewed clinical scenario datasets
* authentication and clinical governance infrastructure

---

## Medical Disclaimer

**PGxAI Clinical Engine is a research and educational prototype.**

It is **not a certified medical device** and must not be used independently for:

* diagnosis
* prescribing
* medication selection
* dosage determination
* treatment decisions

The system demonstrates concepts related to pharmacogenomics, bioinformatics, and clinical decision support.

Its rules and scoring models simplify complex clinical evidence and do not represent a complete implementation of CPIC, DPWG, FDA, PharmGKB, PharmVar, RxNorm, DailyMed, or other clinical standards.

All outputs require interpretation and validation by qualified healthcare professionals.

---

## BelBI 2026

Developed as a submission for the **BIO4AI Hackathon @ BelBI 2026**.

**Result: First Honorable Mention**

PGxAI was created at the intersection of:

**Software Engineering × Bioinformatics × Pharmacogenomics × Precision Medicine**

---

## License

See the repository license and related notices for information regarding project code and external data sources.
