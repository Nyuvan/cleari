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
      className={`upload-zone ${dragging ? "dragging" : ""}`}
    >
      <span className="upload-icon">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4m0 0 4 4m-4-4L8 8" />
          <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
        </svg>
      </span>
      <p className="upload-title">Drop a document onto the desk</p>
      <p id="upload-rules" className="upload-note">
        PDF or image (PNG, JPG, WebP, GIF), up to {MAX_FILE_BYTES / 1024 / 1024} MB. Your file is sent to the
        CLEARI server for AI analysis and is not stored. The sample workspace stays entirely in your browser.
      </p>
      <div className="upload-actions">
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="btn btn-primary"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 16V4m0 0 4 4m-4-4L8 8" />
            <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
          </svg>
          Choose a file
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onSample}
          className="btn btn-outline"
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
