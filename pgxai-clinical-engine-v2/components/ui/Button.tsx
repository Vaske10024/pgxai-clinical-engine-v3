import type { ButtonHTMLAttributes, ReactNode } from "react";
const variants = {
  primary: "bg-teal-700 text-white hover:bg-teal-800",
  secondary: "bg-white text-slate-900 ring-1 ring-slate-200 hover:bg-slate-50",
  ghost: "bg-transparent text-teal-800 hover:bg-teal-50"
};
export function Button({ children, variant = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode; variant?: keyof typeof variants }) {
  return <button className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-bold transition ${variants[variant]} ${className}`} {...props}>{children}</button>;
}
