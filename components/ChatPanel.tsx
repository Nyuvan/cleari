"use client";

import { useState } from "react";
import { mockChatReply, type EvidenceRef } from "@/lib/mock-analysis";

type Message = { role: "user" | "assistant"; text: string; evidenceId?: string };
type Props = {
  evidence: EvidenceRef[];
  onSelectEvidence: (id: string) => void;
};

const suggestions = ["When do I need to reply?", "What will the rent be?", "What happens to my deposit?"];

export default function ChatPanel({ evidence, onSelectEvidence }: Props) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: "Ask me about this sample letter — for example, the rent or the reply deadline. I am a mock in Milestone 1: canned answers only, no AI, and I cannot see your uploaded file.",
    },
  ]);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);

  function ask(raw: string) {
    const question = raw.trim();
    if (!question || thinking) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setDraft("");
    setThinking(true);
    window.setTimeout(() => {
      const reply = mockChatReply(question);
      setMessages((m) => [...m, { role: "assistant", text: reply.answer, evidenceId: reply.evidenceId }]);
      setThinking(false);
    }, 650);
  }

  return (
    <section aria-labelledby="chat-heading" className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-sheet)] p-5 sm:p-6">
      <h3 id="chat-heading" className="text-lg font-semibold">Ask about this document</h3>
      <p className="mt-1 text-sm text-[var(--color-ink-soft)]">
        Mock chat with canned answers about the sample letter. Not AI-generated, and not grounded in your file yet.
      </p>

      <div aria-live="polite" aria-label="Chat transcript" className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
        {messages.map((m, i) => (
          <div key={i} className={m.role === "user" ? "text-right" : ""}>
            <p className={`inline-block max-w-[92%] rounded-2xl px-4 py-2.5 text-left text-sm leading-relaxed ${
              m.role === "user" ? "bg-[var(--color-accent)] text-white" : "bg-[var(--color-paper)]"
            }`}>
              {m.text}
            </p>
            {m.evidenceId && (
              <div className="mt-1">
                <button
                  type="button"
                  onClick={() => onSelectEvidence(m.evidenceId!)}
                  className="press rounded-full border border-[var(--color-mock-line)] bg-[var(--color-mock-bg)] px-3 py-1 text-xs font-medium"
                >
                  Evidence: {evidence.find((e) => e.id === m.evidenceId)?.label ?? m.evidenceId} — show in document
                </button>
              </div>
            )}
          </div>
        ))}
        {thinking && <p className="shimmer text-sm text-[var(--color-ink-soft)]">Mock reply is being prepared…</p>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => ask(s)}
            className="press min-h-9 rounded-full border border-[var(--color-line)] px-3 text-sm hover:border-[var(--color-accent)]"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => { e.preventDefault(); ask(draft); }}
      >
        <label htmlFor="chat-input" className="sr-only">Ask a question about the document</label>
        <input
          id="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ask about rent, deadlines, deposit…"
          className="min-h-11 min-w-0 flex-1 rounded-full border border-[var(--color-line)] bg-white px-4 text-sm placeholder:text-[var(--color-ink-soft)]"
        />
        <button type="submit" disabled={thinking || !draft.trim()} className="press min-h-11 rounded-full bg-[var(--color-ink)] px-5 text-sm font-semibold text-white disabled:opacity-40">
          Ask
        </button>
      </form>
    </section>
  );
}
