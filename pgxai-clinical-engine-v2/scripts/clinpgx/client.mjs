import { apiBase, maxRetries, rateLimit } from "./config.mjs";
import { readCache, writeCache } from "./cache.mjs";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let lastRequestAt = 0;

function buildUrl(endpoint, params = {}) {
  const url = new URL(endpoint, apiBase);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url;
}

export class ClinPgxClient {
  constructor(options = {}) {
    this.apiBase = options.apiBase ?? apiBase;
    this.useCache = options.useCache ?? true;
    this.force = options.force ?? false;
  }

  async getJson(endpoint, options = {}) {
    const cacheKey = options.cacheKey ?? endpoint.replaceAll("/", "_").replace(/^_/, "");
    if (this.useCache && !this.force) {
      const cached = readCache(cacheKey);
      if (cached) return { data: cached, fromCache: true, cacheKey };
    }

    const url = buildUrl(endpoint, options.params);
    let attempt = 0;
    let lastError;
    while (attempt <= maxRetries) {
      attempt += 1;
      const now = Date.now();
      const wait = Math.max(0, rateLimit - (now - lastRequestAt));
      if (wait) await sleep(wait);
      lastRequestAt = Date.now();

      try {
        const response = await fetch(url, { headers: { accept: "application/json" } });
        if (response.status === 429 || response.status >= 500) {
          const retryAfter = Number(response.headers.get("retry-after") ?? 0);
          await sleep(retryAfter ? retryAfter * 1000 : 500 * attempt);
          lastError = new Error(`ClinPGx request ${url.href} failed with HTTP ${response.status}`);
          continue;
        }
        if (!response.ok) throw new Error(`ClinPGx request ${url.href} failed with HTTP ${response.status}: ${await response.text()}`);
        const json = await response.json();
        if (this.useCache) writeCache(cacheKey, json);
        return { data: json, fromCache: false, cacheKey };
      } catch (error) {
        lastError = error;
        await sleep(300 * attempt);
      }
    }
    throw new Error(`ClinPGx API request failed after ${maxRetries + 1} attempt(s): ${lastError?.message ?? String(lastError)}`);
  }
}
