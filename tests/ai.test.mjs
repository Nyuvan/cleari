import assert from "node:assert/strict";
import test from "node:test";
import { AnalysisResultSchema } from "../lib/ai/schema.ts";
import { enforceGrounding, verifyQuotePresence } from "../lib/ai/grounding.ts";

process.env.GEMINI_API_KEY = "test-key-for-unit-tests";
const { GeminiAdapter } = await import("../lib/ai/gemini.ts");
const { AiAdapterError } = await import("../lib/ai/types.ts");

const validAnalysis = {
  documentTitle: "Test letter",
  summary: "A short summary.",
  language: "en",
  isRealAi: true,
  facts: [{ label: "Rent", value: "£100", epistemicStatus: "document_fact", evidenceId: "ev-1" }],
  deadlines: [{ label: "Pay by", date: "1 Jan 2027", epistemicStatus: "document_fact", evidenceId: "ev-1" }],
  amounts: [], obligations: [], eligibility: [], consequences: [], warnings: [],
  evidence: [{ id: "ev-1", label: "Rent", quote: "the rent is £100 per month", page: 1, location: "Page 1", verified: true }],
  nextSteps: [{ id: "s1", text: "Pay £100", epistemicStatus: "document_fact", evidenceId: "ev-1" }],
  previewLines: [{ id: "l1", text: "The rent is £100 per month", page: 1, evidenceId: "ev-1" }],
  extractedFullText: "The rent is £100 per month, payable on the first.",
};

test("schema accepts a valid grounded analysis", () => {
  const r = AnalysisResultSchema.safeParse(validAnalysis);
  assert.equal(r.success, true);
});

test("schema rejects malformed output (page 0, bad status, missing title)", () => {
  const badPage = structuredClone(validAnalysis);
  badPage.evidence[0].page = 0;
  assert.equal(AnalysisResultSchema.safeParse(badPage).success, false);

  const badStatus = structuredClone(validAnalysis);
  badStatus.facts[0].epistemicStatus = "guessed";
  assert.equal(AnalysisResultSchema.safeParse(badStatus).success, false);

  const noTitle = structuredClone(validAnalysis);
  delete noTitle.documentTitle;
  assert.equal(AnalysisResultSchema.safeParse(noTitle).success, false);
});

test("quote verification: verbatim (case-insensitive) true, fabricated false", () => {
  assert.equal(verifyQuotePresence("the rent is £100 per month", validAnalysis.extractedFullText), true);
  assert.equal(verifyQuotePresence("THE RENT IS £100 PER MONTH", validAnalysis.extractedFullText), true);
  assert.equal(verifyQuotePresence("the rent is £999 per month", validAnalysis.extractedFullText), false);
  assert.equal(verifyQuotePresence("an invented penalty clause applies weekly", validAnalysis.extractedFullText), false);
});

test("grounding: verified fact stays document_fact; unverified quote demotes to interpretation", () => {
  const out = enforceGrounding(structuredClone(validAnalysis));
  assert.equal(out.facts[0].epistemicStatus, "document_fact");
  assert.equal(out.evidence[0].verified, true);

  const fabricated = structuredClone(validAnalysis);
  fabricated.evidence[0].quote = "the rent is £999 and a weekly penalty applies";
  const out2 = enforceGrounding(fabricated);
  assert.equal(out2.evidence[0].verified, false);
  assert.equal(out2.facts[0].epistemicStatus, "interpretation");
  assert.equal(out2.deadlines[0].epistemicStatus, "interpretation");
});

test("grounding: document_fact without evidenceId demotes; not_in_document preserved", () => {
  const a = structuredClone(validAnalysis);
  a.facts = [
    { label: "Mystery fee", value: "£50", epistemicStatus: "document_fact" },
    { label: "Late fee", value: "Not stated in the document", epistemicStatus: "not_in_document" },
  ];
  const out = enforceGrounding(a);
  assert.equal(out.facts[0].epistemicStatus, "interpretation");
  assert.equal(out.facts[1].epistemicStatus, "not_in_document");
});

function stubFetch(handler) {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async (...args) => { calls++; return handler(calls, ...args); };
  return { restore: () => { globalThis.fetch = original; }, calls: () => calls };
}
const geminiJson = (payload) => ({
  ok: true, status: 200,
  json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }),
});
const opts = { fileBuffer: Buffer.from("x"), mimeType: "application/pdf", fileName: "t.pdf", language: "en" };

test("adapter: valid provider JSON returns grounded real analysis", async () => {
  const s = stubFetch(async () => geminiJson(validAnalysis));
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    const out = await adapter.analyzeDocument(opts);
    assert.equal(out.isRealAi, true);
    assert.equal(out.facts[0].epistemicStatus, "document_fact");
    assert.equal(s.calls(), 1);
  } finally { s.restore(); }
});

test("adapter: malformed (non-JSON) provider output -> SCHEMA_MISMATCH, no retry", async () => {
  const s = stubFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: "not json at all" }] } }] }),
  }));
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    await assert.rejects(adapter.analyzeDocument(opts), (e) => e instanceof AiAdapterError && e.type === "SCHEMA_MISMATCH");
    assert.equal(s.calls(), 1);
  } finally { s.restore(); }
});

test("adapter: schema-invalid provider JSON -> SCHEMA_MISMATCH", async () => {
  const s = stubFetch(async () => geminiJson({ hello: "world" }));
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    await assert.rejects(adapter.analyzeDocument(opts), (e) => e instanceof AiAdapterError && e.type === "SCHEMA_MISMATCH");
  } finally { s.restore(); }
});

test("adapter: 429 -> RATE_LIMIT with exactly one provider request (no retry)", async () => {
  const s = stubFetch(async () => ({
    ok: false, status: 429,
    json: async () => ({ error: { message: "quota" } }),
  }));
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    await assert.rejects(adapter.analyzeDocument(opts), (e) => e instanceof AiAdapterError && e.type === "RATE_LIMIT");
    assert.equal(s.calls(), 1);
  } finally { s.restore(); }
});

test("adapter: retryable 5xx -> exactly two provider requests (one retry)", async () => {
  const s = stubFetch(async () => ({
    ok: false, status: 503,
    json: async () => ({ error: { message: "unavailable" } }),
  }));
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    await assert.rejects(adapter.analyzeDocument(opts), (e) => e instanceof AiAdapterError && e.type === "MODEL_UNAVAILABLE");
    assert.equal(s.calls(), 2);
  } finally { s.restore(); }
});

// Must run before the thinking-fallback test below: the fallback flag is
// process-wide, and this proves an unrelated 400 neither falls back nor sets it.
test("adapter: unrelated 400 (no thinking mention) -> 1 request, no fallback, thinking stays enabled", async () => {
  const bodies = [];
  const s = stubFetch(async (_n, _url, init) => {
    bodies.push(JSON.parse(init.body));
    return { ok: false, status: 400, json: async () => ({ error: { message: "bad media type: unsupported mime" } }) };
  });
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    await assert.rejects(adapter.analyzeDocument(opts), (e) => e instanceof AiAdapterError && e.type === "UNSUPPORTED_MEDIA");
    assert.equal(s.calls(), 1);
    assert.equal(bodies[0].generationConfig.thinkingConfig.thinkingLevel, "low");
  } finally { s.restore(); }
});

test("adapter: thinkingConfig 400 -> fallback without it succeeds, then stays disabled", async () => {
  const bodies = [];
  const s = stubFetch(async (_n, _url, init) => {
    const body = JSON.parse(init.body);
    bodies.push(body);
    if (body.generationConfig?.thinkingConfig) {
      return { ok: false, status: 400, json: async () => ({ error: { message: "thinkingConfig is not supported" } }) };
    }
    return geminiJson(validAnalysis);
  });
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    const out = await adapter.analyzeDocument(opts);
    assert.equal(out.isRealAi, true);
    assert.equal(s.calls(), 2); // rejected-with-thinking, then fallback without it
    assert.equal(bodies[0].generationConfig.thinkingConfig.thinkingLevel, "low");
    assert.equal(bodies[1].generationConfig.thinkingConfig, undefined);
    // Flag persists for the process: next call omits thinkingConfig up front.
    const out2 = await new GeminiAdapter("gemini-3.8-flash").analyzeDocument(opts);
    assert.equal(out2.isRealAi, true);
    assert.equal(s.calls(), 3);
    assert.equal(bodies[2].generationConfig.thinkingConfig, undefined);
  } finally { s.restore(); }
});

// Runs after the fallback test above: thinkingConfig is now disabled
// process-wide, so a plain 400 here is a true non-retryable error (1 call).
test("adapter: 400 -> UNSUPPORTED_MEDIA without retry", async () => {
  const s = stubFetch(async () => ({
    ok: false, status: 400,
    json: async () => ({ error: { message: "bad media" } }),
  }));
  try {
    const adapter = new GeminiAdapter("gemini-3.8-flash");
    await assert.rejects(adapter.analyzeDocument(opts), (e) => e instanceof AiAdapterError && e.type === "UNSUPPORTED_MEDIA");
    assert.equal(s.calls(), 1);
  } finally { s.restore(); }
});
