import type { AnalysisResult, ChatAnswer, EvidenceRef } from "./schema.ts";

export type AnalysisOptions = {
  fileBuffer: Buffer;
  mimeType: string;
  fileName: string;
  language?: "en" | "hi";
  signal?: AbortSignal;
};

export type ChatOptions = {
  question: string;
  /** Full extracted document text — the only source the answer may use. */
  extractedText: string;
  /** Evidence already shown to the user; answers should reuse these IDs/quotes. */
  evidence?: EvidenceRef[];
  language?: "en" | "hi";
  signal?: AbortSignal;
};

export interface AiAdapter {
  readonly providerName: string;
  readonly modelId: string;
  analyzeDocument(options: AnalysisOptions): Promise<AnalysisResult>;
  answerQuestion(options: ChatOptions): Promise<ChatAnswer>;
}

export type ProviderErrorType =
  | "INVALID_KEY"
  | "RATE_LIMIT"
  | "MODEL_UNAVAILABLE"
  | "TIMEOUT"
  | "SCHEMA_MISMATCH"
  | "UNSUPPORTED_MEDIA"
  | "UNKNOWN";

export class AiAdapterError extends Error {
  readonly type: ProviderErrorType;
  readonly statusCode: number;
  readonly retryable: boolean;

  constructor(type: ProviderErrorType, message: string, statusCode: number = 500, retryable: boolean = false) {
    super(message);
    this.name = "AiAdapterError";
    this.type = type;
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}
