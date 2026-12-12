# CLEARI

An AI-powered document intelligence workspace: upload a PDF or a photo of a
letter, contract or bill, and get a plain-language summary, key facts and
deadlines, evidence references, next steps, and document-grounded chat.

## Status: Milestone 1.5 — repository consolidated, acceptance verified

The canonical repository root is this directory (`~/Projects/cleari`), with
the full M1 history preserved. There is no GitHub remote yet (deferred by
choice — see `HANDOFF.md`). Final acceptance was verified in a real browser:
valid multi-page PDF and image uploads, invalid/oversized rejection, loading
and success states, evidence navigation, checklist, chat, and desktop +
mobile layouts (15/15 checks), plus `npm test`, `typecheck`, and `build`.

## Milestone 1 — foundation and product experience

**No AI provider is connected yet.** The upload flow works in the browser
(files are validated and previewed locally; nothing is sent to a server).
The analysis workspace shows realistic **mock data** built from a sample
lease-renewal letter, and every screen labels it as mock. Real AI analysis
arrives in Milestone 2.

## Run it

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

## How to try the preview

1. Drag in a PDF or image (max 10 MB), or click **Or view the sample workspace**.
2. A short simulated loading state runs, then the mock workspace opens:
   document preview, plain-language summary, key facts, key deadlines,
   evidence references, an interactive next-step checklist, and mock chat.
3. Click any **Evidence** reference to highlight the matching line in the
   document. Invalid files (wrong type, empty, over 10 MB) show an inline
   error explaining how to fix it.

## Structure

- `app/` — Next.js App Router layout, page, and global styles (design tokens)
- `components/Workspace.tsx` — upload → loading → mock-analysis state machine
- `components/UploadZone.tsx` — accessible drag-and-drop + file picker
- `components/DocumentPreview.tsx` — local file preview + evidence highlighting
- `components/ChatPanel.tsx` — canned mock chat (keywords → sample answers)
- `lib/validate.ts` — file validation (types, empty, 10 MB limit)
- `lib/mock-analysis.ts` — typed sample analysis, evidence, and mock chat replies

See `ARCHITECTURE.md`, `DECISIONS.md`, `TASKS.md`, and `HANDOFF.md`.
