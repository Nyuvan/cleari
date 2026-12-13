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
    <div className="preview-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="panel-kicker">Source document</p>
        <span className={`chip ${isSample ? "chip-interpretation" : "chip-neutral"}`}>
          {isSample ? "Mock sample" : "Extracted text"}
        </span>
      </div>

      {fileUrl && fileType.startsWith("image/") && (
        // Local object URL preview; analysis upload happens separately via /api/analyze.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={fileUrl} alt="Preview of the uploaded document" className="preview-media mt-3" />
      )}
      {fileUrl && fileType === "application/pdf" && (
        <div className="mt-3">
          <iframe title="Preview of the uploaded PDF" src={`${fileUrl}#page=1`} className="preview-iframe" />
          <p className="mt-1.5 text-[0.7rem] text-[var(--ink-dim)]">Your PDF, previewed locally.</p>
        </div>
      )}

      <div className="preview-frame mt-3" aria-label={isSample ? "Sample document text" : "Extracted document text"}>
        <div className="preview-text">
          {previewLines.map((line, i) => {
            const active = activeEvidence === line.evidenceId && line.evidenceId;
            return (
              <p
                key={line.id}
                ref={(el) => { lineRefs.current[line.id] = el; }}
                data-line-id={line.id}
                className={`preview-line ${i === 0 ? "first" : "mb-1"} ${active ? "active" : ""}`}
              >
                {line.text}
              </p>
            );
          })}
        </div>
      </div>
      <p className="preview-caption">
        {isSample
          ? "Sample letter text used for the mock preview."
          : isRealAi
            ? "Lines extracted from your document, shown with their page numbers. Highlighted lines are the quoted evidence behind each claim."
            : "These lines are the sample text behind the mock analysis."}
      </p>
    </div>
  );
}
