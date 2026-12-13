"use client";

import { useEffect, useRef, useState } from "react";
import UploadZone from "./UploadZone";
import DocumentPreview from "./DocumentPreview";
import ChatPanel, { type GroundedReply } from "./ChatPanel";
import { analysisCacheKey, chatCacheKey, fallbackFingerprint, fileFingerprint, mergeEvidenceById } from "@/lib/file-cache";
import { mockAnalysis } from "@/lib/mock-analysis";
import { formatBytes, validateFile } from "@/lib/validate";
import type { AnalysisResult } from "@/lib/ai/schema";

// Unified display shape: the M1 sample and the real M2 analysis render through
// the same sections. Real results add epistemic status and extra claim groups.
type ViewFact = { label: string; value: string; evidenceId?: string; epistemicStatus?: string };
type ViewAnalysis = {
  documentTitle: string;
  summary: string;
  isReal: boolean;
  facts: ViewFact[];
  deadlines: { label: string; date: string; evidenceId?: string; epistemicStatus?: string }[];
  amounts: ViewFact[];
  obligations: ViewFact[];
  eligibility: ViewFact[];
  consequences: ViewFact[];
  warnings: ViewFact[];
  evidence: { id: string; label: string; quote: string; location: string; page?: number; verified?: boolean }[];
  nextSteps: { id: string; text: string; evidenceId?: string; epistemicStatus?: string }[];
  previewLines: { id: string; text: string; evidenceId?: string }[];
  /** Full extracted text sent (only) to /api/chat so answers stay document-bound. */
  extractedText: string;
};

const STATUS_LABEL: Record<string, string> = {
  document_fact: "Stated in the document",
  interpretation: "Interpretation",
  not_in_document: "Not stated in the document",
};

function mockView(): ViewAnalysis {
  return { ...mockAnalysis, isReal: false, amounts: [], obligations: [], eligibility: [], consequences: [], warnings: [], extractedText: "" };
}

function realView(r: AnalysisResult): ViewAnalysis {
  return {
    documentTitle: r.documentTitle,
    summary: r.summary,
    isReal: true,
    facts: r.facts,
    deadlines: r.deadlines,
    amounts: r.amounts.map((a) => ({ label: a.label, value: a.amount, evidenceId: a.evidenceId, epistemicStatus: a.epistemicStatus })),
    obligations: r.obligations.map((o) => ({ label: o.party, value: o.duty, evidenceId: o.evidenceId, epistemicStatus: o.epistemicStatus })),
    eligibility: r.eligibility,
    consequences: r.consequences,
    warnings: r.warnings,
    evidence: r.evidence.map((e) => ({ id: e.id, label: e.label, quote: e.quote, location: `Page ${e.page}`, page: e.page, verified: e.verified })),
    nextSteps: r.nextSteps,
    previewLines: r.previewLines,
    extractedText: r.extractedFullText ?? r.previewLines.map((l) => l.text).join("\n"),
  };
}

type Phase = "empty" | "loading" | "done" | "error";
type LoadedFile = { name: string; size: number; type: string; url: string | null; isSample: boolean };

const loadingSteps = ["Reading the document layout…", "Picking out the key facts…", "Linking each fact to its evidence…"];

export default function Workspace() {
  const [phase, setPhase] = useState<Phase>("empty");
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [activeEvidence, setActiveEvidence] = useState<string | null>(null);
  const [doneSteps, setDoneSteps] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<ViewAnalysis | null>(null);
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const timer = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Session-only reuse (survives reset(), dies with the page): identical file
  // content + language reuses the analysis; chat answers are keyed by document.
  const analysisCacheRef = useRef(new Map<string, ViewAnalysis>());
  const docKeyRef = useRef("");
  const chatCacheRef = useRef(new Map<string, GroundedReply>());

  // Revoke the previous object URL when the file changes or on unmount.
  // (Do not clear the analysis timer here — that would cancel the pending
  // transition to "done" as soon as setFile re-renders.)
  useEffect(() => () => {
    if (file?.url) URL.revokeObjectURL(file.url);
  }, [file?.url]);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function beginLoading(loaded: LoadedFile) {
    // A new load supersedes any pending completion timer from the previous one.
    if (timer.current) window.clearTimeout(timer.current);
    setFile(loaded);
    setError(null);
    setActiveEvidence(null);
    setAnalysis(null);
    setDoneSteps([]);
    setPhase("loading");
    loadingSteps.forEach((step, i) => {
      window.setTimeout(() => setDoneSteps((s) => (s.includes(step) ? s : [...s, step])), 350 * (i + 1));
    });
  }

  // Sample path: unchanged M1 behaviour, clearly labelled as mock.
  function startMockAnalysis(loaded: LoadedFile) {
    beginLoading(loaded);
    timer.current = window.setTimeout(() => {
      setDoneSteps(loadingSteps);
      setAnalysis(mockView());
      setPhase("done");
    }, 1400);
  }

  // Real path: upload to the server pipeline (credentials never reach the browser).
  async function startRealAnalysis(loaded: LoadedFile, candidate: File, docKey: string) {
    if (docKeyRef.current !== docKey) {
      docKeyRef.current = docKey;
      chatCacheRef.current.clear();
    }
    const cacheKey = analysisCacheKey(docKey, language);
    const cached = analysisCacheRef.current.get(cacheKey);
    beginLoading(loaded);
    if (cached) {
      // Identical file + language already analysed this session: reuse, no API call.
      timer.current = window.setTimeout(() => {
        setDoneSteps(loadingSteps);
        setAnalysis(cached);
        setPhase("done");
      }, 600);
      return;
    }
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const form = new FormData();
      form.append("file", candidate);
      form.append("language", language);
      const res = await fetch("/api/analyze", { method: "POST", body: form, signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed. Please try again.");
      }
      const view = realView(data as AnalysisResult);
      analysisCacheRef.current.set(cacheKey, view);
      setDoneSteps(loadingSteps);
      setAnalysis(view);
      setPhase("done");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return; // reset() aborted
      setError(err instanceof Error ? err.message : "Analysis failed. Please try again.");
      setPhase("error");
    }
  }

  async function handleFile(candidate: File) {
    const result = validateFile(candidate);
    if (!result.ok) {
      setError(result.message);
      setPhase("error");
      return;
    }
    const docKey = await fileFingerprint(candidate).catch(async () =>
      fallbackFingerprint(await candidate.arrayBuffer())
    );
    void startRealAnalysis(
      {
        name: candidate.name,
        size: candidate.size,
        type: candidate.type,
        url: URL.createObjectURL(candidate),
        isSample: false,
      },
      candidate,
      docKey
    );
  }

  function handleSample() {
    startMockAnalysis({ name: "Sample — lease renewal letter", size: 0, type: "text/plain", url: null, isSample: true });
  }

  function reset() {
    if (timer.current) window.clearTimeout(timer.current);
    abortRef.current?.abort();
    if (file?.url) URL.revokeObjectURL(file.url);
    setFile(null);
    setAnalysis(null);
    setError(null);
    setPhase("empty");
  }

  const evidenceById = new Map((analysis?.evidence ?? []).map((e) => [e.id, e]));

  return (
    <div>
      {phase !== "done" && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Analysis language">
            <span className="text-sm font-medium text-[var(--color-ink-soft)]">Explain my document in:</span>
            <button
              type="button"
              aria-pressed={language === "en"}
              onClick={() => setLanguage("en")}
              className={`press min-h-10 rounded-full px-4 text-sm font-semibold ${language === "en" ? "bg-[var(--color-ink)] text-white" : "border border-[var(--color-line)] bg-[var(--color-sheet)]"}`}
            >
              English
            </button>
            <button
              type="button"
              aria-pressed={language === "hi"}
              onClick={() => setLanguage("hi")}
              className={`press min-h-10 rounded-full px-4 text-sm font-semibold ${language === "hi" ? "bg-[var(--color-ink)] text-white" : "border border-[var(--color-line)] bg-[var(--color-sheet)]"}`}
            >
              हिंदी (Hindi)
            </button>
          </div>
          <UploadZone onFile={handleFile} onSample={handleSample} busy={phase === "loading"} />
        </>
      )}

      {error && (
        <div role="alert" className="rise mt-4 rounded-xl border border-[var(--color-danger)] bg-[var(--color-danger-bg)] px-5 py-4">
          <p className="font-semibold text-[var(--color-danger)]">That file cannot be used</p>
          <p className="mt-1 text-sm leading-relaxed">{error}</p>
          <p className="mt-1 text-sm text-[var(--color-ink-soft)]">Choose a different PDF or image, or open the sample workspace instead.</p>
        </div>
      )}

      {phase === "loading" && (
        <div aria-live="polite" className="mt-6 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-6">
          <p className="font-semibold">Analysing {file?.name}…</p>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-ink-soft)]">
            {loadingSteps.map((step) => (
              <li key={step} className={doneSteps.includes(step) ? "" : "shimmer"} aria-label={doneSteps.includes(step) ? `${step} done` : step}>
                {doneSteps.includes(step) ? "Done — " : ""}{step}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">{file?.isSample ? "This is a simulated wait for the design preview. No analysis is running." : "Your document is being read on the server. This usually takes a few seconds."}</p>
        </div>
      )}

      {phase === "done" && file && analysis && (
        <section aria-labelledby="workspace-heading" className="rise">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="workspace-heading" className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight sm:text-3xl">
                {analysis.documentTitle}
              </h2>
              <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
                {analysis.isReal
                  ? `${file.name} · ${formatBytes(file.size)} · AI analysis in ${language === "hi" ? "Hindi" : "English"}`
                  : "Sample document · mock analysis"}
              </p>
            </div>
            <button type="button" onClick={reset} className="press min-h-11 rounded-full border border-[var(--color-ink)] px-5 text-sm font-semibold">
              Start over with another file
            </button>
          </div>

          {analysis.isReal ? (
            <p role="note" className="mb-6 rounded-xl border border-[var(--color-accent)] bg-[var(--color-sheet)] px-5 py-3 text-sm leading-relaxed">
              <strong>AI-generated analysis.</strong> Every fact links to a quoted line, and quotes are checked
              against the extracted document text on the server. Still verify important dates and amounts in your
              document. Free-tier AI may retain submissions for service improvement — avoid highly sensitive documents.
            </p>
          ) : (
            <p role="note" className="mb-6 rounded-xl border border-[var(--color-mock-line)] bg-[var(--color-mock-bg)] px-5 py-3 text-sm leading-relaxed">
              <strong>Mock data — not AI-generated.</strong> Everything in this workspace is sample content provided for demonstration.
            </p>
          )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="rise rise-1">
              <h3 className="mb-3 text-lg font-semibold">Document preview</h3>
              <DocumentPreview
                previewLines={analysis.previewLines}
                activeEvidence={activeEvidence}
                fileUrl={file.url}
                fileType={file.type}
                isSample={file.isSample}
                isRealAi={analysis.isReal}
              />
            </div>

            <div className="space-y-6">
              <section aria-labelledby="summary-heading" className="rise rise-1 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
                <h3 id="summary-heading" className="text-lg font-semibold">Summary in plain language</h3>
                <p className="mt-2 max-w-[65ch] leading-relaxed">{analysis.summary}</p>
                <p className="mt-3 text-xs text-[var(--color-ink-soft)]">{analysis.isReal ? "AI summary of your document. Facts below carry their source status." : "Sample summary — written for this preview, not generated from your file."}</p>
              </section>

              <div className="grid gap-6 sm:grid-cols-2">
                <section aria-labelledby="facts-heading" className="rise rise-2 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5">
                  <h3 id="facts-heading" className="text-lg font-semibold">Key facts</h3>
                  <dl className="mt-3 space-y-3">
                    {analysis.facts.map((f) => (
                      <div key={f.label}>
                        <dt className="text-sm text-[var(--color-ink-soft)]">{f.label}{f.epistemicStatus ? ` · ${STATUS_LABEL[f.epistemicStatus] ?? f.epistemicStatus}` : ""}</dt>
                        <dd className="text-[15px] font-medium">
                          {f.value}{" "}
                          {f.evidenceId && (
                            <button type="button" onClick={() => setActiveEvidence(f.evidenceId!)} className="press rounded text-sm font-semibold text-[var(--color-accent)] underline underline-offset-4">
                              Evidence
                            </button>
                          )}
                        </dd>
                      </div>
                    ))}
                    {analysis.facts.length === 0 && <p className="text-sm text-[var(--color-ink-soft)]">Not stated in the document.</p>}
                  </dl>
                </section>

                <section aria-labelledby="deadlines-heading" className="rise rise-2 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5">
                  <h3 id="deadlines-heading" className="text-lg font-semibold">Key deadlines</h3>
                  <ul className="mt-3 space-y-3">
                    {analysis.deadlines.map((d) => (
                      <li key={d.label}>
                        <p className="text-[15px] font-medium">{d.label}{d.epistemicStatus ? ` · ${STATUS_LABEL[d.epistemicStatus] ?? d.epistemicStatus}` : ""}</p>
                        <p className="text-sm text-[var(--color-ink-soft)]">
                          {d.date}{" "}
                          {d.evidenceId && (
                            <button type="button" onClick={() => setActiveEvidence(d.evidenceId!)} className="press rounded text-sm font-semibold text-[var(--color-accent)] underline underline-offset-4">
                              Evidence
                            </button>
                          )}
                        </p>
                      </li>
                    ))}
                    {analysis.deadlines.length === 0 && <li className="text-sm text-[var(--color-ink-soft)]">Not stated in the document.</li>}
                  </ul>
                </section>
              </div>

              {(
                [
                  ["Amounts", analysis.amounts],
                  ["Obligations", analysis.obligations],
                  ["Eligibility", analysis.eligibility],
                  ["Consequences", analysis.consequences],
                  ["Warnings", analysis.warnings],
                ] as [string, ViewFact[]][]
              )
                .filter(([, items]) => items.length > 0)
                .map(([title, items]) => (
                  <section key={title} aria-label={title} className="rise rise-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <ul className="mt-3 space-y-3">
                      {items.map((item) => (
                        <li key={item.label + item.value}>
                          <p className="text-[15px] font-medium">
                            {item.label}: {item.value}{" "}
                            {item.evidenceId && (
                              <button type="button" onClick={() => setActiveEvidence(item.evidenceId!)} className="press rounded text-sm font-semibold text-[var(--color-accent)] underline underline-offset-4">
                                Evidence
                              </button>
                            )}
                          </p>
                          {item.epistemicStatus && <p className="text-sm text-[var(--color-ink-soft)]">{STATUS_LABEL[item.epistemicStatus] ?? item.epistemicStatus}</p>}
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}

              <section aria-labelledby="evidence-heading" className="rise rise-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
                <h3 id="evidence-heading" className="text-lg font-semibold">Evidence references</h3>
                <p className="mt-1 text-sm text-[var(--color-ink-soft)]">Select a reference to highlight the matching line in the document.</p>
                <ul className="mt-4 space-y-2">
                  {analysis.evidence.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => setActiveEvidence(e.id)}
                        aria-pressed={activeEvidence === e.id}
                        className={`press w-full rounded-xl border px-4 py-3 text-left ${
                          activeEvidence === e.id
                            ? "border-[var(--color-accent)] bg-[var(--color-mock-bg)]"
                            : "border-[var(--color-line)] hover:border-[var(--color-accent)]"
                        }`}
                      >
                        <span className="block text-sm font-semibold">
                          {e.label} <span className="font-normal text-[var(--color-ink-soft)]">· {e.location}{e.verified === false ? " · quote not found in extracted text" : ""}</span>
                        </span>
                        <span className="mt-0.5 block font-[family-name:var(--font-doc)] text-sm italic leading-relaxed">{e.quote}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <NextSteps steps={analysis.nextSteps} onSelectEvidence={setActiveEvidence} evidenceById={evidenceById} />
              <div className="rise rise-3">
                {analysis.isReal ? (
                  <ChatPanel
                    evidence={analysis.evidence}
                    onSelectEvidence={setActiveEvidence}
                    grounded={async (question): Promise<GroundedReply> => {
                      const cacheKey = chatCacheKey(docKeyRef.current, question, language);
                      const hit = chatCacheRef.current.get(cacheKey);
                      if (hit) return hit; // same question this session: no API call
                      const res = await fetch("/api/chat", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          question,
                          language,
                          extractedText: analysis.extractedText,
                          evidence: analysis.evidence,
                        }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (!res.ok) throw new Error(data.error || "Chat failed. Please try again.");
                      // Merge any newly returned evidence so chips can highlight it.
                      const returned = (data.evidence ?? []) as ViewAnalysis["evidence"];
                      if (returned.length > 0) {
                        const merged = mergeEvidenceById(analysis.evidence, returned);
                        setAnalysis((prev) => (prev ? { ...prev, evidence: mergeEvidenceById(prev.evidence, returned) } : prev));
                        // Keep the cached analysis in sync so a post-reset cache hit
                        // still resolves these evidence chips/highlights.
                        const entryKey = analysisCacheKey(docKeyRef.current, language);
                        const entry = analysisCacheRef.current.get(entryKey);
                        if (entry) analysisCacheRef.current.set(entryKey, { ...entry, evidence: merged });
                      }
                      chatCacheRef.current.set(cacheKey, data as GroundedReply);
                      return data;
                    }}
                  />
                ) : (
                  <ChatPanel evidence={mockAnalysis.evidence} onSelectEvidence={setActiveEvidence} />
                )}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function NextSteps({
  steps,
  onSelectEvidence,
  evidenceById,
}: {
  steps: ViewAnalysis["nextSteps"];
  onSelectEvidence: (id: string) => void;
  evidenceById: Map<string, { label: string }>;
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const doneCount = steps.filter((s) => checked[s.id]).length;

  return (
    <section aria-labelledby="next-steps-heading" className="rise rise-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
      <h3 id="next-steps-heading" className="text-lg font-semibold">Next steps</h3>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]" aria-live="polite">
        {doneCount} of {steps.length} done. Ticking these only affects this preview.
      </p>
      <ul className="mt-4 space-y-3">
        {steps.map((step) => (
          <li key={step.id} className="flex items-start gap-3">
            <input
              id={`step-${step.id}`}
              type="checkbox"
              checked={Boolean(checked[step.id])}
              onChange={() => setChecked((c) => ({ ...c, [step.id]: !c[step.id] }))}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#0f5f56]"
            />
            <label htmlFor={`step-${step.id}`} className={`flex-1 leading-relaxed ${checked[step.id] ? "text-[var(--color-ink-soft)] line-through" : ""}`}>
              {step.text}
            </label>
            {step.evidenceId && (
              <button
                type="button"
                onClick={() => onSelectEvidence(step.evidenceId!)}
                className="press shrink-0 rounded text-sm font-semibold text-[var(--color-accent)] underline underline-offset-4"
                aria-label={`Show evidence for: ${step.text}`}
              >
                {evidenceById.get(step.evidenceId)?.label ?? "Evidence"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
