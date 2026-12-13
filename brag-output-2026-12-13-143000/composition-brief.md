# Hyperframes Composition Brief: CLEARI

## Objective
Create a 175-second hackathon demo video for CLEARI demonstrating the document upload/analysis flow, evidence verification, epistemic labels, Action Map, three-layer trust pipeline, grounded chat, and honest limitations.

## Output
- Composition directory: `/Users/ny/Projects/cleari/brag-output-2026-12-13-143000/composition/`
- Rendered video: `/Users/ny/Projects/cleari/brag-output-2026-12-13-143000/brag.mp4`
- Format: landscape — 1920x1080
- Duration: 175 seconds

## Source Material
- Project root: `/Users/ny/Projects/cleari`
- Primary files read: `app/page.tsx`, `app/globals.css`, `components/Workspace.tsx`, `components/UploadZone.tsx`, `components/DocumentPreview.tsx`, `components/ChatPanel.tsx`, `lib/ai/gemini.ts`, `lib/ai/grounding.ts`, `lib/ai/schema.ts`, `README.md`
- Product name: CLEARI
- Tagline / strongest claim: "Understand any document, in plain language."
- Key UI or visual moment to recreate: Asymmetric hero vignette (doc card with floating tags), upload zone, result desk with fact tiles, evidence highlight flash, deadline timeline, Action Map progress bar, architecture overlay, chat panel, theme toggle
- Copy that must appear verbatim:
  - "Understand any document, in plain language."
  - "Stated in the document"
  - "Interpretation"
  - "Not stated in the document"
  - "Verified"
  - "Evidence-first. Honest about uncertainty."
  - "Free-tier AI may retain submissions — avoid uploading highly sensitive documents."
  - "Nothing is saved or sent anywhere — this is local preview state only."

## Creative Direction
- Tone preset: **polished**
- Creative direction: **quiet premium product film with architectural honesty**
- Interpretation: Fewer scenes, longer holds (8-25s each). Confidence through restraint. Typography: mixed case, light-to-medium weight, generous letter-spacing. Transitions: slow crossfade (0.6-0.8s). Voiceover: calm, precise, conversational — never reads visible text, only complements.
- Angle: Evidence-first document intelligence. Not a chatbot that guesses. Not a summarizer that hallucinates. CLEARI shows you the exact line every claim came from, runs deterministic quote verification against the model's own transcript, and demotes unsupported claims. The three-layer trust pipeline is the technical core.
- Hook: "You get a lease renewal. You have to act. But nobody reads these properly."
- Outro / punchline: CLEARI mark at full scale. Tagline: "Evidence-first. Honest about uncertainty."
- Avoid:
  - Generic SaaS language
  - Abstract filler visuals
  - Unrelated visual redesign
  - Claiming unverified features work live

## Visual Identity
- Background: #0c0b12 (dark canvas)
- Text: #f4f0e8 (ink), #b9b3c9 (ink-soft), #8a84a0 (ink-dim)
- Accent: #a78bfa (electric violet)
- Secondary accents: #ff8b78 (coral), #5eead4 (mint), #fcd34d (amber), #7dd3fc (sky)
- Display font: Fraunces (serif, weight 500/600, italic) — fallback: Georgia, serif
- Body font: Inter (sans-serif) — fallback: system-ui, sans-serif
- Visual references from the project:
  - Asymmetric hero vignette (CSS-only doc card with floating deadline/amount/lang tags)
  - Upload zone with dashed border and upload icon
  - Result desk grid: preview panel (left) + fact tiles/deadlines/amounts/evidence/chat (right)
  - Evidence highlight flash animation (violet background + ring pulse)
  - Status chips: mint (Stated), amber (Interpretation), coral (Not stated)
  - Action Map progress bar (mint→sky gradient)
  - Theme toggle (sun/moon icons)

## Storyboard
Use the storyboard in `/Users/ny/Projects/cleari/brag-output-2026-12-13-143000/brag-plan.md` as the creative contract.

Scene summary:
1. **Hook** — 3s — Black screen, text types out: "You get a lease renewal. You have to act. But nobody reads these properly."
2. **CLEARI Mark + Hero** — 6s — Brand mark scales in with violet glow. Hero title + subtitle fade up.
3. **Upload & Analysis** — 20s — Drag PDF → loading steps (3 ticks) → result desk lands (summary, facts, deadlines, amounts).
4. **Evidence Trace** — 18s — Click Evidence on fact → preview line flashes + scrolls → "Verified" chip. Repeat.
5. **Deadlines + Action Map** — 15s — Deadline timeline with chips. 4 checkboxes tick sequentially, progress bar animates 0→100%.
6. **Architecture Reveal** — 25s — Three layers stamp down: responseSchema (violet) → Zod (mint) → verifyQuotePresence→Demotion (coral). Status chips pop in.
7. **Grounded Chat (Sample Mode)** — 20s — Ask present Q → answer with mint chip + evidence buttons. Ask absent Q → answer with coral chip.
8. **Honest Limitations** — 18s — Theme toggle dark/light. Hindi toggle. Free-tier notice. No persistence text. Sample badge.
9. **Outro** — 5s — Brand mark full scale, violet glow breathes. Tagline fades in: "Evidence-first. Honest about uncertainty."

## Audio
- Audio role: warm bed with sparse professional accents
- Audio arc: Music fades in at hook, holds at -18dB under narration, ducks to -24dB during voiceover, swells to -15dB at architecture reveal (2:30-3:00), fades out under final logo
- Music: happy-beats-business-moves-vol-1-by-ende-dot-app.mp3 (copied to composition/assets/music/)
- Music treatment: Fade in 0:00 at -18dB. Hold. Duck to -24dB during voiceover. Swell -15dB at architecture reveal. Fade out 3:50-3:55.
- Music cue guidance: Bundled cue preset for vol-1 (tempo ~110 BPM). Strong cues at ~4.2s, 12.8s, 28.5s, 45.1s, 61.3s, 78.9s, 94.7s, 112.4s, 130.8s, 148.2s, 165.5s. Lock major scene transitions to nearest strong cue ±0.15s. Beat-grid for sequential reveals (loading steps, fact tiles, checklist items, status chips, evidence items).
- Audio-reactive treatment: subtle — use RMS to breathe violet accent glow on brand mark and section headers (0-5% opacity modulation). No waveform graphics.
- Audio-coupled moments:
  - Hook line: typing animation with subtle key ticks
  - File drop: soft "thock" on upload zone
  - Loading step ticks: soft pop per step (beat-grid)
  - Evidence flash: violet ring pulse + soft chime
  - Checkbox tick: crisp "thock"
  - Architecture layer stamps: paper-stamp sound per layer
  - Theme toggle: soft click
  - Final logo: low violet-hit resonance
- SFX selection guidance: sparse, motion-matched, professional restraint. Use lower high-frequency-risk sounds for repeated moments (checkbox ticks, evidence flashes). Prefer soft, rounded transients.
- SFX analysis guidance: Use skill's `sfx-analysis.md` during composition.
- Exact SFX choice: Hyperframes should choose filenames, timestamps, density, and volume based on the implemented animation.
- Audio files: music already copied to composition/assets/music/. Hyperframes will copy selected SFX to same tree.

## Hyperframes Instructions
Load the composition-building Hyperframes skills — `hyperframes` (composition contract + `data-*` timing, `references/format.md`; motion, eases and seek-safe keyframes in `references/motion.md`; look in `references/look.md`), `hyperframes-registry` (ready-made effects, transitions, titles), `media-use` (music, SFX, audio-reactive data), and `hyperframes-cli` (lint/check/render). /brag is its own workflow: skip the `hyperframes` storyline step: don't read `references/types/*` or `references/story.md`, don't propose storylines, and don't write a `SPEC.md`. The brag plan and composition brief replace them, including the LOOK line `references/look.md` asks for. Also skip its `usage`, `history`, `feedback` and REVIEW.md steps; `check` is brag's gate. Do not route into its generic launch-video workflow. Prefer native Hyperframes conventions over anything in `/brag`.

Requirements:
- Show at least one real UI, copy, or visual element from the source project.
- Keep all text readable in the final render.
- Keep the video within 170-178 seconds.
- Include the planned music/SFX layer.
- Treat `/brag` audio notes as guidance, not a fixed cue sheet. Choose SFX after the visual animation exists.
- Treat music cue metadata as optional timing hints. Hyperframes decides exact animation timing and should ignore cues that hurt readability, scene pacing, or the product story.
- Major reveals may move toward nearby strong cues within about 0.15s. Smaller entrances may align to nearby beat points within about 0.10s. Use only 1-3 strong cue locks in a 175s video unless the edit clearly benefits from more.
- Use SFX to support motion and interaction: card sounds for card-like reveals, short announcement cues for major payoffs, key/click sounds for text or user actions, and restraint when the edit is already busy.
- Honor planned music treatment such as fade-outs, ducking, beat-aligned reveals, or letting a final SFX ring over the music, using the best Hyperframes-supported implementation.
- When music is present and the treatment is not `none`, consider Hyperframes audio-reactive workflow: extract audio data and use RMS/frequency bands for subtle, brand-specific motion. Good targets are glow, depth, background warmth, card presence, title emphasis, or other existing visual elements. Avoid waveform/equalizer visuals, musical-note graphics, generic particle systems, strobing, or heavy pulsing.
- Use local assets for audio and any required runtime/media dependencies when possible.
- Run `hyperframes check` before render — it is brag's single gate.
- Keep creation and rendering local. Remote or publishing workflows require a separate explicit user request.

## Voiceover
Voiceover is enabled. Narration script is in `/Users/ny/Projects/cleari/brag-output-2026-12-13-143000/brag-plan.md` under the Voiceover script section. Generate via Kokoro (af_heart) to `/Users/ny/Projects/cleari/brag-output-2026-12-13-143000/composition/assets/voiceover.wav`. Wire into composition on its own track. Music ducks to 0.12–0.15 for the duration of the voiceover, then returns to its normal level.