import { fetchClinPgxCategory } from "./fetch-common.mjs";
const result = await fetchClinPgxCategory("pathways");
console.log(`[clinpgx] fetched ${result.count} pathway object(s) via ${result.mode}.`);
