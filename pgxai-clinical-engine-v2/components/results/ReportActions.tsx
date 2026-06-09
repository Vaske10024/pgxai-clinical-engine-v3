"use client";
import { Button } from "@/components/ui/Button";
export function ReportActions({ data, filename }: { data: unknown; filename: string }) {
  function exportJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
  return <div className="flex flex-wrap gap-2"><Button type="button" variant="secondary" onClick={exportJson}>Export JSON</Button><Button type="button" variant="secondary" onClick={() => window.print()}>Print report</Button><Button type="button" variant="secondary" onClick={() => window.print()}>Mock Export PDF</Button></div>;
}
