export * from "./types";
export { evaluatePatient } from "./evaluatePatient";
export { drugs, drugById, genes, sources, ruleSets, getRuleCounts } from "./core/ruleLoader";
export { resolveGenePhenotype, resolveGenePhenotype as resolveDiplotype, resolvePatientGenotypes } from "./core/genotypeResolver";
export { normalizeMedicationName, normalizeMedications, medicationPresets } from "./core/medicationNormalizer";
