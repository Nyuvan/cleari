# Decisions

## Milestone 1

- **App lives in the inner `CLEARI/` repo.** The workspace root
  (`/Users/ny/Projects/cleari`) contained a nested `CLEARI/` git repo with the
  only existing commit (`.gitattributes`). Building there preserves it and
  avoids a nested-repo-in-repo problem in the outer repo.
- **No pre-existing project docs were found.** `AGENTS.md`, `ARCHITECTURE.md`,
  `DECISIONS.md`, `TASKS.md`, and `HANDOFF.md` did not exist in either repo;
  they are created fresh by this milestone (the `AGENTS.md` content is folded
  into the README + HANDOFF until the owner splits it out).
- **Hand-written scaffold instead of `create-next-app`.** Explicit minimal
  files (`package.json`, tsconfig, postcss, next.config) + `npm install`
  give the same Next.js 16 / React 19 / Tailwind v4 App Router setup without
  starter boilerplate that M1 would immediately delete.
- **No upload endpoint, no fake backend.** Files are previewed from local
  object URLs and explicitly never sent anywhere. The "analysis" is a timed
  mock state labelled as such on screen.
- **Mock data is typed sample content** (`lib/mock-analysis.ts`), shaped like
  the real planned response so Milestone 2 can swap the source, not the UI.
- **Chat is canned keyword matching**, labelled mock in the UI and in code.
  It does not read the uploaded file.
- **CSS-first motion, zero animation dependencies.** Ease-out token,
  `:active` press feedback, staggered rise entrances, evidence flash —
  all compositor-friendly, all disabled/reduced under `prefers-reduced-motion`.
- **Design skills applied:** Hallmark floor (tokens-only colour/font,
  focus-visible, no `transition: all`, no invented metrics), Impeccable
  craft floor (contrast, states, browser surfaces, no eyebrow labels),
  Apple Design (system-type discipline, translucent-free restraint, press
  response, reduced-motion cross-fades), Emil Kowalski (custom ease-out,
  sub-300 ms UI motion, scale-on-press). Awwwards was consulted for
  restrained typography-led minimalism; Context7 supplied current Next.js
  App Router docs. The Ponytail plugin (`@dietrichgebert/ponytail` 5.3.3) is
  prompt-level only — it adds no commands or runtime behaviour.
