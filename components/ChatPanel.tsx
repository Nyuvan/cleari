"use client";

import { useState, type CSSProperties } from "react";
import { mockChatReply, type EvidenceRef } from "@/lib/mock-analysis";

export type GroundedReply = {
  answer: string;
  epistemicStatus: string;
  evidence: { id: string; label: string }[];
};

type Message = { role: "user" | "assistant"; text: string; epistemicStatus?: string; evidenceIds?: string[] };
type Props = {
  evidence: EvidenceRef[];
  onSelectEvidence: (id: string) => void;
  /** When provided, answers come from the real grounded chat API; otherwise the M1 sample mock runs. */
  grounded?: (question: string) => Promise<GroundedReply>;
};

const STATUS_LABEL: Record<string, string> = {
  document_fact: "Stated in the document",
  interpretation: "Interpretation",
  not_in_document: "Not stated in the document",
};

const statusChip: Record<string, string> = {
  document_fact: "chip-fact",
  interpretation: "chip-interpretation",
  not_in_document: "chip-not",
};

const mockSuggestions = ["When do I need to reply?", "What will the rent be?", "What happens to my deposit?"];
const groundedSuggestions = ["Summarize the key deadlines", "What amounts are mentioned?", "What must I do, and by when?", "What is not stated in this document?"];

export default function ChatPanel({ evidence, onSelectEvidence, grounded }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    grounded
      ? {
          role: "assistant",
          text: "Ask a question about your document. Answers come only from your document, with quoted evidence by page — and if something is not stated, I will say so.",
          epistemicStatus: "interpretation",
        }
      : {
          role: "assistant",
          text: "Ask me about this sample letter — for example, the rent or the reply deadline. This sample chat uses canned answers only (no AI) and cannot see your uploaded file.",
        },
  ]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const suggestions = grounded ? groundedSuggestions : mockSuggestions;

  async function ask(raw: string) {
    const question = raw.trim();
    if (!question || thinking) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setDraft("");
    setThinking(true);
    try {
      if (grounded) {
        const reply = await grounded(question);
        setMessages((m) => [
          ...m,
          { role: "assistant", text: reply.answer, epistemicStatus: reply.epistemicStatus, evidenceIds: reply.evidence.map((e) => e.id) },
        ]);
      } else {
        const reply = await new Promise<ReturnType<typeof mockChatReply>>((resolve) =>
          window.setTimeout(() => resolve(mockChatReply(question)), 650)
        );
        setMessages((m) => [
          ...m,
          { role: "assistant", text: reply.answer, evidenceIds: reply.evidenceId ? [reply.evidenceId] : undefined },
        ]);
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: `I couldn't answer that${err instanceof Error ? `: ${err.message}` : ""}. Please try again.`,
        },
      ]);
    } finally {
      setThinking(false);
    }
  }

  return (
    <section aria-labelledby="chat-heading" className="chat-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="panel-kicker">Grounded chat</p>
        <span className="chip chip-neutral">{grounded ? "Answers from this document" : "Canned sample"}</span>
      </div>
      <h3 id="chat-heading" className="panel-title mt-2">
        <span className="mark" style={{ "--mark": "var(--sky)" } as CSSProperties} />
        Ask about this document
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-soft)]">
        {grounded
          ? "Answers use only your document and cite quoted evidence with page numbers. Unsupported information is reported as not stated in the document."
          : "Mock chat with canned answers about the sample letter. Not AI-generated, and not grounded in your file yet."}
      </p>

      <div aria-live="polite" aria-label="Chat transcript" className="chat-log">
        {messages.map((m, i) => (
          <div key={i} className={`chat-msg ${m.role === "user" ? "user" : "assistant"}`}>
            <p className="chat-bubble">{m.text}</p>
            {m.epistemicStatus && STATUS_LABEL[m.epistemicStatus] && (
              <p className="chat-meta">
                <span className={`chip ${statusChip[m.epistemicStatus] ?? "chip-neutral"}`}>
                  {STATUS_LABEL[m.epistemicStatus]}
                </span>
              </p>
            )}
            {m.evidenceIds && m.evidenceIds.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {m.evidenceIds.map((id) => (
                  <button key={id} type="button" onClick={() => onSelectEvidence(id)} className="chat-evidence">
                    {evidence.find((e) => e.id === id)?.label ?? id} — show in document
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {thinking && <p className="shimmer chat-meta">{grounded ? "Checking your document…" : "Mock reply is being prepared…"}</p>}
      </div>

      <div className="suggestions">
        {suggestions.map((s) => (
          <button key={s} type="button" onClick={() => ask(s)} className="suggestion">
            {s}
          </button>
        ))}
      </div>

      <form
        className="chat-form"
        onSubmit={(e) => { e.preventDefault(); ask(draft); }}
      >
        <label htmlFor="chat-input" className="sr-only">Ask a question about the document</label>
        <input
          id="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about rent, deadlines, deposit…"
          className="chat-input"
        />
        <button type="submit" disabled={thinking || !draft.trim()} className="btn btn-primary btn-mini">
          Ask
        </button>
      </form>
    </section>
  );
}
