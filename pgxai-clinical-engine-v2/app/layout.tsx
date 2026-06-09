import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppFooter } from "@/components/layout/AppFooter";
import { PRODUCT_NAME, PROJECT_SUBTITLE } from "@/lib/constants";
export const metadata: Metadata = { title: `${PRODUCT_NAME} — ${PROJECT_SUBTITLE}`, description: "Educational clinical decision-support prototype for explainable pharmacogenomic antidepressant selection." };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="min-h-screen bg-slate-50 antialiased"><AppHeader />{children}<AppFooter /></body></html>;
}
