import fs from "node:fs";
import path from "node:path";
import { curationDir } from "./config.mjs";
import { readJson } from "./cache.mjs";

const drugMap = readJson(path.join(curationDir, "drug-map.json"));
const geneMap = readJson(path.join(curationDir, "gene-map.json"));
const phenotypeMap = readJson(path.join(curationDir, "phenotype-map.json"));
const excluded = new Set(readJson(path.join(curationDir, "excluded-imports.json"), { excludedSourceIds: [] }).excludedSourceIds ?? []);

const validPhenotypes = new Set(["poor", "intermediate", "normal", "rapid", "ultrarapid", "unknown", "indeterminate"]);
const validRelevance = new Set(["primary", "secondary", "minor", "unknown"]);
const validMechanisms = new Set(["reduced_clearance", "increased_clearance", "altered_metabolite_balance", "altered_activation", "uncertain"]);
const validDirections = new Set(["higher_exposure", "lower_exposure", "altered_metabolite_balance", "uncertain", "no_major_action"]);
const validMagnitudes = new Set(["high", "moderate", "low", "unknown"]);
const validEvidence = new Set(["guideline_high", "guideline_moderate", "label", "clinical_annotation", "pathway", "unknown"]);

function pick(record, candidates) {
  for (const candidate of candidates) {
    const parts = candidate.split(".");
    let value = record;
    for (const part of parts) value = value?.[part];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return undefined;
}

function stringValue(value) {
  if (Array.isArray(value)) return value.map(stringValue).filter(Boolean).join("; ");
  if (typeof value === "object" && value !== null) return value.name ?? value.symbol ?? value.id ?? JSON.stringify(value);
  return value === undefined || value === null ? "" : String(value);
}

export function sourceObjects(raw) {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.items)) return raw.items;
  if (Array.isArray(raw?.results)) return raw.results;
  return [];
}

export function normalizeDrug(record) {
  const raw = stringValue(pick(record, ["drug.name", "drug.label", "drug", "chemical.name", "chemical", "drugName", "chemicalName"])).toLowerCase().trim();
  const entries = Object.values(drugMap).filter((entry) => entry.include !== false);
  for (const entry of entries) {
    const candidates = [entry.pgxaiDrugId, ...(entry.names ?? []), ...(entry.clinpgxChemicalIds ?? [])].map((item) => String(item).toLowerCase().trim());
    if (candidates.some((candidate) => raw === candidate)) return entry.pgxaiDrugId;
  }
  const tokenizedRaw = raw.split(/[^a-z0-9]+/).filter(Boolean);
  const candidates = entries
    .flatMap((entry) => [entry.pgxaiDrugId, ...(entry.names ?? []), ...(entry.clinpgxChemicalIds ?? [])].map((item) => ({ id: entry.pgxaiDrugId, value: String(item).toLowerCase().trim() })))
    .sort((a, b) => b.value.length - a.value.length);
  const match = candidates.find(({ value }) => tokenizedRaw.includes(value) || raw.includes(` ${value} `));
  return match?.id;
}

export function normalizeDrugName(drugId) {
  const entry = drugMap[drugId];
  return entry?.names?.[0] ?? drugId;
}

export function normalizeGene(record) {
  const raw = stringValue(pick(record, ["gene.symbol", "gene.name", "gene", "genes.0.symbol", "genes.0", "geneSymbol"]));
  return geneMap[raw] ?? geneMap[raw.toUpperCase?.()] ?? raw.toUpperCase?.();
}

export function normalizePhenotype(record) {
  const raw = stringValue(pick(record, ["phenotype", "phenotypeText", "metabolizerStatus", "implication.phenotype"])).toLowerCase().trim();
  return phenotypeMap[raw] ?? (validPhenotypes.has(raw) ? raw : undefined);
}

function normalizeEnum(value, set, fallback) {
  const normalized = stringValue(value).toLowerCase().trim().replaceAll(" ", "_").replaceAll("-", "_");
  return set.has(normalized) ? normalized : fallback;
}

export function sourceObjectTypeFor(record, fallback) {
  return normalizeEnum(pick(record, ["sourceType", "sourceObjectType", "type"]), new Set(["guideline_annotation", "clinical_annotation", "drug_label", "pathway"]), fallback);
}

export function evidenceFor(record, fallback) {
  const raw = pick(record, ["sourceEvidenceLevel", "evidenceTier", "evidence", "level"]);
  return normalizeEnum(raw, validEvidence, fallback ?? "unknown");
}

export function normalizeRecord(record, options = {}) {
  const reviewNotes = [];
  const sourceId = stringValue(pick(record, ["id", "pharmgkbId", "objId", "accessionId", "sourceId"]));
  if (excluded.has(sourceId)) {
    return { skipped: true, reason: "excluded_by_curation", sourceId, record };
  }
  const drugId = normalizeDrug(record);
  const gene = normalizeGene(record);
  const phenotype = normalizePhenotype(record) ?? "unknown";
  if (!drugId) return { skipped: true, reason: "unmapped_drug", sourceId, record };
  if (!gene || !geneMap[gene]) return { skipped: true, reason: "unmapped_gene", sourceId, drugId, record };
  if (!validPhenotypes.has(phenotype)) return { skipped: true, reason: "unmapped_phenotype", sourceId, drugId, gene, record };

  const sourceObjectType = sourceObjectTypeFor(record, options.sourceObjectType ?? "clinical_annotation");
  const sourceEvidenceLevel = evidenceFor(record, options.sourceEvidenceLevel ?? "unknown");
  const geneRelevance = normalizeEnum(pick(record, ["geneRelevance", "relevance"]), validRelevance, "unknown");
  const mechanism = normalizeEnum(pick(record, ["mechanism", "mechanismCode"]), validMechanisms, "uncertain");
  const impactDirection = normalizeEnum(pick(record, ["impactDirection", "direction"]), validDirections, "uncertain");
  const impactMagnitude = normalizeEnum(pick(record, ["impactMagnitude", "magnitude"]), validMagnitudes, "unknown");

  if (phenotype === "unknown" || phenotype === "indeterminate") reviewNotes.push("Phenotype is unknown or indeterminate in imported source data.");
  if (geneRelevance === "unknown") reviewNotes.push("Gene relevance could not be confidently determined.");
  if (mechanism === "uncertain" || impactDirection === "uncertain" || impactMagnitude === "unknown") reviewNotes.push("Mechanism, impact direction, or magnitude was inferred with limited confidence.");
  if (sourceEvidenceLevel === "pathway" || sourceEvidenceLevel === "unknown") reviewNotes.push("Evidence tier is low or uncertain; human review recommended before using outside prototype evaluation.");

  const sourceName = stringValue(pick(record, ["name", "title", "label", "annotationText"])) || `${sourceObjectType} ${sourceId}`;
  const recommendationText = stringValue(pick(record, ["recommendationText", "recommendation", "text", "summary"]));

  const confidence = sourceEvidenceLevel === "guideline_high" || sourceEvidenceLevel === "label" ? "high" : sourceEvidenceLevel === "guideline_moderate" || sourceEvidenceLevel === "clinical_annotation" ? "medium" : "low";
  const importedAt = new Date().toISOString();
  const id = `clinpgx_${drugId}_${gene.toLowerCase()}_${phenotype}_${sourceId || sourceObjectType}`.replace(/[^a-zA-Z0-9_]+/g, "_").toLowerCase();

  return {
    id,
    sourceSystem: "clinpgx",
    sourceObjectType,
    sourceId: sourceId || id,
    sourceName,
    sourceVersion: stringValue(pick(record, ["sourceVersion", "version", "updatedAt", "date"])),
    sourceUrl: stringValue(pick(record, ["sourceUrl", "url", "href"])),
    drugId,
    drugName: normalizeDrugName(drugId),
    gene,
    phenotype,
    geneRelevance,
    mechanism,
    impactDirection,
    impactMagnitude,
    recommendationText,
    sourceEvidenceLevel,
    confidence,
    importedAt,
    requiresHumanReview: reviewNotes.length > 0,
    reviewNotes
  };
}

export function normalizeRaw(raw, options = {}) {
  const impacts = [];
  const skipped = [];
  for (const record of sourceObjects(raw)) {
    const normalized = normalizeRecord(record, options);
    if (normalized.skipped) skipped.push(normalized);
    else impacts.push(normalized);
  }
  return { impacts, skipped };
}
