import { GeminiAdapter } from "./gemini.ts";
import type { AiAdapter } from "./types.ts";

export * from "./types.ts";
export * from "./schema.ts";
export { enforceGrounding, enforceChatGrounding, verifyQuotePresence } from "./grounding.ts";

/** Server-only. The API key is read inside GeminiAdapter from process.env. */
export function getAiAdapter(): AiAdapter {
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash";
  return new GeminiAdapter(model);
}
