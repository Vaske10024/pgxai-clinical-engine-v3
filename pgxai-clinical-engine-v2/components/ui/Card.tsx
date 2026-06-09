import type { ReactNode } from "react";
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`print-card rounded-3xl border border-slate-200 bg-white p-5 shadow-soft ${className}`}>{children}</section>;
}
export function CardHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"><div>{eyebrow && <p className="text-xs font-black uppercase tracking-[.24em] text-teal-700">{eyebrow}</p>}<h2 className="text-xl font-black text-slate-950">{title}</h2>{description && <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">{description}</p>}</div>{action}</div>;
}
