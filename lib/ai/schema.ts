import { z } from "zod";

export const EpistemicStatusSchema = z.enum([
  "document_fact",
  "interpretation",
  "not_in_document",
]);
export type EpistemicStatus = z.infer<typeof EpistemicStatusSchema>;

export const EvidenceRefSchema = z.object({
  id: z.string().min(1, "Evidence ID is required"),
  label: z.string().min(1, "Label is required"),
  quote: z.string().min(1, "Verbatim quote is required"),
  page: z.number().int().min(1, "Page number must be at least 1"),
  location: z.string().min(1, "Location description is required"),
  verified: z.boolean().default(true),
});
export type EvidenceRef = z.infer<typeof EvidenceRefSchema>;

export const ClaimItemSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
  epistemicStatus: EpistemicStatusSchema,
  evidenceId: z.string().optional(),
  explanation: z.string().optional(),
});
export type ClaimItem = z.infer<typeof ClaimItemSchema>;

export const DeadlineItemSchema = z.object({
  label: z.string().min(1),
  date: z.string().min(1),
  epistemicStatus: EpistemicStatusSchema,
  evidenceId: z.string().optional(),
});
export type DeadlineItem = z.infer<typeof DeadlineItemSchema>;

export const AmountItemSchema = z.object({
  label: z.string().min(1),
  amount: z.string().min(1),
  epistemicStatus: EpistemicStatusSchema,
  evidenceId: z.string().optional(),
});
export type AmountItem = z.infer<typeof AmountItemSchema>;

export const ObligationItemSchema = z.object({
  party: z.string().min(1),
  duty: z.string().min(1),
  epistemicStatus: EpistemicStatusSchema,
  evidenceId: z.string().optional(),
});
export type ObligationItem = z.infer<typeof ObligationItemSchema>;

export const NextStepItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  epistemicStatus: EpistemicStatusSchema,
  evidenceId: z.string().optional(),
});
export type NextStepItem = z.infer<typeof NextStepItemSchema>;

export const PreviewLineSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1),
  page: z.number().int().min(1).default(1),
  evidenceId: z.string().optional(),
});
export type PreviewLine = z.infer<typeof PreviewLineSchema>;

export const AnalysisResultSchema = z.object({
  documentTitle: z.string().min(1),
  summary: z.string().min(1),
  language: z.enum(["en", "hi"]).default("en"),
  isRealAi: z.literal(true).default(true),
  facts: z.array(ClaimItemSchema).default([]),
  deadlines: z.array(DeadlineItemSchema).default([]),
  amounts: z.array(AmountItemSchema).default([]),
  obligations: z.array(ObligationItemSchema).default([]),
  eligibility: z.array(ClaimItemSchema).default([]),
  consequences: z.array(ClaimItemSchema).default([]),
  warnings: z.array(ClaimItemSchema).default([]),
  evidence: z.array(EvidenceRefSchema).default([]),
  nextSteps: z.array(NextStepItemSchema).default([]),
  previewLines: z.array(PreviewLineSchema).default([]),
  extractedFullText: z.string().optional(),
});
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;

/**
 * Grounded chat answer. `evidence` carries the supporting quotations with
 * 1-based page numbers; server-side grounding re-verifies each quote against
 * the document text before this reaches the client.
 */
export const ChatAnswerSchema = z.object({
  answer: z.string().min(1),
  epistemicStatus: EpistemicStatusSchema,
  evidence: z.array(EvidenceRefSchema).default([]),
});
export type ChatAnswer = z.infer<typeof ChatAnswerSchema>;
