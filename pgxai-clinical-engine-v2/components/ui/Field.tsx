import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="text-sm font-bold text-slate-800">{label}</span>{hint && <span className="ml-2 text-xs text-slate-500">{hint}</span>}<div className="mt-2">{children}</div></label>;
}
export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-teal-600 focus:ring-2" {...props} />;
}
export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className="min-h-24 w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-teal-600 focus:ring-2" {...props} />;
}
export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none ring-teal-600 focus:ring-2" {...props} />;
}
export function Checkbox({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700"><input type="checkbox" className="h-4 w-4 accent-teal-700" {...props} />{label}</label>;
}
