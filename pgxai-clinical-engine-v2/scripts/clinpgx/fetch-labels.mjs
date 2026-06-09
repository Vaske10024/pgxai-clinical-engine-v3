import { fetchClinPgxCategory } from "./fetch-common.mjs";
const result = await fetchClinPgxCategory("labelAnnotations");
console.log(`[clinpgx] fetched ${result.count} label annotation object(s) via ${result.mode}.`);
