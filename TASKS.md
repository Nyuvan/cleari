# Tasks

## Milestone 1 — Foundation and product experience ✅ (this build)

- [x] Next.js App Router + TypeScript + Tailwind CSS via npm (Next 16, React 19, Tailwind 4)
- [x] Responsive CLEARI interface (paper-and-ink editorial workspace)
- [x] PDF/image upload with validation and clear feedback (type allow-list, non-empty, 10 MB)
- [x] Mock analysis workspace: preview, plain-language summary, key facts, deadlines,
      evidence references, next-step checklist, document-grounded (mock) chat
- [x] Mock data clearly distinguished from real AI results (banners, labels, copy)
- [x] Loading, empty, success, and error states
- [x] Accessible interactions (skip link, focus-visible, aria-live/alert, labelled controls)
      and reduced-motion support
- [x] CSS-first animation; no animation dependencies
- [x] Verification: unit tests (5/5), typecheck, production build, HTTP 200 smoke test,
      desktop + mobile screenshots of the empty state

## Milestone 1.5 — Repository cleanup and final acceptance ✅

- [x] Inspected both repos (outer: 0 commits/0 tracked; inner: clean, 2 commits)
- [x] One canonical repo at `~/Projects/cleari`; M1 history preserved
      (`c47254f` → `b4835d2` → M1.5 docs commit); backup bundle verified pre-move
- [x] Redundant outer `.git` removed only after verification (nothing valuable)
- [x] App runs from the canonical root (`npm test` 5/5, typecheck, build)
- [x] Browser acceptance 15/15: valid 3-page PDF, valid PNG, invalid type,
      oversized file, loading/success/error states, evidence navigation,
      checklist, chat, desktop + mobile layouts
- [x] GitHub: deferred by owner decision — no remote configured (see HANDOFF.md)

## Milestone 2 — Real AI analysis (next)

- [ ] Choose AI/document-understanding provider; add secrets handling (`.env.local`, never committed)
- [ ] Server-side upload endpoint with the same validation enforced server-side
- [ ] Real extraction: summary, facts, deadlines, evidence with page/line grounding
- [ ] Grounded chat against the uploaded document's extracted text
- [ ] Storage, privacy/retention policy, and error handling for provider failures

## Later

- [ ] Accounts/history, multiple documents, export/share
- [ ] AGENTS.md split out from README/HANDOFF if the owner wants it as a separate file
