# Decisions

## Milestone 1 & 1.5 (complete)

- **Canonical repository at `~/Projects/cleari`.** Consolidated from the inner
  `CLEARI/` repo in M1.5; full M1 history preserved (`c47254f`, `b4835d2`,
  `ad5c57f`). GitHub remote deferred by owner decision.
- **No pre-existing `AGENTS.md`.** `README.md`, `PRODUCT.md`, `ARCHITECTURE.md`,
  `DECISIONS.md`, `TASKS.md`, and `HANDOFF.md` are the source of truth.
- **CSS-first motion, zero animation dependencies.**
- **M1 truthfulness:** sample workspace is explicitly labelled mock; no file
  leaves the browser in M1/M1.5.

## Milestone 2.0 — Runtime AI provider decision

### Local inference (Ollama): rejected for M2
- **Verified facts:** `ollama` is not installed on this machine; hardware is
  Apple A18 Pro with **8.0 GB** unified memory (99 GB free disk).
- **Decision:** Do not use local inference. 8 GB shared RAM only accommodates
  1B–3B quantized models alongside macOS, Next.js, and Chrome, which cannot
  reliably handle scanned PDF/image OCR, strict schema-constrained JSON without
  citation hallucination, and Hindi output.

### Cloud runtime provider comparison (verified Dec 2026)

| Criterion | Google Gemini API (`gemini-3.8-flash`) | OpenAI API (`gpt-6-luna` / `gpt-6.1-terra`) | Anthropic Claude API (`claude-haiku-5.5`) |
|---|---|---|---|
| Access / terms | General developer API; no blocking audience restriction | General developer API | General developer API |
| Free tier | **Yes** (Free Tier available on Flash / Flash-Lite) | **No** for current `gpt-6-*` models ($5 min credits) | **No** free tier or trial ($5 min credits) |
| Paid pricing (per 1M tokens) | $0.75 in / $3.75 out (through 31 Dec 2026; $1.50 / $7.50 from 1 Jan 2027) | `gpt-6-luna`: $0.10 in / $0.50 out; `gpt-6.1-terra`: $1.00 / $5.00 | `haiku-5.5`: $0.10 in / $0.50 out (≤100K) |
| Native PDF + images | Yes — up to 50 MB / 1,000 pages; 258 tokens/page | Yes — Responses API `input_file` (up to 50 MB) | Yes — Messages API `document` block (up to 128 MB) |
| Structured output | Native JSON Schema + Zod support in `@google/genai` | Supported | Supported |
| Privacy / retention | **Free Tier:** Google may use inputs to improve products (except EEA/UK/CH). **Paid Tier** (linked billing): **not** used to improve products | Paid API: not used for training by default | Paid API: not used for training by default |
| Integration effort | Low (`@google/genai` + `zod`) | Low (`openai` + `zod`) | Low (`@anthropic-ai/sdk` + `zod`) |

*Unknowns until M2.1 smoke test:* real p95 latency on multi-page scanned PDFs
and Hindi extraction quality on actual user documents.

### Decision
- **Select Google Gemini Developer API (`gemini-3.8-flash`, with `gemini-3.5-flash-lite`
  as fast fallback)** behind a thin provider-independent adapter (`lib/ai/`).
- **Why:** Only option with a working free tier, native PDF/image vision,
  1M-token context, and native JSON Schema enforcement — keeping hackathon cost
  at $0 while leaving a single-file swap path if Paid Tier or another provider
  is needed later.
- **Privacy safeguard:** While running on the Gemini **Free Tier**, display a
  clear notice in the UI not to upload sensitive/confidential personal
  documents (or link a billing account to move to Paid Tier before handling real
  private data).
