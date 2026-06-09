import { fetchClinPgxCategory } from "./fetch-common.mjs";
const result = await fetchClinPgxCategory("clinicalAnnotations");
console.log(`[clinpgx] fetched ${result.count} clinical annotation object(s) via ${result.mode}.`);
