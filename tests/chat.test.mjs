import assert from "node:assert/strict";
import test from "node:test";
import { ChatAnswerSchema } from "../lib/ai/schema.ts";
import { enforceChatGrounding } from "../lib/ai/grounding.ts";

process.env.GEMINI_API_KEY = "test-key-for-unit-tests";
const { GeminiAdapter } = await import("../lib/ai/gemini.ts");
const { AiAdapterError } = await import("../lib/ai/types.ts");

const DOC = "The rent is £100 per month, payable on the first of each month. The tenant must give two months notice.";
const KNOWN = [
  { id: "ev-rent", label: "Rent", quote: "The rent is £100 per month", page: 1, location: "Page 1", verified: true },
];
const chatOpts = { question: "What is the rent?", extractedText: DOC, evidence: KNOWN, language: "en" };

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

test("chat schema accepts valid answer, rejects missing answer/status", () => {
  assert.equal(ChatAnswerSchema.safeParse({
    answer: "£100 per month.", epistemicStatus: "document_fact", evidence: [KNOWN[0]],
  }).success, true);
  assert.equal(ChatAnswerSchema.safeParse({ epistemicStatus: "document_fact" }).success, false);
  assert.equal(ChatAnswerSchema.safeParse({ answer: "x", epistemicStatus: "proven" }).success, false);
});

test("grounding: verified quote stays document_fact and reuses known evidence id/page", () => {
  const out = enforceChatGrounding({
    answer: "The rent is £100 per month.",
    epistemicStatus: "document_fact",
    // Model returns a variant id/wording; server must map it back to ev-rent.
    evidence: [{ id: "model-invented", label: "Rent", quote: "the rent is £100 per month", page: 9, location: "nowhere", verified: true }],
  }, DOC, KNOWN);
  assert.equal(out.epistemicStatus, "document_fact");
  assert.equal(out.evidence[0].id, "ev-rent");
  assert.equal(out.evidence[0].page, 1);
  assert.equal(out.evidence[0].verified, true);
});

test("grounding: fabricated quote is unverified and demotes document_fact to interpretation", () => {
  const out = enforceChatGrounding({
    answer: "The rent is £999 with a weekly penalty.",
    epistemicStatus: "document_fact",
    evidence: [{ id: "ev-x", label: "Rent", quote: "the rent is £999 with a weekly penalty clause", page: 1, location: "Page 1", verified: true }],
  }, DOC, KNOWN);
  assert.equal(out.evidence[0].verified, false);
  assert.equal(out.epistemicStatus, "interpretation");
});

test("grounding: unsupported question stays not_in_document with no verified evidence", () => {
  const out = enforceChatGrounding({
    answer: "Not stated in the document.",
    epistemicStatus: "not_in_document",
    evidence: [],
  }, DOC, KNOWN);
  assert.equal(out.epistemicStatus, "not_in_document");
  assert.equal(out.evidence.length, 0);
});

test("adapter: grounded answer returns verified evidence (stubbed provider)", async () => {
  let sawThinking = false;
  const s = stubFetch(async (_n, _url, init) => {
    sawThinking = JSON.parse(init.body).generationConfig?.thinkingConfig?.thinkingLevel === "low";
    return geminiJson({
      answer: "The rent is £100 per month.",
      epistemicStatus: "document_fact",
      evidence: [KNOWN[0]],
    });
  });
  try {
    const out = await new GeminiAdapter("gemini-3.8-flash").answerQuestion(chatOpts);
    assert.equal(out.epistemicStatus, "document_fact");
    assert.equal(out.evidence[0].verified, true);
    assert.equal(out.evidence[0].page, 1);
    assert.equal(sawThinking, true); // chat requests also send thinkingLevel:"low"
  } finally { s.restore(); }
});

test("adapter: unsupported question returns not_in_document (stubbed provider)", async () => {
  const s = stubFetch(async () => geminiJson({
    answer: "Not stated in the document. The document does not mention a parking fee.",
    epistemicStatus: "not_in_document",
    evidence: [],
  }));
  try {
    const out = await new GeminiAdapter("gemini-3.8-flash").answerQuestion({ ...chatOpts, question: "Is there a parking fee?" });
    assert.equal(out.epistemicStatus, "not_in_document");
    assert.match(out.answer, /Not stated in the document/);
  } finally { s.restore(); }
});

test("adapter: invalid (fabricated) evidence from provider is demoted", async () => {
  const s = stubFetch(async () => geminiJson({
    answer: "There is a £5,000 deposit due immediately.",
    epistemicStatus: "document_fact",
    evidence: [{ id: "ev-fake", label: "Deposit", quote: "a deposit of £5,000 is due immediately upon signing", page: 2, location: "Page 2", verified: true }],
  }));
  try {
    const out = await new GeminiAdapter("gemini-3.8-flash").answerQuestion({ ...chatOpts, question: "How much deposit?" });
    assert.equal(out.evidence[0].verified, false);
    assert.equal(out.epistemicStatus, "interpretation");
  } finally { s.restore(); }
});

test("adapter: 429 -> RATE_LIMIT with exactly one provider request, no retry (stubbed)", async () => {
  const s = stubFetch(async () => ({
    ok: false, status: 429,
    json: async () => ({ error: { message: "quota" } }),
  }));
  try {
    await assert.rejects(
      new GeminiAdapter("gemini-3.8-flash").answerQuestion(chatOpts),
      (e) => e instanceof AiAdapterError && e.type === "RATE_LIMIT"
    );
    assert.equal(s.calls(), 1);
  } finally { s.restore(); }
});

test("adapter: malformed provider JSON -> SCHEMA_MISMATCH without retry (stubbed)", async () => {
  const s = stubFetch(async () => ({
    ok: true, status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: "sorry, cannot" }] } }] }),
  }));
  try {
    await assert.rejects(
      new GeminiAdapter("gemini-3.8-flash").answerQuestion(chatOpts),
      (e) => e instanceof AiAdapterError && e.type === "SCHEMA_MISMATCH"
    );
    assert.equal(s.calls(), 1);
  } finally { s.restore(); }
});

test("adapter: thinking 400 on fallback too -> propagates after at most one fallback (2 requests)", async () => {
  const s = stubFetch(async () => ({
    ok: false, status: 400,
    json: async () => ({ error: { message: "thinkingConfig.thinkingLevel is not supported" } }),
  }));
  try {
    await assert.rejects(
      new GeminiAdapter("gemini-3.8-flash").answerQuestion(chatOpts),
      (e) => e instanceof AiAdapterError && e.type === "UNSUPPORTED_MEDIA"
    );
    assert.equal(s.calls(), 2); // initial (with thinking) + one fallback (without), never a third
  } finally { s.restore(); }
});
