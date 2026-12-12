"use client";

import { useRef, useState } from "react";
import { MAX_FILE_BYTES } from "@/lib/validate";

type Props = {
  onFile: (file: File) => void;
  onSample: () => void;
  busy: boolean;
};

export default function UploadZone({ onFile, onSample, busy }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) onFile(file);
      }}
      className={`rounded-2xl border-2 border-dashed bg-[var(--color-sheet)] px-6 py-10 text-center transition-colors duration-200 sm:px-10 ${
        dragging ? "border-[var(--color-accent)]" : "border-[var(--color-line)]"
      }`}
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="mx-auto h-10 w-10 text-[var(--color-accent)]">
        <path d="M12 16V4m0 0 4 4m-4-4L8 8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" strokeLinecap="round" />
      </svg>
      <p className="mt-4 text-lg font-semibold">Drag a document here, or choose a file</p>
      <p id="upload-rules" className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--color-ink-soft)]">
        PDF or image (PNG, JPG, WebP, GIF), up to {MAX_FILE_BYTES / 1024 / 1024} MB.
        Your file is sent to the CLEARI server for AI analysis and is not stored. The sample workspace stays entirely in your browser.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="press min-h-11 rounded-full bg-[var(--color-accent)] px-6 text-sm font-semibold text-[var(--color-accent-ink)] disabled:opacity-50"
        >
          Choose a file
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onSample}
          className="press min-h-11 rounded-full border border-[var(--color-ink)] bg-transparent px-6 text-sm font-semibold disabled:opacity-50"
        >
          Or view the sample workspace
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,application/pdf,image/png,image/jpeg,image/webp,image/gif"
        aria-describedby="upload-rules"
        aria-label="Upload a PDF or image document"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}
