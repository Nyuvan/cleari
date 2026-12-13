"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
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

const STATUS_CHIP: Record<string, string> = {
  document_fact: "chip-fact",
  interpretation: "chip-interpretation",
  not_in_document: "chip-not",
};

const CATEGORY_TONES = [
  { cat: "var(--sky)", tint: "var(--tint-sky)" },
  { cat: "var(--violet)", tint: "var(--tint-violet)" },
  { cat: "var(--mint)", tint: "var(--tint-mint)" },
  { cat: "var(--coral)", tint: "var(--tint-coral)" },
  { cat: "var(--amber)", tint: "var(--tint-amber)" },
];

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

function StatusChip({ status }: { status?: string }) {
  if (!status || !STATUS_LABEL[status]) return null;
  return <span className={`chip ${STATUS_CHIP[status] ?? "chip-neutral"}`}>{STATUS_LABEL[status]}</span>;
}

function EvidenceLink({ id, onSelect }: { id: string; onSelect: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onSelect(id)} className="evidence-link">
      Evidence
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7 17 17 7M8 7h9v9" />
      </svg>
    </button>
  );
}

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
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="panel-kicker">Explain my document in</span>
              <div className="segmented" role="group" aria-label="Analysis language">
                <button
                  type="button"
                  aria-pressed={language === "en"}
                  onClick={() => setLanguage("en")}
                  className="seg-btn"
                >
                  English
                </button>
                <button
                  type="button"
                  aria-pressed={language === "hi"}
                  onClick={() => setLanguage("hi")}
                  className="seg-btn"
                >
                  हिंदी · Hindi
                </button>
              </div>
            </div>
            <p className="text-xs text-[var(--ink-dim)]">Quotes always stay in the document&apos;s original words.</p>
          </div>
          <UploadZone onFile={handleFile} onSample={handleSample} busy={phase === "loading"} />
        </>
      )}

      {error && (
        <div role="alert" className="callout callout-danger rise mt-4">
          <p className="font-semibold">That file cannot be used</p>
          <p className="mt-1">{error}</p>
          <p className="mt-1 text-[var(--ink-soft)]">Choose a different PDF or image, or open the sample workspace instead.</p>
        </div>
      )}

      {phase === "loading" && (
        <div aria-live="polite" className="loading-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="panel-title">
              <span className="mark" style={{ "--mark": "var(--violet)" } as CSSProperties} />
              Analysing {file?.name}
            </p>
            <span className="chip chip-interpretation">Working</span>
          </div>
          <div className="loading-bar" />
          <ul className="mt-4 space-y-2.5">
            {loadingSteps.map((step) => (
              <li
                key={step}
                className={`step ${doneSteps.includes(step) ? "done" : "shimmer"}`}
                aria-label={doneSteps.includes(step) ? `${step} done` : step}
              >
                <span className="step-dot" aria-hidden="true" />
                {step}
              </li>
            ))}
          </ul>
          <p className="mt-3.5 text-sm leading-relaxed text-[var(--ink-soft)]">
            {file?.isSample
              ? "This is a simulated wait for the design preview. No analysis is running."
              : "Your document is being read on the server. This usually takes a few seconds."}
          </p>
        </div>
      )}

      {phase === "done" && file && analysis && (
        <section aria-labelledby="workspace-heading" className="rise">
          <div className="result-head flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="eyebrow no-rule">
                <span className="chip chip-fact">Analysis ready</span>
              </p>
              <h2 id="workspace-heading" className="result-title">
                {analysis.documentTitle}
              </h2>
              <p className="meta">
                <span className="truncate">{file.name}</span>
                {!file.isSample && (
                  <>
                    <span className="meta-dot" aria-hidden="true" />
                    <span>{formatBytes(file.size)}</span>
                  </>
                )}
                <span className="meta-dot" aria-hidden="true" />
                <span className="chip chip-neutral">{language === "hi" ? "हिंदी · Hindi" : "English"}</span>
                <span className={`chip ${analysis.isReal ? "chip-verified" : "chip-interpretation"}`}>
                  {analysis.isReal ? "AI analysis" : "Mock analysis"}
                </span>
              </p>
            </div>
            <button type="button" onClick={reset} className="btn btn-ghost">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              New document
            </button>
          </div>

          {analysis.isReal ? (
            <p role="note" className="callout callout-ai mb-5">
              <strong>AI-generated analysis.</strong> Every fact links to a quoted line, and quotes are checked
              against the extracted document text on the server. Still verify important dates and amounts in your
              document. Free-tier AI may retain submissions for service improvement — avoid highly sensitive documents.
            </p>
          ) : (
            <p role="note" className="callout callout-mock mb-5">
              <strong>Mock data — not AI-generated.</strong> Everything in this workspace is sample content provided for demonstration.
            </p>
          )}

          <div className="grid gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.3fr)]">
            <div className="rise rise-1 lg:sticky lg:top-24 lg:self-start">
              <DocumentPreview
                previewLines={analysis.previewLines}
                activeEvidence={activeEvidence}
                fileUrl={file.url}
                fileType={file.type}
                isSample={file.isSample}
                isRealAi={analysis.isReal}
              />
              {analysis.isReal && (
                <div className="panel panel-muted mt-3">
                  <p className="panel-kicker">Reading the labels</p>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--ink-soft)]">
                    <li className="flex flex-wrap items-center gap-2"><span className="chip chip-fact">Stated</span> directly quoted from your document.</li>
                    <li className="flex flex-wrap items-center gap-2"><span className="chip chip-interpretation">Interpretation</span> inferred — check the wording.</li>
                    <li className="flex flex-wrap items-center gap-2"><span className="chip chip-not">Not stated</span> the document does not say.</li>
                  </ul>
                </div>
              )}
            </div>

            <div className="space-y-5">
              <section aria-labelledby="summary-heading" className="panel summary-panel rise rise-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id="summary-heading" className="panel-title">
                    <span className="mark" style={{ "--mark": "var(--violet)" } as CSSProperties} />
                    Summary in plain language
                  </h3>
                  <span className="panel-kicker">The short version</span>
                </div>
                <p className="summary-text">{analysis.summary}</p>
                <p className="panel-foot">
                  {analysis.isReal
                    ? "AI summary of your document. Facts below carry their source status."
                    : "Sample summary — written for this preview, not generated from your file."}
                </p>
              </section>

              <div className="grid gap-5 sm:grid-cols-2">
                <section aria-labelledby="facts-heading" className="panel rise rise-2">
                  <h3 id="facts-heading" className="panel-title">
                    <span className="mark" style={{ "--mark": "var(--sky)" } as CSSProperties} />
                    Key facts
                  </h3>
                  {analysis.facts.length > 0 ? (
                    <div className="fact-grid mt-3.5">
                      {analysis.facts.map((f) => (
                        <div key={f.label} className="fact-tile">
                          <p className="fact-label">{f.label}</p>
                          <p className="fact-value">{f.value}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <StatusChip status={f.epistemicStatus} />
                            {f.evidenceId && <EvidenceLink id={f.evidenceId} onSelect={setActiveEvidence} />}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-[var(--ink-soft)]">Not stated in the document.</p>
                  )}
                </section>

                <section aria-labelledby="deadlines-heading" className="panel rise rise-2">
                  <h3 id="deadlines-heading" className="panel-title">
                    <span className="mark" style={{ "--mark": "var(--coral)" } as CSSProperties} />
                    Key deadlines
                  </h3>
                  <ul className="mt-4 space-y-0">
                    {analysis.deadlines.map((d) => (
                      <li key={d.label} className="deadline-item">
                        <p className="deadline-label">{d.label}</p>
                        <p className="deadline-date">
                          <span className="font-semibold text-[var(--ink)]">{d.date}</span>
                          {d.evidenceId && <EvidenceLink id={d.evidenceId} onSelect={setActiveEvidence} />}
                        </p>
                        {d.epistemicStatus && <div className="mt-1.5"><StatusChip status={d.epistemicStatus} /></div>}
                      </li>
                    ))}
                    {analysis.deadlines.length === 0 && <li className="text-sm text-[var(--ink-soft)]">Not stated in the document.</li>}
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
                .map(([title, items], i) => {
                  const tone = CATEGORY_TONES[i % CATEGORY_TONES.length];
                  return (
                    <section
                      key={title}
                      aria-label={title}
                      className="panel category-panel rise rise-3"
                      style={{ "--cat": tone.cat, "--cat-tint": tone.tint } as CSSProperties}
                    >
                      <h3 className="panel-title">
                        <span className="mark" style={{ "--mark": tone.cat } as CSSProperties} />
                        {title}
                      </h3>
                      <ul className="mt-3 space-y-2.5">
                        {items.map((item) => (
                          <li key={item.label + item.value} className="border-b border-[var(--line)] pb-2.5 last:border-0 last:pb-0">
                            <div className="category-row">
                              <span className="term">{item.label}</span>
                              <span className="val">{item.value}</span>
                              {item.evidenceId && <EvidenceLink id={item.evidenceId} onSelect={setActiveEvidence} />}
                            </div>
                            {item.epistemicStatus && <div className="mt-1.5"><StatusChip status={item.epistemicStatus} /></div>}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}

              <section aria-labelledby="evidence-heading" className="panel rise rise-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id="evidence-heading" className="panel-title">
                    <span className="mark" style={{ "--mark": "var(--violet)" } as CSSProperties} />
                    Evidence references
                  </h3>
                  <span className="chip chip-neutral">{analysis.evidence.length} quotes</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--ink-soft)]">
                  Select a reference to highlight the matching line in the document.
                </p>
                <ul className="mt-3.5 space-y-2">
                  {analysis.evidence.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => setActiveEvidence(e.id)}
                        aria-pressed={activeEvidence === e.id}
                        className="evidence-item"
                      >
                        <span className="evidence-head">
                          <span>{e.label}</span>
                          <span className="chip chip-neutral">{e.location}</span>
                          {e.verified === true && <span className="chip chip-verified">Verified</span>}
                          {e.verified === false && <span className="chip chip-unverified">Quote not found</span>}
                        </span>
                        <span className="evidence-quote">{e.quote}</span>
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
  const pct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;

  return (
    <section aria-labelledby="next-steps-heading" className="panel rise rise-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="next-steps-heading" className="panel-title">
          <span className="mark" style={{ "--mark": "var(--mint)" } as CSSProperties} />
          Next steps · action map
        </h3>
        <span className="chip chip-fact">{doneCount} of {steps.length} done</span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-soft)]" aria-live="polite">
        Ticking these only affects this preview — nothing is saved or sent anywhere.
      </p>
      <div className="progress mt-3" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Next steps completed">
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
      <ul className="mt-3 space-y-0.5">
        {steps.map((step) => (
          <li key={step.id} className="check-row">
            <input
              id={`step-${step.id}`}
              type="checkbox"
              checked={Boolean(checked[step.id])}
              onChange={() => setChecked((c) => ({ ...c, [step.id]: !c[step.id] }))}
              className="check-box"
            />
            <label
              htmlFor={`step-${step.id}`}
              className={`flex-1 cursor-pointer text-sm leading-relaxed ${checked[step.id] ? "text-[var(--ink-soft)] line-through decoration-[var(--line-strong)]" : "text-[var(--ink)]"}`}
            >
              {step.text}
            </label>
            {step.evidenceId && (
              <button
                type="button"
                onClick={() => onSelectEvidence(step.evidenceId!)}
                className="evidence-link shrink-0 pt-0.5"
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
