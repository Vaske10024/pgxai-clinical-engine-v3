import path from "node:path";
import { readCache, writeJson } from "./cache.mjs";
import { normalizeRaw } from "./normalization-utils.mjs";
import { normalizedDir } from "./config.mjs";
const result = normalizeRaw(readCache("labelAnnotations") ?? { data: [] }, { sourceObjectType: "drug_label", sourceEvidenceLevel: "label" });
writeJson(path.join(normalizedDir, "label_impacts.json"), result);
console.log(`[clinpgx] normalized ${result.impacts.length} label impact(s); skipped ${result.skipped.length}.`);
