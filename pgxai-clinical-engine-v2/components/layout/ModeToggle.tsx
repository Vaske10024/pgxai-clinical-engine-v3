import Link from "next/link";
export function ModeToggle({ active }: { active: "simple" | "detailed" }) {
  return <div className="inline-flex rounded-2xl bg-white/10 p-1 ring-1 ring-white/20"><Link href="/simple" className={`rounded-xl px-3 py-2 text-sm font-bold ${active === "simple" ? "bg-white text-teal-900" : "text-white"}`}>Simple</Link><Link href="/detailed" className={`rounded-xl px-3 py-2 text-sm font-bold ${active === "detailed" ? "bg-white text-teal-900" : "text-white"}`}>Detailed</Link></div>;
}
