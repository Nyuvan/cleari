import assert from "node:assert/strict";
import test from "node:test";
import { validateFile, MAX_FILE_BYTES } from "../lib/validate.ts";

const pdf = { name: "letter.pdf", size: 1024, type: "application/pdf" };

test("accepts a PDF under the limit", () => {
  assert.deepEqual(validateFile(pdf), { ok: true });
});

test("accepts a PNG image", () => {
  assert.equal(validateFile({ name: "scan.png", size: 2048, type: "image/png" }).ok, true);
});

test("rejects empty files", () => {
  const r = validateFile({ ...pdf, size: 0 });
  assert.equal(r.ok, false);
  assert.match(r.ok ? "" : r.message, /empty/);
});

test("rejects files over 10 MB", () => {
  const r = validateFile({ ...pdf, size: MAX_FILE_BYTES + 1 });
  assert.equal(r.ok, false);
  assert.match(r.ok ? "" : r.message, /10 MB/);
});

test("rejects unsupported types", () => {
  const r = validateFile({ name: "notes.docx", size: 100, type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  assert.equal(r.ok, false);
  assert.match(r.ok ? "" : r.message, /not a PDF or image/);
});
