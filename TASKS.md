# Tasks

## Milestone 1 — Foundation and product experience ✅
## Milestone 1.5 — Repository cleanup and final acceptance ✅

## Milestone 2.0 — Runtime AI provider feasibility & architecture ✅

- [x] Inspected repo docs, source, and `package.json` (verified against code)
- [x] Read-only local inference check (`ollama` not installed; Apple A18 Pro / 8.0 GB RAM → infeasible)
- [x] Evaluated cloud providers on current Dec 2026 terms, free tier, PDF/vision, structured output, privacy
- [x] Designed server-side adapter (`lib/ai/`), Zod grounding contract, English/Hindi support, error/retry rules
- [x] Recorded decision in `ARCHITECTURE.md`, `DECISIONS.md`, `HANDOFF.md`

## Milestone 2.1 — Server AI adapter & analysis route (next)

- [ ] Install `zod` and `@google/genai` (only required runtime dependencies)
- [ ] Create `.env.local.example` (`GEMINI_API_KEY=`) and verify `.env*` stays gitignored
- [ ] Implement `lib/ai/types.ts`, `lib/ai/schema.ts`, `lib/ai/gemini.ts`, `lib/ai/index.ts`
- [ ] Implement `POST /api/analyze` with server-side `validateFile`, 20 s timeout, 1 transient retry
- [ ] Smoke-test real PDF + PNG + Hindi output against `gemini-3.8-flash` (measure latency & schema pass rate)

## Milestone 2.2 — Grounded chat & UI wiring

- [ ] Implement `POST /api/chat` using the same adapter and `epistemicStatus` contract
- [ ] Wire `components/Workspace.tsx` (`startMockAnalysis` → `/api/analyze`) and `components/ChatPanel.tsx` → `/api/chat`
- [ ] Add English / Hindi language toggle and Free-Tier privacy notice (remove "Mock data" banner only when real AI responds; keep sample workspace clearly labelled as sample)
- [ ] End-to-end verification (unit tests for Zod schemas + adapter error mapping, typecheck, build, browser checks)

## Later

- [ ] Link Google Cloud Billing (Paid Tier) if handling private documents in production
- [ ] Accounts/history, multiple documents, export/share
