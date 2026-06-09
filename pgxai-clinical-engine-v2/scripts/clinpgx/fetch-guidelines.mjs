import { fetchClinPgxCategory } from "./fetch-common.mjs";
const result = await fetchClinPgxCategory("guidelineAnnotations");
console.log(`[clinpgx] fetched ${result.count} guideline annotation object(s) via ${result.mode}.`);
