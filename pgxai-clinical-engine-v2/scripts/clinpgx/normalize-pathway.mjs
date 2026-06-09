import path from "node:path";
import { readCache, writeJson } from "./cache.mjs";
import { normalizeRaw } from "./normalization-utils.mjs";
import { normalizedDir } from "./config.mjs";
const result = normalizeRaw(readCache("pathways") ?? { data: [] }, { sourceObjectType: "pathway", sourceEvidenceLevel: "pathway" });
writeJson(path.join(normalizedDir, "pathway_impacts.json"), result);
console.log(`[clinpgx] normalized ${result.impacts.length} pathway impact(s); skipped ${result.skipped.length}.`);
