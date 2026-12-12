# Handoff

## Where things stand

M1, M1.5, and **M2.0 (feasibility & architecture)** are complete in
`~/Projects/cleari`. No AI packages or runtime code were added in M2.0 — the
app still runs the M1 mock workspace cleanly.

## M2.0 findings summary

1. **Verified state:** `~/Projects/cleari`, 3 commits (`c47254f`, `b4835d2`,
   `ad5c57f`), clean tree before M2.0 edits, no remote, no `.env*`, no `AGENTS.md`.
   `package.json` has Next 16.5.1, React 19.3.1, TypeScript 5.9, Tailwind 4.3.5.
2. **Local inference:** Not feasible. `ollama` is not installed and the host
   is an Apple A18 Pro with **8.0 GB** unified memory — insufficient for reliable
   PDF/image vision, strict JSON citation schemas, and Hindi output.
3. **Provider decision:** **Google Gemini Developer API (`gemini-3.8-flash`)**
   via `@google/genai` + `zod` behind a thin server-side adapter (`lib/ai/`).
   Chosen over OpenAI and Anthropic because both lack a free API tier for
   current models, whereas Gemini Flash provides a free tier, native PDF/image
   understanding (up to 50 MB / 1,000 pages), and native JSON Schema output.
4. **Key privacy caveat (verified):** On Gemini's **Free Tier**, Google may use
   submitted content to improve products (except EEA/UK/Switzerland). Linking
   a Cloud Billing account upgrades the key to **Paid Tier** (no training use).
   Show a clear UI notice while on Free Tier.
5. **Unknowns:** Actual p95 latency and Hindi accuracy on target user documents
   (to be measured in the M2.1 smoke test).

## Exact next implementation step (M2.1)

Install `zod` and `@google/genai`, add `GEMINI_API_KEY` to `.env.local`
(gitignored), and build `lib/ai/schema.ts` + `lib/ai/gemini.ts` +
`POST /api/analyze` with server-side file validation, page-aware `EvidenceRef`,
`epistemicStatus`, English/Hindi output, 20 s timeout, and max 1 transient retry.
