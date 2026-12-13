/**
 * Session-only reuse helpers. Identical work within one page session
 * (same file content, same chat question) reuses the earlier result instead
 * of spending another Gemini call. Nothing is persisted beyond the
 * component lifetime, and caches are dropped whenever the document changes.
 */

/** Content fingerprint (SHA-256 hex) — identical files fingerprint identically regardless of name. */
export async function fileFingerprint(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Normalized chat cache key: same doc + language + question (case/whitespace-insensitive) hits. */
export function chatCacheKey(docKey: string, question: string, language: string): string {
  return `${docKey}|${language}|${question.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

/** Analysis cache key: same content only reuses within the same language. */
export function analysisCacheKey(docKey: string, language: string): string {
  return `${docKey}:${language}`;
}

/**
 * Fallback fingerprint when crypto.subtle is unavailable (non-secure context):
 * djb2 over length + sampled head/middle/tail bytes. Weaker than SHA-256 but
 * content-based, unlike name/size/mtime.
 */
export function fallbackFingerprint(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  const sample: number[] = [];
  const take = (from: number, n: number) => { for (let i = from; i < Math.min(from + n, bytes.length); i++) sample.push(bytes[i]); };
  take(0, 4096);
  if (bytes.length > 8192) take(Math.floor(bytes.length / 2) - 2048, 4096);
  take(Math.max(0, bytes.length - 4096), 4096);
  let hash = 5381 + bytes.length;
  for (const b of sample) hash = ((hash << 5) + hash + b) >>> 0;
  return `fb-${bytes.length}-${hash.toString(16)}`;
}

/** Merge returned evidence into an existing list by id (returned wins), preserving order. */
export function mergeEvidenceById<T extends { id: string }>(existing: T[], returned: T[]): T[] {
  return [...existing.filter((e) => !returned.some((r) => r.id === e.id)), ...returned];
}
