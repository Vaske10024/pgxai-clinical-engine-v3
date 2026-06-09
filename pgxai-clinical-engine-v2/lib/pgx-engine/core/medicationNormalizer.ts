import type { MedicationEntry } from "../types";

const medicationAliases: Record<string, { canonical: string; categories: string[] }> = {
  fluoxetine: { canonical: "fluoxetine", categories: ["cyp2d6_strong_inhibitor", "serotonergic"] },
  prozac: { canonical: "fluoxetine", categories: ["cyp2d6_strong_inhibitor", "serotonergic"] },
  paroxetine: { canonical: "paroxetine", categories: ["cyp2d6_strong_inhibitor", "serotonergic"] },
  paxil: { canonical: "paroxetine", categories: ["cyp2d6_strong_inhibitor", "serotonergic"] },
  bupropion: { canonical: "bupropion", categories: ["cyp2d6_strong_inhibitor"] },
  wellbutrin: { canonical: "bupropion", categories: ["cyp2d6_strong_inhibitor"] },
  quinidine: { canonical: "quinidine", categories: ["cyp2d6_strong_inhibitor", "qt_prolonging"] },
  duloxetine: { canonical: "duloxetine", categories: ["cyp2d6_moderate_inhibitor", "serotonergic"] },
  terbinafine: { canonical: "terbinafine", categories: ["cyp2d6_moderate_inhibitor"] },
  sertraline: { canonical: "sertraline", categories: ["serotonergic"] },
  citalopram: { canonical: "citalopram", categories: ["serotonergic", "qt_prolonging"] },
  escitalopram: { canonical: "escitalopram", categories: ["serotonergic", "qt_prolonging"] },
  venlafaxine: { canonical: "venlafaxine", categories: ["serotonergic"] },
  trazodone: { canonical: "trazodone", categories: ["serotonergic"] },
  vortioxetine: { canonical: "vortioxetine", categories: ["serotonergic"] },
  tramadol: { canonical: "tramadol", categories: ["serotonergic", "cyp2d6_substrate"] },
  linezolid: { canonical: "linezolid", categories: ["serotonergic", "maoi"] },
  lithium: { canonical: "lithium", categories: ["serotonergic"] },
  "st johns wort": { canonical: "st johns wort", categories: ["serotonergic"] },
  omeprazole: { canonical: "omeprazole", categories: ["cyp2c19_inhibitor"] },
  esomeprazole: { canonical: "esomeprazole", categories: ["cyp2c19_inhibitor"] },
  fluvoxamine: { canonical: "fluvoxamine", categories: ["cyp2c19_inhibitor", "serotonergic"] },
  ibuprofen: { canonical: "ibuprofen", categories: ["nsaid"] },
  naproxen: { canonical: "naproxen", categories: ["nsaid"] },
  aspirin: { canonical: "aspirin", categories: ["nsaid", "antiplatelet"] },
  warfarin: { canonical: "warfarin", categories: ["anticoagulant"] },
  apixaban: { canonical: "apixaban", categories: ["anticoagulant"] },
  rivaroxaban: { canonical: "rivaroxaban", categories: ["anticoagulant"] },
  dabigatran: { canonical: "dabigatran", categories: ["anticoagulant"] },
  clopidogrel: { canonical: "clopidogrel", categories: ["antiplatelet"] },
  phenelzine: { canonical: "phenelzine", categories: ["maoi"] },
  tranylcypromine: { canonical: "tranylcypromine", categories: ["maoi"] },
  isocarboxazid: { canonical: "isocarboxazid", categories: ["maoi"] },
  selegiline: { canonical: "selegiline", categories: ["maoi"] },
  amiodarone: { canonical: "amiodarone", categories: ["qt_prolonging"] },
  sotalol: { canonical: "sotalol", categories: ["qt_prolonging"] },
  methadone: { canonical: "methadone", categories: ["qt_prolonging", "serotonergic"] },
  ziprasidone: { canonical: "ziprasidone", categories: ["qt_prolonging"] },
  quetiapine: { canonical: "quetiapine", categories: ["qt_prolonging", "sedating"] }
};

export const medicationPresets = [
  "bupropion",
  "fluoxetine",
  "paroxetine",
  "duloxetine",
  "quinidine",
  "omeprazole",
  "ibuprofen",
  "warfarin",
  "linezolid",
  "tramadol",
  "amiodarone"
];

export function normalizeMedicationName(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9+\- ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeMedications(values: string[] | undefined): MedicationEntry[] {
  const seen = new Set<string>();
  return (values ?? [])
    .map((raw) => {
      const normalized = normalizeMedicationName(raw);
      const hit = medicationAliases[normalized] ?? { canonical: normalized, categories: [] };
      return { raw, normalized, canonical: hit.canonical, categories: hit.categories } satisfies MedicationEntry;
    })
    .filter((entry) => {
      if (!entry.normalized || seen.has(entry.canonical)) return false;
      seen.add(entry.canonical);
      return true;
    });
}

export function medicationCategories(medications: MedicationEntry[]): Set<string> {
  const categories = new Set<string>();
  for (const med of medications) for (const category of med.categories) categories.add(category);
  return categories;
}

export function medicationsInCategory(medications: MedicationEntry[], category: string): MedicationEntry[] {
  return medications.filter((medication) => medication.categories.includes(category));
}
