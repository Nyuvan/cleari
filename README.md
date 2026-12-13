# CLEARI

An AI-powered document intelligence workspace: upload a PDF or a photo of a
letter, contract or bill, and get a plain-language summary, key facts and
deadlines, evidence references, next steps, and document-grounded chat.

## Status: Milestone 2.1 — real AI analysis pipeline (English verified; Hindi quota-blocked)

Uploaded PDFs/images are now analysed server-side by Gemini (`gemini-3.8-flash`)
via `POST /api/analyze` (`lib/ai/` adapter, Zod-validated, quote-verified
evidence). The sample workspace remains clearly labelled mock. See
`HANDOFF.md` for the quota/latency caveats found during smoke testing.

The canonical repository root is this directory (`~/Projects/cleari`), with
the full M1 history preserved. There is no GitHub remote yet (deferred by
choice — see `HANDOFF.md`). Final acceptance was verified in a real browser:
valid multi-page PDF and image uploads, invalid/oversized rejection, loading
and success states, evidence navigation, checklist, chat, and desktop +
mobile layouts (15/15 checks), plus `npm test`, `typecheck`, and `build`.

## Milestone 1 — foundation and product experience (historical)

M1 shipped the UI with a labelled mock workspace (no AI provider then; files
stayed in the browser). Real server-side analysis arrived in M2.1 (above);
the M1 sample workspace remains available and clearly labelled as mock.

## Run it
Deployment link : https://cleari.vercel.app/#workspace
```bash
npm install
npm run dev     # http://localhost:3000
```

## Verify

```bash
npm test            # upload-validation unit tests (node:test)
npm run typecheck   # tsc --noEmit
npm run build       # production build
```

## Judge runbook (2-minute demo)

**Prerequisite:** `GEMINI_API_KEY` set in `.env.local` (see `.env.local.example`).
The AI provider runs on a free tier, so live analysis can temporarily return a
rate-limit (429) error — see step 9 if that happens.

1. **Launch:** `npm install && npm run dev`, open http://localhost:3000.
2. **Upload a multi-page PDF** (or an image/photo; max 10 MB). Choose English or
   हिंदी (Hindi) above the upload box first. Analysis typically takes ~30–40 s.
3. **Read the result:** plain-language summary, key facts, deadlines, amounts,
   obligations, warnings — each labelled *Stated in the document*,
   *Interpretation*, or *Not stated in the document*.
4. **Check evidence:** every fact links to **Evidence**; click it to highlight
   the quoted line and see its page number. Quotes are re-verified against the
   extracted document text on the server before being shown as facts.
5. **Review deadlines & next steps:** tick off checklist items as you go.
6. **Ask a grounded question** in chat (e.g. “What is the rent, and when does it
   change?”) — the answer cites matching quotations with page references.
7. **Ask something absent** (e.g. “What is the parking fee?” on a document that
   never mentions parking) — CLEARI must answer *Not stated in the document*,
   never invent a figure.
8. **Switch languages:** start over, pick हिंदी (Hindi) before uploading, and
   the analysis/chat answers are produced in Hindi (quotes stay verbatim).
9. **Sample mode & quota errors:** **Or view the sample workspace** opens a
   fully local, clearly labelled mock demo (no AI, works even if the provider
   is down). If a live upload fails with “rate limit reached”, that is the
   free-tier quota — wait and retry, or use the sample workspace for the demo.

**Verified vs. pending:** English PDF analysis, upload validation, evidence
highlighting, checklist, and the sample journey are live-verified. Hindi output
and real-chat round-trips are implemented and unit-tested (stubbed provider)
but awaiting live verification after a quota reset — steps 6–8 may need a
retry if the provider returns 429. See `HANDOFF.md`.

## Structure

- `app/` — Next.js App Router layout, page, and global styles (design tokens)
- `components/Workspace.tsx` — upload → loading → analysis state machine (real AI or labelled sample)
- `components/UploadZone.tsx` — accessible drag-and-drop + file picker
- `components/DocumentPreview.tsx` — local file preview + evidence highlighting
- `components/ChatPanel.tsx` — grounded chat for real analyses; canned mock chat for the sample
- `lib/validate.ts` — file validation (types, empty, 10 MB limit)
- `lib/mock-analysis.ts` — typed sample analysis, evidence, and mock chat replies
- `lib/ai/` — server-only provider adapter: `schema.ts` (Zod), `grounding.ts` (quote verification), `gemini.ts`, `index.ts`
- `app/api/analyze/route.ts` — `POST /api/analyze` (multipart file + `en`/`hi` language)
- `app/api/chat/route.ts` — `POST /api/chat` (grounded Q&A over the extracted text, quote-verified)

See `ARCHITECTURE.md`, `DECISIONS.md`, `TASKS.md`, and `HANDOFF.md`.
