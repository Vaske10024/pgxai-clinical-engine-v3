"use client";
import { useEffect, useRef } from "react";

const SEQ1 = "TCCCGGCAATCAGCGCCCCCGGCACTGCATGAGCACCACCGGGCGCCGGCGTAAAGTAATTCAGCACCAGGGACCCCTCTTACCGACGGTAATACCTTTACACTTGAG";
const SEQ2 = "CGGGACAGAACAAACGAAACGCGACCCGAGTATGAAGAATGAATTGGCATCATCAGTAGCGGCTCCATTCCTTTCCCCAGAATTTTTGGTCTCCGGCGTTCCATTCT";

const COLORS: Record<string, string> = {
  A: "#4ade80",
  T: "#60a5fa",
  C: "#f97316",
  G: "#a78bfa",
};

const MESSAGES = [
  "Resolving CYP2D6 diplotype...",
  "Applying phenoconversion rules...",
  "Evaluating drug interactions...",
  "Scoring antidepressant candidates...",
  "Generating clinical report...",
];

export function DnaLoadingScreen() {
  const line1Ref = useRef<HTMLDivElement>(null);
  const line2Ref = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const flickerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const msgIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const msgIndexRef = useRef(0);

  useEffect(() => {
    const renderSeq = (el: HTMLDivElement, seq: string) => {
      el.innerHTML = "";
      for (const ch of seq) {
        const span = document.createElement("span");
        span.textContent = ch;
        span.style.cssText = `
          display:inline-block;
          font-family:monospace;
          font-size:12px;
          font-weight:500;
          letter-spacing:0.5px;
          color:${COLORS[ch] ?? "#888"};
          transition:opacity 0.3s, transform 0.25s;
          opacity:0.35;
        `;
        el.appendChild(span);
      }
    };

    if (line1Ref.current) renderSeq(line1Ref.current, SEQ1);
    if (line2Ref.current) renderSeq(line2Ref.current, SEQ2);

    const allNt = (): HTMLSpanElement[] => [
      ...(line1Ref.current?.querySelectorAll("span") ?? []),
      ...(line2Ref.current?.querySelectorAll("span") ?? []),
    ] as HTMLSpanElement[];

    let i = 0;
    intervalRef.current = setInterval(() => {
      const nts = allNt();
      if (!nts.length) return;
      nts.forEach((n) => {
        n.style.opacity = "0.35";
        n.style.transform = "scale(1)";
      });
      for (let j = 0; j < 6; j++) {
        const idx = (i + j) % nts.length;
        nts[idx].style.opacity = "1";
        nts[idx].style.transform = "scale(1.35)";
      }
      i = (i + 1) % nts.length;
    }, 55);

    flickerRef.current = setInterval(() => {
      const nts = allNt();
      if (!nts.length) return;
      const idx = Math.floor(Math.random() * nts.length);
      nts[idx].style.opacity = "1";
      nts[idx].style.transform = "scale(1.5)";
      setTimeout(() => {
        nts[idx].style.opacity = "0.35";
        nts[idx].style.transform = "scale(1)";
      }, 280);
    }, 120);

    const msgEl = document.getElementById("dna-loading-msg");
    msgIntervalRef.current = setInterval(() => {
      msgIndexRef.current = (msgIndexRef.current + 1) % MESSAGES.length;
      if (msgEl) msgEl.textContent = MESSAGES[msgIndexRef.current];
    }, 900);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (flickerRef.current) clearInterval(flickerRef.current);
      if (msgIntervalRef.current) clearInterval(msgIntervalRef.current);
    };
  }, []);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "3rem 1rem",
        gap: "1.5rem",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "680px",
          overflow: "hidden",
          lineHeight: "2",
        }}
      >
        <div ref={line1Ref} style={{ display: "flex", flexWrap: "wrap" }} />
        <div ref={line2Ref} style={{ display: "flex", flexWrap: "wrap", marginTop: "2px" }} />
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem" }}>
        <p
          id="dna-loading-msg"
          style={{
            fontSize: "14px",
            color: "var(--color-text-secondary)",
            fontFamily: "var(--font-mono)",
            transition: "opacity 0.3s",
            margin: 0,
          }}
        >
          {MESSAGES[0]}
        </p>
        <div
          style={{
            display: "flex",
            gap: "6px",
            marginTop: "4px",
          }}
        >
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                background: "var(--color-text-secondary)",
                animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                opacity: 0.5,
              }}
            />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.25; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}