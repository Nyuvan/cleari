"use client";

import { useEffect, useRef } from "react";
import type { MockAnalysis } from "@/lib/mock-analysis";

type Props = {
  previewLines: MockAnalysis["previewLines"];
  activeEvidence: string | null;
  fileUrl: string | null;
  fileType: string;
  isSample: boolean;
  isRealAi?: boolean;
};

export default function DocumentPreview({ previewLines, activeEvidence, fileUrl, fileType, isSample, isRealAi }: Props) {
  const lineRefs = useRef<Record<string, HTMLParagraphElement | null>>({});

  useEffect(() => {
    if (!activeEvidence) return;
    const line = previewLines.find((l) => l.evidenceId === activeEvidence);
    if (!line) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    lineRefs.current[line.id]?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
  }, [activeEvidence, previewLines]);

  return (
    <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 shadow-sm sm:p-7">
      {fileUrl && fileType.startsWith("image/") && (
        // Local object URL preview; analysis upload happens separately via /api/analyze.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={fileUrl} alt="Preview of the uploaded document" className="mb-6 max-h-96 w-full rounded-lg object-contain" />
      )}
      {fileUrl && fileType === "application/pdf" && (
        <div className="mb-6">
          <iframe title="Preview of the uploaded PDF" src={`${fileUrl}#page=1`} className="h-80 w-full rounded-lg border border-[var(--color-line)]" />
          <p className="mt-2 text-xs text-[var(--color-ink-soft)]">Your PDF, previewed locally.</p>
        </div>
      )}
      <div aria-label={isSample ? "Sample document text" : "Extracted document text"}>
        <div className="font-[family-name:var(--font-doc)] text-[15px] leading-7 text-[var(--color-ink)]">
          {previewLines.map((line, i) => {
            const active = activeEvidence === line.evidenceId && line.evidenceId;
            return (
              <p
                key={line.id}
                ref={(el) => { lineRefs.current[line.id] = el; }}
                data-line-id={line.id}
                className={`rounded px-1 transition-colors duration-200 ${i === 0 ? "mb-3 text-lg font-semibold" : "mb-1"} ${active ? "evidence-flash" : ""}`}
              >
                {line.text}
              </p>
            );
          })}
        </div>
      </div>
      <p className="mt-5 border-t border-[var(--color-line)] pt-3 text-xs leading-relaxed text-[var(--color-ink-soft)]">
        {isSample
          ? "Sample letter text used for the mock preview."
          : isRealAi
            ? "Lines extracted from your document, shown with their page numbers. Highlighted lines are the quoted evidence behind each claim."
            : "These lines are the sample text behind the mock analysis."}
      </p>
    </div>
  );
}
