import assert from "node:assert/strict";
import test from "node:test";
import { analysisCacheKey, chatCacheKey, fallbackFingerprint, fileFingerprint, mergeEvidenceById } from "../lib/file-cache.ts";

test("fingerprint: identical content fingerprints identically regardless of name", async () => {
  const a = new File(["%PDF same bytes"], "first.pdf", { type: "application/pdf" });
  const b = new File(["%PDF same bytes"], "renamed-copy.pdf", { type: "application/pdf" });
  assert.equal(await fileFingerprint(a), await fileFingerprint(b));
  assert.match(await fileFingerprint(a), /^[0-9a-f]{64}$/);
});

test("fingerprint: different content fingerprints differently", async () => {
  const a = new File(["%PDF version one"], "doc.pdf", { type: "application/pdf" });
  const b = new File(["%PDF version two"], "doc.pdf", { type: "application/pdf" });
  assert.notEqual(await fileFingerprint(a), await fileFingerprint(b));
});

test("analysis cache key: same doc+language hits; different language misses", () => {
  assert.equal(analysisCacheKey("docA", "en"), analysisCacheKey("docA", "en"));
  assert.notEqual(analysisCacheKey("docA", "hi"), analysisCacheKey("docA", "en"));
  assert.notEqual(analysisCacheKey("docB", "en"), analysisCacheKey("docA", "en"));
});

test("fallback fingerprint: content-based (same bytes same key, different bytes differ)", () => {
  const a = new TextEncoder().encode("%PDF same bytes").buffer;
  const b = new TextEncoder().encode("%PDF same bytes").buffer;
  const c = new TextEncoder().encode("%PDF different bytes").buffer;
  assert.equal(fallbackFingerprint(a), fallbackFingerprint(b));
  assert.notEqual(fallbackFingerprint(a), fallbackFingerprint(c));
  assert.match(fallbackFingerprint(a), /^fb-\d+-[0-9a-f]+$/);
});

test("mergeEvidenceById: returned replaces same-id, appends new, keeps order", () => {
  const existing = [{ id: "ev-1", v: 1 }, { id: "ev-2", v: 2 }];
  const merged = mergeEvidenceById(existing, [{ id: "ev-2", v: 22 }, { id: "ev-3", v: 3 }]);
  assert.deepEqual(merged, [{ id: "ev-1", v: 1 }, { id: "ev-2", v: 22 }, { id: "ev-3", v: 3 }]);
});

test("chat cache key: normalized question hits; language/document changes miss", () => {
  const k1 = chatCacheKey("docA", "  What is   the RENT? ", "en");
  const k2 = chatCacheKey("docA", "what is the rent?", "en");
  assert.equal(k1, k2);
  assert.notEqual(chatCacheKey("docA", "what is the rent?", "hi"), k1);
  assert.notEqual(chatCacheKey("docB", "what is the rent?", "en"), k1);
  assert.notEqual(chatCacheKey("docA", "what is the deposit?", "en"), k1);
});
