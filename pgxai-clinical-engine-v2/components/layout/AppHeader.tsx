import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/constants";
const nav = [["Simple", "/simple"], ["Detailed", "/detailed"], ["Compare", "/compare"], ["Rules", "/rules"], ["Methodology", "/methodology"], ["Roadmap", "/roadmap"]] as const;
export function AppHeader() {
  return <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between"><Link href="/" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-700 font-black text-white">PGx</span><span><span className="block text-lg font-black">{PRODUCT_NAME}</span><span className="block text-xs font-semibold text-slate-500">Explainable pharmacogenomics</span></span></Link><nav className="flex flex-wrap gap-2">{nav.map(([label, href]) => <Link key={href} href={href} className="rounded-full px-3 py-2 text-sm font-bold text-slate-700 hover:bg-teal-50 hover:text-teal-800">{label}</Link>)}</nav></div></header>;
}
