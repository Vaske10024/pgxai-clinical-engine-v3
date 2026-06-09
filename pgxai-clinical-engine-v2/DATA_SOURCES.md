# Data sources and attribution

This prototype includes local demo rules and generated rules derived from ClinPGx / PharmGKB / CPIC-style structured data.

## Source families

The import subsystem is designed for these public data families:

- Guideline annotations
- Clinical annotations
- Drug label annotations
- Pathways
- Genes
- Chemicals/drugs
- Variants

The configured API base is `https://api.pharmgkb.org`. The live fetch client supports JSON responses, local caching, basic rate limiting, retries for transient failures and 429 responses, and clear fallback behavior.

## Fixture mode

The included generated files were produced from bundled fixture snapshots because live API access may not be available in every build environment. Fixtures are intentionally small and ClinPGx-shaped. They are suitable for validating the pipeline but are not a complete clinical knowledge base.

Run a live refresh later with:

```bash
npm run sync:clinpgx
npm run build:clinpgx-rules
npm run validate:clinpgx
```

## Important distinction

ClinPGx / PharmGKB / CPIC-style source data provides PGx knowledge and evidence metadata. PGxAI-specific files such as `evidence-policy.json` convert normalized impacts into prototype score deltas. Those score deltas, ranking buckets, and final explanations are PGxAI-specific educational decision-support behavior and are not direct source recommendations.

