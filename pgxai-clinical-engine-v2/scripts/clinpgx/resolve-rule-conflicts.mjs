const priority = {
  guideline_high: 100,
  label: 90,
  guideline_moderate: 80,
  clinical_annotation: 60,
  pathway: 25,
  unknown: 10
};

function rulePhenotypes(rule) {
  const values = [];
  for (const cond of rule.conditions?.all ?? []) {
    if (cond.phenotype) values.push(cond.phenotype);
    for (const ph of cond.phenotypeIn ?? []) values.push(ph);
  }
  return values.length ? values : ["*"];
}

function ruleGenes(rule) {
  const values = [];
  for (const cond of rule.conditions?.all ?? []) if (cond.gene) values.push(cond.gene);
  return values.length ? values : [rule.affected_gene ?? "*"];
}

export function ruleConflictKeys(rule) {
  const keys = [];
  for (const gene of ruleGenes(rule)) for (const phenotype of rulePhenotypes(rule)) keys.push(`${rule.layer}|${rule.drug ?? rule.drug_class ?? "*"}|${gene}|${phenotype}`);
  return keys;
}

export function sourcePriority(rule) {
  const tier = rule.sourceEvidenceLevel ?? rule.evidenceTier ?? rule.evidence?.sourceEvidenceLevel ?? rule.generatedEvidenceTier ?? "unknown";
  return priority[tier] ?? 10;
}

export function resolveImportedRuleConflicts(rules) {
  const groups = new Map();
  for (const rule of rules) {
    const key = ruleConflictKeys(rule)[0] ?? rule.rule_id;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(rule);
  }

  const kept = [];
  const suppressed = [];
  const requiresReview = [];
  for (const [key, group] of groups.entries()) {
    if (group.length === 1) {
      kept.push(group[0]);
      continue;
    }
    const signatures = new Set(group.map((rule) => `${rule.explainability?.mechanism ?? ""}|${rule.explainability?.expectedEffect ?? ""}|${rule.recommendation?.bucketImpact ?? ""}`));
    if (signatures.size > 1) {
      for (const rule of group) {
        rule.requiresHumanReview = true;
        rule.conflictGroup = key;
        rule.reviewNotes = [...(rule.reviewNotes ?? []), "Multiple imported rules for this drug/gene/phenotype have different modeled mechanisms or effects."];
        kept.push(rule);
        requiresReview.push({ key, rule_id: rule.rule_id, reason: "imported_rules_disagree" });
      }
      continue;
    }
    const sorted = [...group].sort((a, b) => sourcePriority(b) - sourcePriority(a) || a.rule_id.localeCompare(b.rule_id));
    const winner = sorted[0];
    winner.conflictGroup = key;
    winner.importedDuplicateRuleIds = sorted.slice(1).map((rule) => rule.rule_id);
    kept.push(winner);
    for (const rule of sorted.slice(1)) suppressed.push({ key, keptRuleId: winner.rule_id, suppressedRuleId: rule.rule_id, reason: "same_mechanism_lower_priority_imported_duplicate" });
  }
  return { rules: kept.sort((a, b) => a.rule_id.localeCompare(b.rule_id)), suppressed, requiresReview };
}
