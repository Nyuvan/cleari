# Tasks

## Milestone 1 — Foundation and product experience ✅
## Milestone 1.5 — Repository cleanup and final acceptance ✅

## Milestone 2.0 — Runtime AI provider feasibility & architecture ✅

- [x] Inspected repo docs, source, and `package.json` (verified against code)
- [x] Read-only local inference check (`ollama` not installed; Apple A18 Pro / 8.0 GB RAM → infeasible)
- [x] Evaluated cloud providers on current Dec 2026 terms, free tier, PDF/vision, structured output, privacy
- [x] Designed server-side adapter (`lib/ai/`), Zod grounding contract, English/Hindi support, error/retry rules
- [x] Recorded decision in `ARCHITECTURE.md`, `DECISIONS.md`, `HANDOFF.md`

## Milestone 2.1 — Server AI adapter & analysis route ✅ (with quota caveat)

- [x] Installed `zod` only; provider called via REST `fetch` (no `@google/genai` SDK needed)
- [x] `.env.local.example` added; `.env.local` verified gitignored, key never printed/committed
- [x] Implemented `lib/ai/{types,schema,grounding,gemini,index}.ts` + `POST /api/analyze`
      (server-side `validateFile`, 60 s timeout, 1 transient retry, `responseSchema` + Zod + quote verification)
- [x] English smoke test on a real 3-page PDF: HTTP 200, all 3 evidence quotes verified,
      page numbers correct, missing deadlines correctly `not_in_document` (~41 s latency)
- [ ] Hindi smoke test — BLOCKED (M2.3 rechecked 2026-12-13 02:43 IST: key valid via
      non-generation `GET /models`, model listed, but same-day 429 evidence across
      60 s/180 s cooldowns indicates daily quota still exhausted until ~13:30 IST reset;
      no generation request was spent to re-check)
- [x] Tests: 15/15 (schema, grounding demotion, adapter 429/400/malformed handling, upload validation)

## Milestone 2.2 — Grounded chat & UI wiring (implemented; live check quota-blocked)

- [x] `POST /api/chat` on the existing adapter (`answerQuestion`): answers only from the
      client-sent extracted document text; Zod `ChatAnswer` + quote verification reuses
      known evidence IDs/pages; fabricated quotes demote `document_fact` → `interpretation`;
      absent info returns `not_in_document` ("Not stated in the document")
- [x] `components/ChatPanel.tsx` wired via a `grounded` handler (real mode); sample mock
      chat preserved unchanged when no handler is passed; English/Hindi toggle + privacy
      notice were added in M2.1
- [x] Tests: 24/24 (chat schema, chat grounding incl. known-evidence reuse + fabricated-quote
      demotion, unsupported questions, stubbed 429/SCHEMA_MISMATCH adapter errors; no live API spend)
- [x] Route validation smoke-tested live: `{}` / missing text / bad JSON → HTTP 400 (no quota used)
- [ ] Live chat verification — BLOCKED: same quota exhaustion as above; no live call made in M2.3

## Milestone 2.3 — Live verification & latency triage (quota-blocked, no code changes)

- [x] State check: branch `main`, M2.1+M2.2 uncommitted tree preserved, key valid
      (non-generation models list), `gemini-3.8-flash` listed
- [ ] Live Hindi analysis / present-answer chat / absent-answer chat — NOT performed
      (quota unavailable; see HANDOFF.md — not claimed as passed)
- [x] Latency triage from code + M2.1 measurements (see HANDOFF.md); no settings changed
- [x] `npm test` 24/24, typecheck clean, build succeeds

## Later

- [ ] Link Google Cloud Billing (Paid Tier) if handling private documents in production
- [ ] Accounts/history, multiple documents, export/share

## Quota-resilience fix (post-M3, `lib/ai/gemini.ts`)

- [x] `callGeminiJson()` no longer retries HTTP 429 (`RATE_LIMIT`): quota
      exhaustion does not clear in 1.5 s, so the retry only wasted a second
      provider call. Single retry preserved for retryable 5xx only.
- [x] Tests updated/added: 429 = exactly 1 request (analyze + chat),
      503 = exactly 2 requests, 400 = 1 request. `npm test` 25/25,
      typecheck clean, build succeeds. No API calls made.

## Milestone 3 — Hackathon readiness audit ✅ (audit only, no code changed)

Classification (verified = actually exercised live, not merely compiled/stubbed):

- **Implemented & verified:** upload validation (client+server, browser-verified);
  EN PDF analysis on a synthetic 3-page fixture (quotes verified, pages correct);
  sample workspace journey desktop+mobile incl. evidence highlight, checklist,
  mock chat, EN/HI toggle (re-verified 2026-12-13); no-persistence/stateless server.
- **Implemented, not live-verified:** Hindi generation; real grounded chat;
  photo-of-document analysis; amounts/obligations/eligibility/consequences/warnings
  on representative documents; real-result browser rendering (desktop+mobile,
  preview highlighting).
- **Partially implemented:** representative-document grounding accuracy (only a
  trivial fixture has ever been analysed live); latency (~34–41 s, untuned);
  judge-demo resilience (sample fallback works, no runbook).
- **Missing:** accounts/history/export/multi-document (deferred by design);
  GitHub remote (owner-deferred); Paid-Tier privacy upgrade.

### P0 — necessary for core requirements & reliable judging
- [ ] **P0-1 Live verification packet** (quota-gated): Hindi analysis, photo
  analysis, present+absent chat questions, real-result desktop+mobile
  screenshots. Files: none (verification via existing UI/API). Acceptance:
  recorded outputs + screenshots in HANDOFF.md. Complexity S; blocker: quota.
- [ ] **P0-2 Latency A/B** (quota-gated): one measured `thinkingLevel:"low"`
  run in `lib/ai/gemini.ts`; keep only if faster with no grounding loss.
  Acceptance: before/after timings documented. Complexity S.
- [x] **P0-3 Fix stale copy + judge runbook** — DONE in M3.1: footer/metadata/
  header pill corrected (`app/page.tsx`, `app/layout.tsx`), upload text now
  truthfully says files go to the CLEARI server for analysis and are not
  stored (`components/UploadZone.tsx`), sample-chat/banner wording cleaned;
  README gained a 9-step judge runbook distinguishing verified vs pending.
  Verified in served HTML (0 stale-claim matches); tests/typecheck/build green.
- [ ] **P0-4 Submission repo decision**: GitHub remote (owner call; no `gh`
  installed). Complexity S; blocker: owner.

### P1 — high-impact quality
- [ ] Representative-doc evaluation set (real lease/bill/notice + phone photo):
  measure verified-quote rate and demotion behaviour. `lib/ai/grounding.ts`
  + fixtures. Complexity M; quota-gated.
- [ ] Hindi-source fixture (Devanagari PDF/photo) end-to-end. Complexity S–M; quota-gated.
- [ ] Real-result preview-highlight verification (evidence lines from live
  `previewLines` actually highlight/scroll). `components/DocumentPreview.tsx`. S; quota-gated.

### P2 — optional bonuses
- [ ] History/accounts/export/multi-document (L; deferred by design in M2.1).
- [ ] Paid-Tier privacy upgrade (owner decision/cost; removes free-tier notice).
- [ ] Streaming/progressive analysis results for perceived latency (M–L).

## Performance pass (post-quota-fix, no live API calls)

- [x] `thinkingConfig: {thinkingLevel:"low"}` on analyze + chat
      (`lib/ai/gemini.ts`); one-time 400 fallback strips it process-wide, so a
      rejected setting costs at most one extra call, never a hard failure.
      Latency benefit is **estimated, not measured** (quota still exhausted).
- [x] Session reuse (`lib/file-cache.ts`, `components/Workspace.tsx`):
      SHA-256 file fingerprint + language cache — re-uploading identical file
      content skips the Gemini analysis entirely; repeated chat questions
      (same doc/language, normalized) return the cached answer. Caches are
      session-lifetime only, cleared for chat when the document changes.
- [x] Left `extractedFullText` in the output schema: it is load-bearing for
      quote verification beyond preview lines (grounding coverage > tokens).
- [x] Tests 29/29 (cache keys/fingerprints, thinking fallback + persistence,
      429 = 1 request, 5xx = 2, 400 = 1), typecheck clean, build succeeds.

## Premium visual redesign (dark-first, no logic changes)

- [x] Design tokens + dark/light themes (`app/globals.css`): midnight charcoal,
      electric violet, coral, mint, amber, sky; semantic tokens for surfaces,
      ink, status and tints. Light theme is separately tuned, not inverted.
- [x] Persistent theme system: pre-paint script (`app/layout.tsx`) + header
      toggle (`components/ThemeToggle.tsx`), localStorage, one-shot transition,
      reduced-motion respected.
- [x] Page shell/hero/sections rebuilt (`app/page.tsx`): sticky nav, asymmetric
      editorial hero, CSS-only evidence vignette, workspace + how-it-works.
- [x] Existing components restyled in place (`Workspace`, `UploadZone`,
      `DocumentPreview`, `ChatPanel`): upload desk, summary, fact tiles,
      deadline timeline, colour-coded claim groups, evidence library,
      action map with progress, grounded chat. Logic untouched.
- [x] Transparency kept: AI/mock callouts, status chips, verified chips only
      when verification data exists (mock quotes no longer say "Verified").
- [x] QA: 1440/820/390, dark+light, sample journey, evidence highlight, theme
      persistence, no horizontal overflow, no console errors, reduced motion.
- [x] Tests 34/34, typecheck clean, production build succeeds. Uncommitted.
