import type { ReactNode } from "react";
export type BadgeTone = "slate" | "teal" | "amber" | "red" | "blue" | "green";
export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: BadgeTone }) {
  const tones: Record<BadgeTone, string> = { slate: "bg-slate-100 text-slate-800 ring-slate-200", teal: "bg-teal-50 text-teal-800 ring-teal-200", amber: "bg-amber-50 text-amber-900 ring-amber-200", red: "bg-red-50 text-red-800 ring-red-200", blue: "bg-blue-50 text-blue-800 ring-blue-200", green: "bg-emerald-50 text-emerald-800 ring-emerald-200" };
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ${tones[tone]}`}>{children}</span>;
}
