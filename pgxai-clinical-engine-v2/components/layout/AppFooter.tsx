import { REQUIRED_DISCLAIMER } from "@/lib/constants";
export function AppFooter() {
  return <footer className="mt-14 border-t border-slate-200 bg-white"><div className="mx-auto max-w-7xl px-4 py-8 text-sm leading-6 text-slate-600"><p className="font-bold text-slate-900">PGxAI · BIO4AI Hackathon BelBi 2026</p><p className="mt-2">{REQUIRED_DISCLAIMER}</p></div></footer>;
}
