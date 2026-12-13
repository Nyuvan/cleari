# Handoff

## Where things stand

M1, M1.5, M2.0, and **M2.1 (real AI analysis pipeline)** are complete in
`~/Projects/cleari` (uncommitted — see `git status`). Uploaded documents are
analysed by Gemini server-side; the sample workspace remains labelled mock.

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

## M2.1 verified results (actual)

- **Provider/model used:** Google Gemini `gemini-3.8-flash` via REST `fetch`
  (only new dependency: `zod`). Key lives in gitignored `.env.local`; verified
  reachable (HTTP 200) before building. `GEMINI_MODEL` env can override.
- **English end-to-end (real 3-page PDF):** HTTP 200; summary/facts/deadlines/
  amounts/obligations/eligibility/consequences/warnings extracted; all 3
  evidence quotes `verified=true` against extracted text with correct page
  numbers (1, 2, 3); absent deadlines returned as `not_in_document`.
  First attempt failed schema validation (model deviated from shape) — fixed
  by enforcing Gemini `responseSchema`; retest passed.
- **Latency:** ~34–41 s for one tiny 3-page PDF. Known issue; a `thinkingLevel`
  experiment was reverted unverified (quota hit before it could be measured).
- **Hindi:** NOT verified — free-tier HTTP 429 (rate limit) persisted across
  retries after 60 s and 180 s cooldowns, i.e. daily quota for this
  model/key appears exhausted. English/Hindi toggle is wired in the UI.
- **Invalid upload:** `.txt` via the real API returns HTTP 400 with the
  validation message. **Browser:** sample path unchanged; real upload reaches
  the API and surfaces the 429 message in the existing error alert.
- **`npm test` 15/15, `npm run typecheck` clean, `npm run build` succeeds**
  (`/api/analyze` dynamic route). No commit made (per M2.1 instruction).

## M2.2 verified results (actual, no live API spend)

- **`POST /api/chat` implemented** on the M2.1 adapter (`answerQuestion`):
  stateless — the browser sends the already-extracted document text + known
  evidence; the server validates (question ≤1000 chars, text ≤100k chars),
  enforces `responseSchema` + Zod `ChatAnswer`, then re-verifies every quote
  (`enforceChatGrounding`): quotes matching known evidence reuse its ID/page,
  fabricated quotes are marked unverified and demote `document_fact` answers
  to `interpretation`; absent info returns `not_in_document`.
- **`ChatPanel` connected:** real analyses now show grounded chat (status label
  per answer, evidence chips that highlight in the preview, newly returned
  evidence merged into the workspace). Sample chat behaviour is unchanged
  (mock handler only when `grounded` is absent). Provider failures render an
  in-transcript error message instead of a fabricated answer.
- **`npm test` 24/24, typecheck clean, build succeeds** (`/api/analyze` +
  `/api/chat` dynamic routes). Route validation smoke-tested live (400s).
- **NOT verified live:** an actual Gemini chat round-trip and the Hindi smoke
  test — free-tier quota was still exhausted, and M2.2 forbade spending calls.
  All provider behaviour is covered by stubbed-fetch tests instead.

## M2.3 — live verification BLOCKED by quota (2026-12-13 02:43 IST)

- **State check:** branch `main`; M2.1+M2.2 working tree intact (uncommitted).
  Non-generation `GET /v1beta/models` → HTTP 200, key valid,
  `models/gemini-3.8-flash` listed. No generation request was spent on the
  quota check.
- **Quota evidence:** Hindi attempts returned 429 today at ~02:26–02:40 IST
  and stayed 429 after 60 s and 180 s cooldowns — inconsistent with a
  per-minute bucket, consistent with exhausted daily free-tier quota
  (resets ~midnight Pacific ≈ 13:30 IST). No quota-remaining endpoint is
  available to the API key, so quota is treated as unavailable and **no live
  Hindi/chat test was performed or is claimed**.
- **Latency triage (code + M2.1 measurements, no new calls):** successful EN
  analysis took 34–41 s for a 1,206-byte/3-page PDF returning 3,203 bytes of
  JSON. `lib/ai/gemini.ts` sets no `thinkingConfig`, so provider-default
  thinking applies; output size alone cannot explain ~40 s. Dominant source
  is therefore most likely provider-side thinking + constrained decoding
  over the large `responseSchema` (hypothesis, not measured A/B). Server
  overhead (one fetch, trivial parse, retry sleep only on failure) is
  negligible by comparison.
- **Smallest safe improvement (proposed, NOT applied):** after quota reset,
  one measured A/B — add only `thinkingConfig: { thinkingLevel: "low" }`,
  same PDF/prompt, compare latency + schema pass + verified-quote rate; keep
  only if faster with no grounding degradation. (M2.1 tried this blind and
  reverted it unverified.) Secondary candidate: drop the duplicated
  `extractedFullText` output field (grounding also uses `previewLines`).
- **Verification (no code changed in M2.3):** `npm test` 24/24, typecheck
  clean, build succeeds (`/api/analyze`, `/api/chat`).

## Exact next action (M2.3 retry, after ~13:30 IST quota reset or Paid Tier)

One Hindi analysis on the 3-page fixture (verify summary/facts/dates/amounts/
page evidence), one present-answer chat question, one absent-answer question
(expect `not_in_document`, no fabricated citation, status label + highlighting
in browser), then the single measured `thinkingLevel: "low"` A/B above.

## Quota-resilience fix (post-M3 audit recommendation, implemented)

- `lib/ai/gemini.ts` `callGeminiJson()`: HTTP 429 `RATE_LIMIT` is never
  retried (1.5 s retry cannot clear daily-quota exhaustion; it only doubled
  provider calls). The single retry now applies to retryable 5xx only.
  Timeout (60 s, shared), schemas, grounding, and UI behaviour unchanged.
- Verified with stubbed provider (no live calls): 429 → 1 request,
  503 → 2 requests, 400 → 1 request. `npm test` 25/25, typecheck clean,
  build succeeds. Uncommitted, per instruction.

## M3 audit summary (2026-12-13, no code changed, no API spend)

- **Re-verified today in browser:** empty state, EN/HI toggle, sample journey
  (evidence highlight, checklist tick, mock chat) on desktop + mobile.
  Found stale copy: footer (`app/page.tsx`) and layout metadata
  (`app/layout.tsx`) still claim "no AI provider connected" — see P0-3.
- **Verified (live, earlier milestones):** upload validation paths; EN PDF
  analysis on a synthetic 3-page fixture only (3/3 quotes verified).
- **Implemented but NOT live-verified:** Hindi generation, real grounded chat,
  photographed-document analysis, all claim sections on representative
  documents, real-result rendering/highlighting on mobile.
- **Partially:** grounding accuracy (trivial fixture only), latency
  (~34–41 s, dominant source hypothesised provider thinking — unmeasured),
  demo resilience (sample fallback works; no runbook).
- **Missing by design/decision:** persistence/history/accounts/export,
  GitHub remote, Paid Tier. Privacy: stateless server, no storage code/deps;
  provider-side free-tier retention remains a documented risk with UI notice.
- **M3.1 (P0-3) done:** stale "no AI provider connected" copy removed from
  footer, metadata, header pill, and upload text (which falsely claimed files
  never leave the browser — now states server analysis, not stored); README
  judge runbook added (launch → upload → evidence → chat present/absent →
  language → sample/quota), explicitly marking Hindi/real-chat as pending
  live verification. Verified in served HTML; 24/24 tests, typecheck, build.
- **Single highest-value next task:** P0-1+P0-2 as one quota-gated packet —
  after the ~13:30 IST reset (or Paid Tier), run Hindi + photo + present/absent
  chat live verification and the single measured `thinkingLevel:"low"` A/B in
  `lib/ai/gemini.ts`. Until then, P0-3 (stale copy + runbook) is the only
  unblocked implementation item.

## Performance pass (post-quota-fix, stub-verified, no live calls)

- **Thinking:** both Gemini requests now send `thinkingConfig:{thinkingLevel:"low"}`.
  If the API rejects it (400), `callGeminiJson` retries once without it and a
  module flag (`thinkingUnsupported`) keeps it off process-wide. Schema/Zod/
  grounding paths unchanged and stub-proven. **Latency gain estimated only**
  (default thinking was the suspected ~40 s driver on an ~800-token reply);
  measure live after quota reset before claiming a number.
- **Session reuse:** `lib/file-cache.ts` (SHA-256 fingerprint, chat cache key)
  + `Workspace.tsx` caches: identical re-uploads (same content+language) and
  repeated chat questions (same doc+language) make **zero** provider calls.
  Chat cache clears when the document fingerprint changes; nothing persists
  beyond the page session. Verified by unit tests + typecheck/build; the
  Workspace wiring itself was not click-tested live in this pass.
- Tests 29/29, typecheck clean, build succeeds. Uncommitted.

## Cache + thinking-fallback review fixes (post-performance-pass, uncommitted)

Review found and fixed four gaps, each with regression tests (34/34):
1. Thinking fallback fired on *any* 400 and permanently disabled thinking
   process-wide. Now requires the provider message to mention "thinking";
   unrelated 400s propagate in 1 request (tested). Fallback remains at most
   one attempt (tested: thinking-400 on the fallback too → propagates, 2 calls).
2. `beginLoading()` now clears any pending completion timer, so a stale
   timer from a previous load can never complete into the next document.
3. Chat-returned evidence is now merged into the cached analysis as well as
   the live view, so post-reset cache hits retain chips/highlights.
4. Fingerprint fallback (no `crypto.subtle`) is now a content hash
   (`fallbackFingerprint`), replacing name/size/mtime; analysis cache key
   extracted to `analysisCacheKey()` and unit-tested (language separation).

## Premium visual redesign (uncommitted)

- **Theme system:** semantic tokens in `app/globals.css` with separate dark
  (default) and light palettes; `data-theme` set before paint by an inline
  script in `app/layout.tsx`, toggled by `components/ThemeToggle.tsx`
  (localStorage, 240ms cross-fade, reduced-motion opt-out). Contrast checked:
  body/soft/dim text ≥4.5:1 in both themes; primary button text ≥4.5:1.
- **UI:** `app/page.tsx` rebuilt around a sticky header, asymmetric hero with
  a CSS-only document vignette, workspace section and how-it-works cards.
  `Workspace`, `UploadZone`, `DocumentPreview`, `ChatPanel` restyled in place;
  all data flow, caching, API calls, validation and grounding untouched
  (business-logic block diff is helper-additions only).
- **Trust details:** mock evidence no longer shows a "Verified" chip (only
  real boolean verification does); sample meta no longer prints "0 B"; sticky
  header uses an opaque canvas to avoid content ghosting.
- **Verified in headless Chrome:** 1440 / 820 / 390 widths, dark + light,
  sample analysis journey, evidence click highlights + scrolls, theme
  persistence across reload, zero horizontal overflow, zero console errors,
  reduced-motion drops animation to ~0. New `app/icon.svg` removes the 404.
- **Checks:** 34/34 tests, typecheck clean, production build succeeds.
  No live Gemini calls, no new dependencies, credentials untouched.
