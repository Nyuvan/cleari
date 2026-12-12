"use client";

import { useEffect, useRef, useState } from "react";
import UploadZone from "./UploadZone";
import DocumentPreview from "./DocumentPreview";
import ChatPanel from "./ChatPanel";
import { mockAnalysis } from "@/lib/mock-analysis";
import { formatBytes, validateFile } from "@/lib/validate";

type Phase = "empty" | "loading" | "done" | "error";
type LoadedFile = { name: string; size: number; type: string; url: string | null; isSample: boolean };

const loadingSteps = ["Reading the document layout…", "Picking out the key facts…", "Linking each fact to its evidence…"];

export default function Workspace() {
  const [phase, setPhase] = useState<Phase>("empty");
  const [error, setError] = useState<string | null>(null);
  const [file, setFile] = useState<LoadedFile | null>(null);
  const [activeEvidence, setActiveEvidence] = useState<string | null>(null);
  const [doneSteps, setDoneSteps] = useState<string[]>([]);
  const timer = useRef<number | null>(null);

  // Revoke the previous object URL when the file changes or on unmount.
  // (Do not clear the analysis timer here — that would cancel the pending
  // transition to "done" as soon as setFile re-renders.)
  useEffect(() => () => {
    if (file?.url) URL.revokeObjectURL(file.url);
  }, [file?.url]);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function startMockAnalysis(loaded: LoadedFile) {
    setFile(loaded);
    setError(null);
    setActiveEvidence(null);
    setDoneSteps([]);
    setPhase("loading");
    // Simulated wait only — there is no analysis service in M1.
    timer.current = window.setTimeout(() => {
      setDoneSteps(loadingSteps);
      setPhase("done");
    }, 1400);
    loadingSteps.forEach((step, i) => {
      window.setTimeout(() => setDoneSteps((s) => (s.includes(step) ? s : [...s, step])), 350 * (i + 1));
    });
  }

  function handleFile(candidate: File) {
    const result = validateFile(candidate);
    if (!result.ok) {
      setError(result.message);
      setPhase("error");
      return;
    }
    startMockAnalysis({
      name: candidate.name,
      size: candidate.size,
      type: candidate.type,
      url: URL.createObjectURL(candidate),
      isSample: false,
    });
  }

  function handleSample() {
    startMockAnalysis({ name: "Sample — lease renewal letter", size: 0, type: "text/plain", url: null, isSample: true });
  }

  function reset() {
    if (timer.current) window.clearTimeout(timer.current);
    if (file?.url) URL.revokeObjectURL(file.url);
    setFile(null);
    setError(null);
    setPhase("empty");
  }

  const evidenceById = new Map(mockAnalysis.evidence.map((e) => [e.id, e]));

  return (
    <div>
      {phase !== "done" && (
        <UploadZone onFile={handleFile} onSample={handleSample} busy={phase === "loading"} />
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
          <p className="font-semibold">Preparing the mock workspace for {file?.name}…</p>
          <ul className="mt-3 space-y-2 text-sm text-[var(--color-ink-soft)]">
            {loadingSteps.map((step) => (
              <li key={step} className={doneSteps.includes(step) ? "" : "shimmer"} aria-label={doneSteps.includes(step) ? `${step} done` : step}>
                {doneSteps.includes(step) ? "Done — " : ""}{step}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm">This is a simulated wait for the design preview. No analysis is running.</p>
        </div>
      )}

      {phase === "done" && file && (
        <section aria-labelledby="workspace-heading" className="rise">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="workspace-heading" className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight sm:text-3xl">
                {file.isSample ? mockAnalysis.documentTitle : file.name}
              </h2>
              <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
                {file.isSample
                  ? "Sample document · mock analysis"
                  : `${formatBytes(file.size)} · previewed locally in your browser`}
              </p>
            </div>
            <button type="button" onClick={reset} className="press min-h-11 rounded-full border border-[var(--color-ink)] px-5 text-sm font-semibold">
              Start over with another file
            </button>
          </div>

          <p role="note" className="mb-6 rounded-xl border border-[var(--color-mock-line)] bg-[var(--color-mock-bg)] px-5 py-3 text-sm leading-relaxed">
            <strong>Mock data — not AI-generated.</strong> Everything in this workspace is sample content for the
            Milestone 1 design preview. No AI provider is connected, and your uploaded file was not sent anywhere or analysed.
          </p>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <div className="rise rise-1">
              <h3 className="mb-3 text-lg font-semibold">Document preview</h3>
              <DocumentPreview
                previewLines={mockAnalysis.previewLines}
                activeEvidence={activeEvidence}
                fileUrl={file.url}
                fileType={file.type}
                isSample={file.isSample}
              />
            </div>

            <div className="space-y-6">
              <section aria-labelledby="summary-heading" className="rise rise-1 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
                <h3 id="summary-heading" className="text-lg font-semibold">Summary in plain language</h3>
                <p className="mt-2 max-w-[65ch] leading-relaxed">{mockAnalysis.summary}</p>
                <p className="mt-3 text-xs text-[var(--color-ink-soft)]">Sample summary — written for this preview, not generated from your file.</p>
              </section>

              <div className="grid gap-6 sm:grid-cols-2">
                <section aria-labelledby="facts-heading" className="rise rise-2 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5">
                  <h3 id="facts-heading" className="text-lg font-semibold">Key facts</h3>
                  <dl className="mt-3 space-y-3">
                    {mockAnalysis.facts.map((f) => (
                      <div key={f.label}>
                        <dt className="text-sm text-[var(--color-ink-soft)]">{f.label}</dt>
                        <dd className="text-[15px] font-medium">
                          {f.value}{" "}
                          <button type="button" onClick={() => setActiveEvidence(f.evidenceId)} className="press rounded text-sm font-semibold text-[var(--color-accent)] underline underline-offset-4">
                            Evidence
                          </button>
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>

                <section aria-labelledby="deadlines-heading" className="rise rise-2 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5">
                  <h3 id="deadlines-heading" className="text-lg font-semibold">Key deadlines</h3>
                  <ul className="mt-3 space-y-3">
                    {mockAnalysis.deadlines.map((d) => (
                      <li key={d.label}>
                        <p className="text-[15px] font-medium">{d.label}</p>
                        <p className="text-sm text-[var(--color-ink-soft)]">
                          {d.date}{" "}
                          <button type="button" onClick={() => setActiveEvidence(d.evidenceId)} className="press rounded text-sm font-semibold text-[var(--color-accent)] underline underline-offset-4">
                            Evidence
                          </button>
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>

              <section aria-labelledby="evidence-heading" className="rise rise-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
                <h3 id="evidence-heading" className="text-lg font-semibold">Evidence references</h3>
                <p className="mt-1 text-sm text-[var(--color-ink-soft)]">Select a reference to highlight the matching line in the document.</p>
                <ul className="mt-4 space-y-2">
                  {mockAnalysis.evidence.map((e) => (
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
                          {e.label} <span className="font-normal text-[var(--color-ink-soft)]">· {e.location}</span>
                        </span>
                        <span className="mt-0.5 block font-[family-name:var(--font-doc)] text-sm italic leading-relaxed">{e.quote}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <NextSteps onSelectEvidence={setActiveEvidence} evidenceById={evidenceById} />
              <div className="rise rise-3">
                <ChatPanel evidence={mockAnalysis.evidence} onSelectEvidence={setActiveEvidence} />
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

function NextSteps({
  onSelectEvidence,
  evidenceById,
}: {
  onSelectEvidence: (id: string) => void;
  evidenceById: Map<string, { label: string }>;
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const doneCount = mockAnalysis.nextSteps.filter((s) => checked[s.id]).length;

  return (
    <section aria-labelledby="next-steps-heading" className="rise rise-3 rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
      <h3 id="next-steps-heading" className="text-lg font-semibold">Next steps</h3>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]" aria-live="polite">
        {doneCount} of {mockAnalysis.nextSteps.length} done. Ticking these only affects this preview.
      </p>
      <ul className="mt-4 space-y-3">
        {mockAnalysis.nextSteps.map((step) => (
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
            <button
              type="button"
              onClick={() => onSelectEvidence(step.evidenceId)}
              className="press shrink-0 rounded text-sm font-semibold text-[var(--color-accent)] underline underline-offset-4"
              aria-label={`Show evidence for: ${step.text}`}
            >
              {evidenceById.get(step.evidenceId)?.label ?? "Evidence"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
