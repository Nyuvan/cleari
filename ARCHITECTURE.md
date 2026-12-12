# Architecture

## Current state (Milestone 1.5 — implemented)

Single-page Next.js 16 (App Router) application. All current runtime code is
client-side: no API routes, no database, no AI SDK, no server-side upload.
Files are validated in the browser (`lib/validate.ts`), held as local object
URLs, previewed (`components/DocumentPreview.tsx`), and paired with typed
sample data (`lib/mock-analysis.ts`).

| Layer | Files | Responsibility |
|---|---|---|
| Routes | `app/layout.tsx`, `app/page.tsx` | Root layout, metadata, fonts, shell + workspace mount |
| Components | `components/Workspace.tsx` | State machine (`empty → loading → done` / `error`) |
| | `components/UploadZone.tsx` | Drag-and-drop + file picker (PDF/image, 10 MB cap) |
| | `components/DocumentPreview.tsx` | Local image/PDF preview, sample lines, evidence highlight |
| | `components/ChatPanel.tsx` | Chat transcript, suggestion chips, evidence jump buttons |
| Domain | `lib/validate.ts` | Pure file validation (MIME allow-list, non-empty, 10 MB) |
| | `lib/mock-analysis.ts` | Typed M1 mock analysis and canned keyword chat |

## Target runtime architecture (Milestone 2 — planned, not yet built)

### Boundaries
1. **Browser (`components/*`)**: Sends the validated file to `POST /api/analyze`
   via `FormData` and sends follow-up questions to `POST /api/chat`. Never
   receives or stores provider credentials.
2. **Server Route Handlers (`app/api/analyze/route.ts`, `app/api/chat/route.ts`)**:
   - Re-run `validateFile` on the server (trust boundary).
   - Enforce request timeout (20 s via `AbortController`).
   - Call the provider-independent adapter; map failures to safe, user-facing
     JSON errors (`400` validation, `429` rate limit, `502`/`504` upstream).
3. **Provider-independent AI adapter (`lib/ai/`)**:
   - `lib/ai/types.ts` — `AiAdapter` interface (`analyzeDocument`, `answerQuestion`).
   - `lib/ai/schema.ts` — Zod schemas for structured extraction and Q&A.
   - `lib/ai/gemini.ts` — M2 implementation using `@google/genai` (server-only).
   - `lib/ai/index.ts` — reads `GEMINI_API_KEY` from `process.env` (never
     `NEXT_PUBLIC_*`) and exports the active adapter.

### Grounding & truthfulness contract (enforced by Zod + prompt)
- Every fact, deadline, and next step must reference an `evidenceId` whose
  `EvidenceRef` carries a 1-based `page` number and verbatim `quote`.
- Every claim and chat answer carries `epistemicStatus`:
  - `"document_fact"` — directly stated in the document (requires evidence)
  - `"interpretation"` — reasonable plain-language explanation derived from facts
  - `"not_in_document"` — absent from the document (explicitly stated; never fabricated)
- Output language parameter: `"en"` (English) or `"hi"` (Hindi), selectable per
  request without duplicating components.
- Retries: max 1 retry with short backoff on transient `429` / `503`; no retry
  on `400` / `401` / schema-validation errors. If Zod validation fails after 1
  retry, return a safe error state rather than unvalidated text.

## Design system

Tokens in `app/globals.css` (`@theme`): warm paper, ink, deep-green accent,
highlighter yellow for evidence, mock-warning tints. Fraunces + Inter via
`next/font/google`. CSS-first motion with `prefers-reduced-motion` fallbacks.
