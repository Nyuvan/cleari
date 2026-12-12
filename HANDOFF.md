# Handoff

## Where things stand

M1 is built, verified, and committed in this repo (`CLEARI/`). Run it with
`npm install && npm run dev`. There is **no AI provider, no backend, and no
server-side upload** — by design. Uploaded files are previewed locally and
never leave the browser; the workspace content is typed mock data
(`lib/mock-analysis.ts`) clearly labelled on screen.

## Verified (actual results)

- `npm test` — 5/5 upload-validation tests pass
  (valid PDF, valid PNG, empty rejected, >10 MB rejected, wrong type rejected).
- `npm run typecheck` — clean.
- `npm run build` — production build succeeds (route `/`, static).
- Runtime smoke test — `npm run start`, `GET /` → 200; built CSS contains the
  `prefers-reduced-motion` rules.
- Screenshots (1440×900 and 390×844, Impeccable `shot`) — empty state renders
  as designed; mobile header pill was found wrapping badly and fixed after
  the first capture.
- Real-browser click-through (headless Chrome over CDP): sample workspace
  opens with summary, facts, deadlines, evidence, next steps and chat all
  present; evidence selection sets `aria-pressed`; a chat question gets the
  canned mock reply; uploading a `.txt` file shows the inline error alert.
  This caught one real bug — the object-URL cleanup effect was cancelling
  the loading timer, leaving the app stuck on the loading screen — fixed and
  re-verified.

## Not verified / limitations

- Uploading a real PDF/image through the picker was exercised only via the
  sample path and the invalid-file path in the browser test; the valid-file
  path shares the same code (validation unit tests cover the rules).
- PDF preview uses an `<iframe src="objectURL#page=1">`; behaviour varies by
  browser PDF viewer. The mock summary does not depend on it.
- `next lint` no longer exists in Next 16, so there is no lint script; add
  ESLint explicitly if wanted.

## Environment notes

- The outer folder `/Users/ny/Projects/cleari` is a separate empty git repo
  whose only content is this `CLEARI/` directory. The app's git history lives
  here, in `CLEARI/.git`.
- Impeccable was updated to v4.13.11 mid-task at the owner's request; its
  installer dropped hook files into this repo (`.gemini/`, `.github/hooks/`),
  which were removed — they are not part of the product.
- Node 26 / npm 11 on macOS.

## Next step

Milestone 2: pick the AI provider, add a real server-side analysis pipeline
behind `startMockAnalysis` in `components/Workspace.tsx`, and replace
`lib/mock-analysis.ts` + `mockChatReply` with grounded results. See
`TASKS.md`.
