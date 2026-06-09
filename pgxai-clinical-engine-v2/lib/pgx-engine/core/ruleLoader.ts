import drugsJson from "../data/drugs.json";
import genesJson from "../data/genes.json";
import sourcesJson from "../data/sources.json";
import generatedClinpgxSourcesJson from "../data/generated/clinpgx_sources.generated.json";
import generatedClinpgxPgxRulesJson from "../data/generated/clinpgx_pgx_rules.generated.json";
import clinpgxGeneDrugImpactsJson from "../data/generated/clinpgx_gene_drug_impacts.generated.json";
import clinpgxManifestJson from "../data/imported/clinpgx/manifest.json";
import pgxRulesJson from "../data/rules/pgx_rules.json";
import combinedRulesJson from "../data/rules/combined_rules.json";
import phenoconversionRulesJson from "../data/rules/phenoconversion_rules.json";
import clinicalSafetyRulesJson from "../data/rules/clinical_safety_rules.json";
import preferenceRulesJson from "../data/rules/preference_rules.json";
import contraindicationRulesJson from "../data/rules/contraindication_rules.json";
import answerQualityRulesJson from "../data/rules/answer_quality_rules.json";
import type { DrugDefinition, EngineRule, Phenotype, SourceRegistryEntry } from "../types";

export const drugs = (drugsJson.drugs as DrugDefinition[]).slice();
export const drugById = Object.fromEntries(drugs.map((drug) => [drug.id, drug])) as Record<string, DrugDefinition>;
export const genes = genesJson.genes;

export const generatedClinpgxRules = ((generatedClinpgxPgxRulesJson.rules ?? []) as EngineRule[]).slice();
export const localPgxRules = (pgxRulesJson.rules as EngineRule[]).slice();
export const clinpgxImportManifest = clinpgxManifestJson;
export const clinpgxGeneDrugImpacts = clinpgxGeneDrugImpactsJson;

function phenotypesFor(rule: EngineRule): Phenotype[] {
  const values: Phenotype[] = [];
  for (const condition of [...(rule.conditions.all ?? []), ...(rule.conditions.any ?? [])]) {
    if (condition.phenotype) values.push(condition.phenotype);
    if (condition.phenotypeIn) values.push(...condition.phenotypeIn);
  }
  return values.length ? values : (["unknown"] as Phenotype[]);
}

function genesFor(rule: EngineRule): string[] {
  const values = [...(rule.conditions.all ?? []), ...(rule.conditions.any ?? [])]
    .map((condition) => condition.gene)
    .filter(Boolean) as string[];
  return values.length ? values : [rule.affected_gene ?? "*"];
}

function conflictKeys(rule: EngineRule): string[] {
  const drug = rule.drug ?? rule.drug_class ?? "*";
  return genesFor(rule).flatMap((gene) => phenotypesFor(rule).map((phenotype) => `${rule.layer}|${drug}|${gene}|${phenotype}`));
}

function isLocalDemoRule(rule: EngineRule): boolean {
  return rule.evidence?.source_id === "local_demo_rulebase_v2" || rule.rule_id.startsWith("pgx_");
}

function resolvePgxRules(generatedRules: EngineRule[], localRules: EngineRule[]) {
  const generatedKeys = new Map<string, EngineRule>();
  for (const rule of generatedRules) {
    for (const key of conflictKeys(rule)) generatedKeys.set(key, rule);
  }

  const activeLocal: EngineRule[] = [];
  const superseded: Array<{ localRule: EngineRule; generatedRule: EngineRule; key: string }> = [];
  for (const localRule of localRules) {
    const match = conflictKeys(localRule).map((key) => ({ key, generatedRule: generatedKeys.get(key) })).find((item) => item.generatedRule && isLocalDemoRule(localRule));
    if (match?.generatedRule) {
      superseded.push({ localRule, generatedRule: match.generatedRule, key: match.key });
    } else {
      activeLocal.push(localRule);
    }
  }

  return {
    pgxRules: [...generatedRules, ...activeLocal],
    activeLocal,
    superseded
  };
}

const resolvedPgx = resolvePgxRules(generatedClinpgxRules, localPgxRules);

export const activeLocalPgxFallbackRules = resolvedPgx.activeLocal;
export const supersededLocalPgxRules = resolvedPgx.superseded;
export const sources = ([...(sourcesJson.sources as SourceRegistryEntry[]), ...((generatedClinpgxSourcesJson.sources ?? []) as SourceRegistryEntry[])]).filter(
  (source, index, all) => all.findIndex((item) => item.source_id === source.source_id) === index
);
export const sourceById = Object.fromEntries(sources.map((source) => [source.source_id, source])) as Record<string, SourceRegistryEntry>;

export const ruleSets = {
  pgx: resolvedPgx.pgxRules,
  combined: combinedRulesJson.rules as EngineRule[],
  phenoconversion: phenoconversionRulesJson.rules as EngineRule[],
  clinical_safety: clinicalSafetyRulesJson.rules as EngineRule[],
  preference: preferenceRulesJson.rules as EngineRule[],
  contraindication: contraindicationRulesJson.rules as EngineRule[],
  answer_quality: answerQualityRulesJson.rules as unknown[]
};

export function loadRules(layers?: Array<keyof typeof ruleSets>): EngineRule[] {
  const selected = layers ?? ["pgx", "combined", "phenoconversion", "clinical_safety", "preference", "contraindication"];
  return selected.flatMap((layer) => (ruleSets[layer] as EngineRule[]) ?? []);
}

export function getRuleCounts() {
  return {
    ...Object.fromEntries(Object.entries(ruleSets).map(([name, rules]) => [name, rules.length])),
    generated_clinpgx_pgx: generatedClinpgxRules.length,
    local_pgx_fallback_active: activeLocalPgxFallbackRules.length,
    local_pgx_superseded: supersededLocalPgxRules.length
  };
}

export function getClinpgxDeveloperSummary() {
  const requiresReview = generatedClinpgxRules.filter((rule) => rule.requiresHumanReview).length;
  return {
    lastSyncedAt: clinpgxImportManifest.syncedAt ?? null,
    generatedPgxRules: generatedClinpgxRules.length,
    rulesRequiringReview: requiresReview,
    activeLocalFallbackRules: activeLocalPgxFallbackRules.length,
    supersededLocalFallbackRules: supersededLocalPgxRules.length,
    normalizedImpacts: (clinpgxGeneDrugImpacts.records ?? []).length
  };
}
