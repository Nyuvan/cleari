# Handoff

## Where things stand

M1 is built, verified, and committed in this repo (canonical root:
`~/Projects/cleari`). Run it with `npm install && npm run dev`. There is **no AI provider, no backend, and no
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

## M1.5 acceptance (repository cleanup + final verification)

- **One canonical repo:** `~/Projects/cleari`. The inner `CLEARI/` repo's
  `.git` was moved to the root after verifying the outer repo held nothing
  valuable (0 commits, 0 tracked files, no remotes/stash/reflog). History
  preserved intact: `c47254f` Initial commit → `b4835d2` Milestone 1 →
  M1.5 docs commit. A pre-move bundle was verified and kept outside the repo.
  Working tree clean; 23 tracked files; `.next/`, `node_modules/`,
  `next-env.d.ts`, `tsbuildinfo` remain ignored. No `.env`/secret files exist.
- **GitHub:** not connected — confirmed with the owner to skip for now. No
  `gh` CLI installed, no remote configured. To connect later:
  `git remote add origin <url> && git push -u origin main`.
- **Browser acceptance (headless Chrome, real file input, 15/15 checks):**
  invalid `.txt` → type error; 11 MB file → 10 MB error; valid 3-page PDF →
  loading state → done state with PDF preview iframe and mock banner;
  evidence click sets `aria-pressed` and highlights the line; checklist
  tick updates to "1 of 4 done"; chat suggestion returns the canned mock
  reply; valid PNG → done state with the image actually rendering
  (`naturalWidth > 0`); 390px mobile layout has no horizontal overflow.
- `npm test` 5/5, `npm run typecheck` clean, `npm run build` succeeds —
  all re-run from the canonical root after the move.

## Not verified / limitations
- PDF preview uses an `<iframe src="objectURL#page=1">`; behaviour varies by
  browser PDF viewer. The mock summary does not depend on it.
- `next lint` no longer exists in Next 16, so there is no lint script; add
  ESLint explicitly if wanted.

## Environment notes

- There is now exactly one git repo: `~/Projects/cleari/.git` (moved from the
  former inner `CLEARI/.git` during M1.5; the `CLEARI/` subdirectory no
  longer exists).
- Impeccable was updated to v4.13.11 mid-task at the owner's request; its
  installer dropped hook files into this repo (`.gemini/`, `.github/hooks/`),
  which were removed — they are not part of the product.
- Node 26 / npm 11 on macOS.

## Next step

Milestone 2: pick the AI provider, add a real server-side analysis pipeline
behind `startMockAnalysis` in `components/Workspace.tsx`, and replace
`lib/mock-analysis.ts` + `mockChatReply` with grounded results. See
`TASKS.md`.
