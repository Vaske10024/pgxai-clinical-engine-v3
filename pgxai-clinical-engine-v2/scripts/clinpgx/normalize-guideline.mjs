import path from "node:path";
import { readCache, writeJson } from "./cache.mjs";
import { normalizeRaw } from "./normalization-utils.mjs";
import { normalizedDir } from "./config.mjs";
const result = normalizeRaw(readCache("guidelineAnnotations") ?? { data: [] }, { sourceObjectType: "guideline_annotation", sourceEvidenceLevel: "guideline_moderate" });
writeJson(path.join(normalizedDir, "guideline_impacts.json"), result);
console.log(`[clinpgx] normalized ${result.impacts.length} guideline impact(s); skipped ${result.skipped.length}.`);
