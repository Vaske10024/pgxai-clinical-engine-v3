import Link from "next/link";
import { PageShell } from "@/components/layout/PageShell";
import { Card, CardHeader } from "@/components/ui/Card";
import { generatedClinpgxRules, getClinpgxDeveloperSummary, ruleSets, supersededLocalPgxRules } from "@/lib/pgx-engine/core/ruleLoader";

export default function RulesPage() {
  const summary = getClinpgxDeveloperSummary();
  const rules = [
    ...(ruleSets.pgx ?? []),
    ...(ruleSets.combined ?? []),
    ...(ruleSets.phenoconversion ?? []),
    ...(ruleSets.clinical_safety ?? []),
    ...(ruleSets.preference ?? []),
    ...(ruleSets.contraindication ?? [])
  ];

  return (
    <PageShell eyebrow="Developer tools" title="Rule library" description="External JSON rules used by the canonical PGx engine, including generated ClinPGx-backed PGx rules and local fallback rules.">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-3 text-sm font-bold">
          <Link className="rounded-xl bg-teal-50 px-4 py-2 text-teal-800" href="/rules/coverage">Coverage matrix</Link>
          <Link className="rounded-xl bg-teal-50 px-4 py-2 text-teal-800" href="/rules/sources">Source registry</Link>
        </div>

        <Card>
          <CardHeader title="ClinPGx import status" description="Generated rules are local JSON artifacts. Patient evaluation does not call ClinPGx live." />
          <div className="grid gap-3 text-sm md:grid-cols-5">
            <div><p className="text-xs uppercase text-slate-500">Last sync</p><p className="font-bold">{summary.lastSyncedAt ?? "not synced"}</p></div>
            <div><p className="text-xs uppercase text-slate-500">Generated PGx rules</p><p className="font-bold">{summary.generatedPgxRules}</p></div>
            <div><p className="text-xs uppercase text-slate-500">Needs review</p><p className="font-bold">{summary.rulesRequiringReview}</p></div>
            <div><p className="text-xs uppercase text-slate-500">Active local fallback</p><p className="font-bold">{summary.activeLocalFallbackRules}</p></div>
            <div><p className="text-xs uppercase text-slate-500">Superseded local</p><p className="font-bold">{summary.supersededLocalFallbackRules}</p></div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Rules" description={`${rules.length} scoring and safety rules loaded. Generated ClinPGx-backed PGx rules are loaded before active local fallback PGx rules.`} />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-slate-500"><th className="py-2">Rule</th><th>Layer</th><th>Origin</th><th>Drug/Class</th><th>Source</th><th>Source object</th><th>Review</th><th>Impact</th><th>Explanation</th></tr>
              </thead>
              <tbody>
                {rules.map((rule) => (
                  <tr key={rule.rule_id} className="border-b border-slate-100 align-top">
                    <td className="py-2 font-mono text-xs">{rule.rule_id}</td>
                    <td>{rule.layer}</td>
                    <td>{rule.generatedFrom === "clinpgx" ? "ClinPGx generated" : "local fallback"}</td>
                    <td>{rule.drug ?? rule.drug_class ?? rule.affected_gene ?? "global"}</td>
                    <td>{rule.evidence.source_id}<br /><span className="text-xs text-slate-500">{rule.evidence.level}</span></td>
                    <td className="font-mono text-xs">{rule.sourceObjectId ?? "-"}<br /><span className="text-slate-500">{rule.sourceObjectType ?? ""}</span></td>
                    <td>{rule.requiresHumanReview ? "review required" : "-"}</td>
                    <td>{rule.recommendation.bucketImpact ?? rule.effect.bucketOverride ?? "score delta"}</td>
                    <td className="max-w-md text-slate-600">{rule.recommendation.patientText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader title="ClinPGx generated rule trace" description={`${generatedClinpgxRules.length} generated PGx rules, with source object IDs and local fallback supersession metadata where applicable.`} />
          <div className="grid gap-3">
            {generatedClinpgxRules.slice(0, 20).map((rule) => (
              <article key={rule.rule_id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <p className="font-mono text-xs text-teal-800">{rule.rule_id}</p>
                <p className="font-bold">{rule.drug} · {rule.conditions.all?.find((condition) => condition.gene)?.gene} · {rule.conditions.all?.find((condition) => condition.phenotype)?.phenotype}</p>
                <p className="text-slate-600">Source object: {rule.sourceObjectId} · {rule.sourceObjectType} · {rule.sourceEvidenceLevel}</p>
                <p className="text-slate-600">{rule.requiresHumanReview ? "Requires review" : "No import review flag"}{rule.supersedesLocalRuleIds?.length ? ` · Supersedes ${rule.supersedesLocalRuleIds.join(", ")}` : ""}</p>
              </article>
            ))}
          </div>
          {supersededLocalPgxRules.length ? <p className="mt-4 text-sm text-slate-600">{supersededLocalPgxRules.length} local PGx fallback rule(s) are retained in files but superseded at runtime by generated ClinPGx-backed rules.</p> : null}
        </Card>
      </div>
    </PageShell>
  );
}
