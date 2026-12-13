import { AnalysisResultSchema, ChatAnswerSchema, type AnalysisResult, type ChatAnswer } from "./schema.ts";
import { enforceGrounding, enforceChatGrounding } from "./grounding.ts";
import { AiAdapterError, type AiAdapter, type AnalysisOptions, type ChatOptions } from "./types.ts";

const CHAT_SYSTEM_INSTRUCTION = `
You are CLEARI's document-grounded chat assistant. Answer the user's question
EXCLUSIVELY from the extracted document text provided. Never use outside knowledge.

RULES:
1. If the document states the answer, set epistemicStatus="document_fact" and include
   supporting evidence items: verbatim quotes from the document text with exact
   1-based page numbers. Reuse evidence IDs from the known-evidence list when the
   quote matches one.
2. If the answer is a plain-language explanation synthesized from stated facts,
   use epistemicStatus="interpretation" (still cite the supporting quotes).
3. If the information is absent from the document, set
   epistemicStatus="not_in_document", return an empty evidence array, and state
   explicitly in the answer that the information is not stated in the document.
   NEVER invent dates, amounts, obligations, or quotations.
4. Answer in the requested language (en=English, hi=clear everyday Hindi),
   while keeping quotations verbatim in the document's original language.
Return pure, valid JSON matching the requested structure, no markdown fences.
`;

const SYSTEM_INSTRUCTION = `
You are CLEARI, an expert, objective document intelligence analyst.
Analyze the provided document (PDF or image) with rigorous grounding.

CORE TRUTHFULNESS & GROUNDING RULES:
1. Every factual statement, deadline, amount, or obligation must be grounded in the document.
2. For EVERY claim marked as "document_fact", you MUST supply an evidence item in the "evidence" array with:
   - "page": The exact 1-based page number where the text appears.
   - "quote": A verbatim quotation of the exact words from the document (3+ words).
   - "location": Descriptive location (e.g., "Page 1, Paragraph 2", "Header box").
3. NEVER fabricate citations, dates, amounts, penalties, or quotes.
4. If an important question, condition, or deadline is NOT present in the document, explicitly include it with epistemicStatus = "not_in_document" and value/date = "Not stated in the document".
5. Distinguish "document_fact" (directly stated), "interpretation" (logical synthesis of stated facts), and "not_in_document" (absent).
6. Provide "previewLines": extract the key 6-15 text lines/paragraphs from the document, preserving line content, assigning sequential IDs ("l1", "l2", etc.), page number, and linking corresponding evidenceId where applicable.
7. Also provide "extractedFullText": full text transcript of the document content to enable server-side quotation verification.

LANGUAGE REQUIREMENTS:
- If target language is "hi" (Hindi):
  Provide the summary, facts, explanations, warnings, and nextSteps in clear, accessible Hindustani (simple everyday Hindi). Keep numbers, dates, currency symbols, and formal party names recognizable. Verbatim quotes in the "evidence" array should match the document's original text.
- If target language is "en" (English):
  Use plain, clear English.

OUTPUT FORMAT:
Return pure, valid JSON matching the requested structure without markdown fences or extraneous text.
`;

/** Set once the API rejects `thinkingConfig`; later calls omit it entirely. */
let thinkingUnsupported = false;

function hasThinkingConfig(body: unknown): boolean {
  return !!(body as { generationConfig?: { thinkingConfig?: unknown } })?.generationConfig?.thinkingConfig;
}

function stripThinkingConfig(body: unknown): unknown {
  const clone = JSON.parse(JSON.stringify(body)) as { generationConfig?: Record<string, unknown> };
  if (clone?.generationConfig) delete clone.generationConfig.thinkingConfig;
  return clone;
}

export class GeminiAdapter implements AiAdapter {
  readonly providerName = "Google Gemini";
  readonly modelId: string;
  private readonly apiKey: string;

  constructor(modelId = "gemini-3.8-flash") {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new AiAdapterError("INVALID_KEY", "GEMINI_API_KEY is not configured", 500);
    }
    this.apiKey = key.trim();
    this.modelId = modelId;
  }

  async analyzeDocument(options: AnalysisOptions): Promise<AnalysisResult> {
    const { fileBuffer, mimeType, fileName, language = "en", signal } = options;
    const base64Data = fileBuffer.toString("base64");
    const langPrompt = language === "hi"
      ? "Target language: HINDI (हिन्दी). Provide plain-language summary, key facts, deadlines, warnings, and next steps in clear Hindi."
      : "Target language: ENGLISH. Provide plain-language summary, key facts, deadlines, warnings, and next steps in clear English.";

    const userPrompt = `
Analyze this document: "${fileName}" (${mimeType}).
${langPrompt}

Extract:
1. documentTitle: Clear, descriptive document title.
2. summary: 2-3 concise paragraphs in plain language.
3. facts: Key facts (parties, terms, reference numbers). Mark epistemicStatus ("document_fact" | "interpretation" | "not_in_document").
4. deadlines: All explicit dates/deadlines or "Not stated in the document".
5. amounts: All financial amounts, rents, fees, penalties, deposits, or "Not stated".
6. obligations: Duties for each party.
7. eligibility: Conditions or criteria required.
8. consequences: What happens if action is or is not taken.
9. warnings: Risks, hidden fees, notice periods, or urgent clauses.
10. evidence: Verbatim quotes with exact 1-based page numbers.
11. nextSteps: Actionable checklist for the reader.
12. previewLines: 6-15 representative lines with page numbers and evidenceId links.
13. extractedFullText: Transcript of all document text for quotation verification.
`;

    const requestBody = {
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: userPrompt,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        // Low thinking: extraction is schema-constrained, so long reasoning
        // chains only add latency. If the API ever rejects this setting,
        // callGeminiJson falls back once without it (see thinkingUnsupported).
        thinkingConfig: { thinkingLevel: "low" },
        // Enforce the exact reply shape at the API level; Zod re-validates the
        // parsed result server-side (schema-valid still != quote-verified).
        responseSchema: {
          type: "OBJECT",
          properties: {
            documentTitle: { type: "STRING" },
            summary: { type: "STRING" },
            facts: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  value: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["label", "value", "epistemicStatus"],
              },
            },
            deadlines: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  date: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["label", "date", "epistemicStatus"],
              },
            },
            amounts: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  amount: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["label", "amount", "epistemicStatus"],
              },
            },
            obligations: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  party: { type: "STRING" },
                  duty: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["party", "duty", "epistemicStatus"],
              },
            },
            eligibility: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  value: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["label", "value", "epistemicStatus"],
              },
            },
            consequences: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  value: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["label", "value", "epistemicStatus"],
              },
            },
            warnings: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  label: { type: "STRING" },
                  value: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["label", "value", "epistemicStatus"],
              },
            },
            evidence: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  label: { type: "STRING" },
                  quote: { type: "STRING" },
                  page: { type: "INTEGER" },
                  location: { type: "STRING" },
                },
                required: ["id", "label", "quote", "page", "location"],
              },
            },
            nextSteps: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  text: { type: "STRING" },
                  epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
                  evidenceId: { type: "STRING" },
                },
                required: ["id", "text", "epistemicStatus"],
              },
            },
            previewLines: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  text: { type: "STRING" },
                  page: { type: "INTEGER" },
                  evidenceId: { type: "STRING" },
                },
                required: ["id", "text", "page"],
              },
            },
            extractedFullText: { type: "STRING" },
          },
          required: [
            "documentTitle",
            "summary",
            "facts",
            "deadlines",
            "amounts",
            "obligations",
            "eligibility",
            "consequences",
            "warnings",
            "evidence",
            "nextSteps",
            "previewLines",
            "extractedFullText",
          ],
        },
      },
    };

    const parsedJson = await this.callGeminiJson(requestBody, signal);

    const zodResult = AnalysisResultSchema.safeParse(parsedJson);
    if (!zodResult.success) {
      throw new AiAdapterError(
        "SCHEMA_MISMATCH",
        `AI output validation failed (${zodResult.error.issues.length} issues): ${zodResult.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`,
        502
      );
    }

    // Apply strict server-side grounding verification
    const groundedResult = enforceGrounding(zodResult.data);
    return {
      ...groundedResult,
      language,
      isRealAi: true,
    };
  }

  async answerQuestion(options: ChatOptions): Promise<ChatAnswer> {
    const { question, extractedText, evidence = [], language = "en", signal } = options;
    const langPrompt = language === "hi"
      ? "Answer language: HINDI (हिन्दी), clear everyday Hindi. Keep quotes verbatim in the document's original language."
      : "Answer language: ENGLISH. Keep quotes verbatim in the document's original language.";
    const knownEvidence = evidence
      .map((e) => `- id=${e.id} page=${e.page} quote=${JSON.stringify(e.quote)}`)
      .join("\n");

    const requestBody = {
      systemInstruction: { parts: [{ text: CHAT_SYSTEM_INSTRUCTION }] },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `${langPrompt}\n\nDOCUMENT TEXT:\n${extractedText}\n\nKNOWN EVIDENCE (reuse these IDs when quoting):\n${knownEvidence || "(none)"}\n\nQUESTION:\n${question}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
        thinkingConfig: { thinkingLevel: "low" },
        responseSchema: {
          type: "OBJECT",
          properties: {
            answer: { type: "STRING" },
            epistemicStatus: { type: "STRING", enum: ["document_fact", "interpretation", "not_in_document"] },
            evidence: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING" },
                  label: { type: "STRING" },
                  quote: { type: "STRING" },
                  page: { type: "INTEGER" },
                  location: { type: "STRING" },
                },
                required: ["id", "label", "quote", "page", "location"],
              },
            },
          },
          required: ["answer", "epistemicStatus", "evidence"],
        },
      },
    };

    const parsedJson = await this.callGeminiJson(requestBody, signal);
    const zodResult = ChatAnswerSchema.safeParse(parsedJson);
    if (!zodResult.success) {
      throw new AiAdapterError(
        "SCHEMA_MISMATCH",
        `AI output validation failed (${zodResult.error.issues.length} issues): ${zodResult.error.issues
          .slice(0, 3)
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ")}`,
        502
      );
    }
    return enforceChatGrounding(zodResult.data, extractedText, evidence);
  }

  /** One provider call with a single retry on transient failures; returns parsed JSON. */
  private async callGeminiJson(requestBody: unknown, signal?: AbortSignal): Promise<unknown> {
    const runCall = async (body: unknown) => {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelId}:generateContent?key=${this.apiKey}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        const message = errorJson.error?.message || `Gemini API returned HTTP ${res.status}`;
        if (res.status === 429) {
          throw new AiAdapterError("RATE_LIMIT", "Gemini API rate limit reached. Please wait a moment.", 429, true);
        }
        if (res.status === 400) {
          throw new AiAdapterError("UNSUPPORTED_MEDIA", `Document cannot be processed: ${message}`, 400);
        }
        if (res.status === 401 || res.status === 403) {
          throw new AiAdapterError("INVALID_KEY", "Gemini authentication failed", 500);
        }
        throw new AiAdapterError("MODEL_UNAVAILABLE", message, res.status, res.status >= 500);
      }

      return res.json();
    };

    // If the API rejects thinkingConfig (400 mentioning thinking), drop it for
    // this and all later calls in this process — one wasted call at most, never
    // a hard failure. Unrelated 400s (bad media etc.) propagate normally.
    let activeBody = thinkingUnsupported ? stripThinkingConfig(requestBody) : requestBody;
    let data;
    try {
      data = await runCall(activeBody);
    } catch (err: unknown) {
      if (
        err instanceof AiAdapterError &&
        err.type === "UNSUPPORTED_MEDIA" &&
        hasThinkingConfig(activeBody) &&
        /thinking/i.test(err.message)
      ) {
        thinkingUnsupported = true;
        activeBody = stripThinkingConfig(activeBody);
        data = await runCall(activeBody);
      } else if (err instanceof AiAdapterError && err.retryable && err.type !== "RATE_LIMIT") {
        // Never retry 429: quota exhaustion (daily free-tier limit) does not
        // clear in 1.5s, so a retry only wastes a second provider call.
        // Retryable 5xx retains the single retry.
        await new Promise((r) => setTimeout(r, 1500));
        data = await runCall(activeBody);
      } else {
        throw err;
      }
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new AiAdapterError("MODEL_UNAVAILABLE", "Model returned an empty response", 502);
    }

    try {
      return JSON.parse(rawText);
    } catch {
      try {
        return JSON.parse(rawText.replace(/^```json\s*|```\s*$/g, "").trim());
      } catch {
        throw new AiAdapterError("SCHEMA_MISMATCH", "Model returned non-JSON output", 502);
      }
    }
  }
}
