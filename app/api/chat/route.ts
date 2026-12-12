import { NextResponse } from "next/server";
import { getAiAdapter } from "@/lib/ai/index";
import { AiAdapterError } from "@/lib/ai/types";
import { EvidenceRefSchema } from "@/lib/ai/schema";

export const runtime = "nodejs";

const TIMEOUT_MS = 60_000;
const MAX_QUESTION_CHARS = 1_000;
const MAX_DOCUMENT_CHARS = 100_000;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const { question, extractedText, evidence, language } = (body ?? {}) as Record<string, unknown>;

  if (typeof question !== "string" || !question.trim() || question.length > MAX_QUESTION_CHARS) {
    return NextResponse.json({ error: "Ask a short question about the document." }, { status: 400 });
  }
  if (typeof extractedText !== "string" || !extractedText.trim() || extractedText.length > MAX_DOCUMENT_CHARS) {
    return NextResponse.json(
      { error: "No document text is available to answer from. Re-upload the document first." },
      { status: 400 }
    );
  }

  // Keep only well-formed known-evidence items; the adapter reuses their IDs.
  const knownEvidence = Array.isArray(evidence)
    ? evidence.flatMap((e) => {
        const parsed = EvidenceRefSchema.safeParse(e);
        return parsed.success ? [parsed.data] : [];
      })
    : [];

  try {
    const adapter = getAiAdapter();
    const result = await adapter.answerQuestion({
      question: question.trim(),
      extractedText,
      evidence: knownEvidence,
      language: language === "hi" ? "hi" : "en",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
      return NextResponse.json(
        { error: "Chat timed out. Please try again.", type: "TIMEOUT" },
        { status: 504 }
      );
    }
    if (err instanceof AiAdapterError) {
      return NextResponse.json({ error: err.message, type: err.type }, { status: err.statusCode });
    }
    return NextResponse.json({ error: "Chat failed unexpectedly. Please try again." }, { status: 500 });
  }
}
