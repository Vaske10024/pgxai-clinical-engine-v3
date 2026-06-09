import path from "node:path";
import { fileURLToPath } from "node:url";

export const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const dataDir = path.join(rootDir, "lib/pgx-engine/data");
export const importDir = path.join(dataDir, "imported/clinpgx");
export const rawDir = path.join(importDir, "raw");
export const normalizedDir = path.join(importDir, "normalized");
export const importedGeneratedDir = path.join(importDir, "generated");
export const generatedDir = path.join(dataDir, "generated");
export const curationDir = path.join(dataDir, "curation");
export const reportsDir = path.join(rootDir, "reports/clinpgx-import");
export const fixtureDir = path.join(rootDir, "scripts/clinpgx/fixtures");

export const apiBase = process.env.CLINPGX_API_BASE ?? "https://api.pharmgkb.org";
export const dataLicense = "CC BY-SA 4.0";
export const rateLimit = Number(process.env.CLINPGX_RATE_LIMIT_MS ?? 450);
export const maxRetries = Number(process.env.CLINPGX_MAX_RETRIES ?? 3);

export const antidepressantDrugIds = [
  "citalopram",
  "escitalopram",
  "sertraline",
  "fluoxetine",
  "fluvoxamine",
  "paroxetine",
  "venlafaxine",
  "duloxetine",
  "desvenlafaxine",
  "amitriptyline",
  "nortriptyline",
  "imipramine",
  "clomipramine",
  "doxepin",
  "bupropion",
  "mirtazapine",
  "vortioxetine",
  "trazodone"
];

export const endpoints = {
  guidelineAnnotations: "/data/guidelineAnnotation",
  clinicalAnnotations: "/data/clinicalAnnotation",
  labelAnnotations: "/data/label",
  pathways: "/data/pathway",
  chemicals: "/data/chemical",
  genes: "/data/gene"
};

export function hasFlag(name) {
  return process.argv.slice(2).includes(name);
}

export function getArgValue(name, defaultValue = undefined) {
  const args = process.argv.slice(2);
  const index = args.indexOf(name);
  if (index >= 0 && args[index + 1]) return args[index + 1];
  const prefix = `${name}=`;
  const match = args.find((arg) => arg.startsWith(prefix));
  return match ? match.slice(prefix.length) : defaultValue;
}
