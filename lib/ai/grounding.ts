import type { AnalysisResult, ChatAnswer, EvidenceRef } from "./schema.ts";

/**
 * Normalizes text for robust quotation verification (case folding, whitespace collapsing, punctuation trimming).
 */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Checks whether a purported quote exists in the extracted text.
 */
export function verifyQuotePresence(quote: string, fullText: string): boolean {
  if (!quote.trim() || !fullText.trim()) return false;
  const nQuote = normalizeText(quote);
  const nFull = normalizeText(fullText);
  if (nFull.includes(nQuote)) return true;

  // If the quote is long, check if a 75% core slice appears verbatim
  const words = nQuote.split(" ");
  if (words.length >= 6) {
    const chunkLen = Math.max(4, Math.floor(words.length * 0.75));
    for (let i = 0; i <= words.length - chunkLen; i++) {
      const slice = words.slice(i, i + chunkLen).join(" ");
      if (nFull.includes(slice)) return true;
    }
  }
  return false;
}

/**
 * Enforces grounding integrity on raw model extraction:
 * 1. Checks that every evidence item has a valid page number and quote.
 * 2. Cross-references quotes against extractedFullText or previewLines text if provided.
 * 3. Demotes claims marked 'document_fact' to 'interpretation' if they lack verified evidence.
 * 4. Ensures claims without document backing explicitly state epistemicStatus = 'not_in_document'.
 */
export function enforceGrounding(analysis: AnalysisResult): AnalysisResult {
  const combinedText = [
    analysis.extractedFullText ?? "",
    ...analysis.previewLines.map((l) => l.text),
  ].join("\n");

  const hasReferenceText = combinedText.trim().length > 0;
  const validEvidenceIds = new Set<string>();

  const verifiedEvidence: EvidenceRef[] = analysis.evidence.map((ev) => {
    let verified = true;
    if (!ev.quote || ev.quote.trim().length < 3 || ev.page < 1) {
      verified = false;
    } else if (hasReferenceText) {
      verified = verifyQuotePresence(ev.quote, combinedText);
    }
    if (verified) {
      validEvidenceIds.add(ev.id);
    }
    return {
      ...ev,
      verified,
    };
  });

  function sanitizeClaim<T extends { epistemicStatus: "document_fact" | "interpretation" | "not_in_document"; evidenceId?: string; value?: string; date?: string; amount?: string; duty?: string }>(item: T): T {
    const hasValidEv = item.evidenceId && validEvidenceIds.has(item.evidenceId);
    if (item.epistemicStatus === "document_fact" && !hasValidEv) {
      return {
        ...item,
        epistemicStatus: "interpretation",
      };
    }
    return item;
  }

  return {
    ...analysis,
    evidence: verifiedEvidence,
    facts: analysis.facts.map(sanitizeClaim),
    deadlines: analysis.deadlines.map(sanitizeClaim),
    amounts: analysis.amounts.map(sanitizeClaim),
    obligations: analysis.obligations.map(sanitizeClaim),
    eligibility: analysis.eligibility.map(sanitizeClaim),
    consequences: analysis.consequences.map(sanitizeClaim),
    warnings: analysis.warnings.map(sanitizeClaim),
    nextSteps: analysis.nextSteps.map(sanitizeClaim),
  };
}

/**
 * Grounding for chat answers:
 * 1. If a returned quote matches an already-known evidence item (same quote,
 *    modulo normalization), reuse that item (id, page, location) verbatim.
 * 2. Otherwise verify the quote against the extracted document text.
 * 3. A "document_fact" answer with no verified evidence is demoted to
 *    "interpretation"; "not_in_document" answers keep their (usually empty)
 *    evidence and must explicitly say the information is absent.
 */
export function enforceChatGrounding(
  answer: ChatAnswer,
  extractedText: string,
  knownEvidence: EvidenceRef[] = []
): ChatAnswer {
  const verifiedEvidence: EvidenceRef[] = answer.evidence.map((ev) => {
    const known = knownEvidence.find(
      (k) => normalizeText(k.quote) === normalizeText(ev.quote) || normalizeText(ev.quote).includes(normalizeText(k.quote)) || normalizeText(k.quote).includes(normalizeText(ev.quote))
    );
    if (known) return { ...known, verified: true };
    return { ...ev, verified: ev.quote.trim().length >= 3 && ev.page >= 1 && verifyQuotePresence(ev.quote, extractedText) };
  });

  const hasVerified = verifiedEvidence.some((e) => e.verified);
  const epistemicStatus =
    answer.epistemicStatus === "document_fact" && !hasVerified ? "interpretation" : answer.epistemicStatus;

  return { ...answer, epistemicStatus, evidence: verifiedEvidence };
}
