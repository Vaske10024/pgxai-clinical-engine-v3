import path from "node:path";
import { ClinPgxClient } from "./client.mjs";
import { endpoints, fixtureDir, hasFlag } from "./config.mjs";
import { copyFixtureToCache, writeCache } from "./cache.mjs";

const fixtureFiles = {
  guidelineAnnotations: "guideline-annotations.json",
  clinicalAnnotations: "clinical-annotations.json",
  labelAnnotations: "labels.json",
  pathways: "pathways.json"
};

export async function fetchClinPgxCategory(category, options = {}) {
  const useFixtures = options.fixtures ?? hasFlag("--fixtures");
  if (useFixtures) {
    const fixture = fixtureFiles[category];
    if (!fixture) {
      const empty = { data: [] };
      writeCache(category, empty);
      return { category, count: 0, mode: "fixture-empty", data: empty };
    }
    const data = copyFixtureToCache(category, path.join(fixtureDir, fixture));
    return { category, count: Array.isArray(data?.data) ? data.data.length : 0, mode: "fixture", data };
  }

  const endpoint = endpoints[category];
  if (!endpoint) throw new Error(`No endpoint configured for ${category}`);
  const client = new ClinPgxClient({ force: hasFlag("--force") });
  try {
    const result = await client.getJson(endpoint, { cacheKey: category });
    const data = result.data;
    const count = Array.isArray(data?.data) ? data.data.length : Array.isArray(data) ? data.length : 0;
    return { category, count, mode: result.fromCache ? "cache" : "live", data };
  } catch (error) {
    if (options.allowFixtureFallback !== false && fixtureFiles[category]) {
      console.warn(`[clinpgx] ${category}: live fetch failed (${error.message}). Falling back to fixtures.`);
      return fetchClinPgxCategory(category, { fixtures: true });
    }
    throw error;
  }
}
