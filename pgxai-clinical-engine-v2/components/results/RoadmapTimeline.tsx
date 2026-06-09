import { Card, CardHeader } from "@/components/ui/Card";
const items = ["Full rule ingestion pipeline", "Clinical review board", "Versioned rules", "Audit logs", "FHIR / CDS Hooks integration", "Drug interaction engine", "Phenoconversion engine", "Admin rule management panel", "Clinical validation suite", "Vercel production deployment"];
export function RoadmapTimeline() {
  return <Card><CardHeader title="Roadmap timeline" description="Prototype-to-production path for governed decision support." /><ol className="grid gap-3 md:grid-cols-2">{items.map((item, index) => <li key={item} className="rounded-2xl border border-slate-200 bg-slate-50 p-4"><span className="text-xs font-black uppercase tracking-[.2em] text-teal-700">Step {index + 1}</span><h3 className="mt-2 font-black">{item}</h3></li>)}</ol></Card>;
}
