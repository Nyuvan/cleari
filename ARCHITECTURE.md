# Architecture

## Overview

Single-page Next.js (App Router) application. Milestone 1 is fully
client-side: no server routes, no database, no AI provider, no file upload
endpoint. Files are held as local object URLs and never leave the browser tab.

## Layers

| Layer | Files | Responsibility |
|---|---|---|
| Routes | `app/layout.tsx`, `app/page.tsx` | Root layout, metadata, fonts, marketing shell + workspace mount |
| Components | `components/Workspace.tsx` | State machine: `empty → loading → done` / `error`; composes all panels |
| | `components/UploadZone.tsx` | Drag-and-drop and picker; keyboard accessible; describes limits |
| | `components/DocumentPreview.tsx` | Image/PDF local preview, sample letter lines, evidence highlight + scroll |
| | `components/ChatPanel.tsx` | Mock chat transcript, suggestion chips, canned replies with evidence links |
| Domain | `lib/validate.ts` | Pure file validation: type allow-list, non-empty, 10 MB cap |
| | `lib/mock-analysis.ts` | Typed sample analysis (summary, facts, deadlines, evidence, steps, lines) + keyword mock chat |

## Data flow

1. User picks/drops a file → `validateFile` runs in the browser.
2. Invalid → inline `role="alert"` error with the fix; valid → object URL created.
3. Simulated 1.4 s loading state (steps listed, `aria-live`) — no network call.
4. Workspace renders the mock analysis. Evidence buttons set
   `activeEvidence`; the preview flashes and scrolls to the matching line.
5. Chat matches keywords against the sample letter (`mockChatReply`); replies
   carry an evidence chip back into the preview.

## Where Milestone 2 plugs in

- Replace `lib/mock-analysis.ts` contents with a real analysis response type
  (same shapes: summary, facts, deadlines, evidence, nextSteps).
- Add a server route/action for upload + AI provider; `Workspace` already
  awaits a single `startMockAnalysis` call, so the swap point is one function.
- Chat: replace `mockChatReply` with a grounded chat endpoint; the panel UI
  (transcript, evidence chips) stays unchanged.
- Document preview: replace sample lines with extracted page text/images and
  per-evidence bounding boxes.

## Design system

Tokens live in `app/globals.css` (`@theme`): warm paper, ink, one deep-green
accent, highlighter yellow for evidence, mock-warning tints. Fonts: Fraunces
(display serif) + Inter (body) via `next/font/google`; document text in a
system serif. Motion is CSS-only (`transform`/`opacity`, strong ease-out
token, press scale 0.97), with a `prefers-reduced-motion` fallback to fades.
