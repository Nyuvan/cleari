# Brag Plan: CLEARI

## What is this app?
CLEARI is an AI-powered document intelligence workspace: upload a PDF or photo of a lease, contract, bill, or notice, and get a plain-language summary, key facts, deadlines, amounts, obligations — each claim tied to a quoted line from your document with a verified status chip. It includes a grounded chat that answers only from your document, and an Action Map checklist.

## The angle
**Evidence-first document intelligence.** Not a chatbot that guesses. Not a summarizer that hallucinates. CLEARI shows you the exact line every claim came from, runs deterministic quote verification against the model's own transcript, and demotes unsupported claims from "Stated in the document" to "Interpretation" — or forces "Not stated in the document" when the answer is absent. The three-layer trust pipeline (Gemini responseSchema → Zod validation → deterministic quote verification with demotion) is the technical core. The demo proves this works on a real document, then explains the architecture honestly, including what's live-verified and what's quota-gated.

## Hook (first 2-3 seconds)
Dark screen. A single line of text types out: **"You get a lease renewal. You have to act. But nobody reads these properly."** Then the CLEARI mark slams in with a violet glow.

## Key moments (the middle)
1. **Upload & Analysis** — Real 3-page PDF drops, loading steps tick, result desk lands with summary, facts, deadlines, amounts, obligations, each with status chips (mint/amber/coral)
2. **Evidence Trace** — Click "Evidence" on a fact → preview line flashes and scrolls into view with page number, "Verified" chip appears — deterministic substring check against extracted text
3. **Deadlines + Action Map** — Timeline of dates with status chips; checklist with progress bar, local-only state
4. **Architecture Reveal** — 15-second motion overlay: three layers stamping down (responseSchema → Zod → verifyQuotePresence → demotion), showing the epistemic contract
5. **Grounded Chat (Sample Mode)** — Ask present question → answer with status chip + evidence buttons; ask absent question → "Not stated in the document" with coral chip — same pipeline
6. **Honest Limitations** — Dark/light toggle, Hindi wired but quota-gated, Free-tier notice, no persistence

## Outro / punchline
CLEARI mark at full scale. Tagline: **"Evidence-first. Honest about uncertainty."** No URL. No CTA. Just the mark.

## User flow worth showing
Upload real PDF → loading steps → result desk → click evidence → highlight in preview → deadlines → Action Map → chat (sample) → limitations. This is the working app flow, not the landing page.

## Tone
- Preset: **polished**
- Creative direction: **quiet premium product film with architectural honesty**
- Interpretation: Fewer scenes, longer holds (8-25s each). Confidence through restraint. Typography: mixed case, light-to-medium weight, generous letter-spacing. Transitions: slow crossfade (0.6-0.8s). Voiceover: calm, precise, conversational — never reads visible text, only complements.

## Format: landscape — 1920x1080
## Duration: 175 seconds (target 170-178s)

## Visual identity (from the project)
- Background: #0c0b12 (dark canvas)
- Accent: #a78bfa (electric violet)
- Secondary accents: #ff8b78 (coral), #5eead4 (mint), #fcd34d (amber), #7dd3fc (sky)
- Text: #f4f0e8 (ink), #b9b3c9 (ink-soft), #8a84a0 (ink-dim)
- Display font: Fraunces (serif, weight 500/600, italic)
- Body font: Inter (sans-serif)
- Strongest visual element: The asymmetric hero vignette (CSS-only doc card with floating tags) and the evidence highlight flash animation

## Share copy (draft)
CLEARI: upload a document, get every claim traced to a quoted line. Three-layer verification (responseSchema → Zod → deterministic quote check) demotes unsupported facts. Grounded chat, Action Map, dark/light, Hindi wired. Free-tier notice included. No persistence, no hallucinations — just evidence.

## Audio direction
- Role: **warm bed with sparse professional accents** — music supports, never leads
- Music: **happy-beats-business-moves-vol-1-by-ende-dot-app.mp3** (tempo ~110 BPM, steady groove)
- Music treatment: Fade in at 0:00 (-18dB), hold under narration, duck to -24dB during voiceover, swell at architecture reveal (2:30-3:00), fade out under final logo
- Music cue guidance: Use bundled cue preset for vol-1. Strong cues at ~4.2s, 12.8s, 28.5s, 45.1s, 61.3s, 78.9s, 94.7s, 112.4s, 130.8s, 148.2s, 165.5s. Lock major scene transitions to nearest strong cue ±0.15s. Beat-grid for sequential reveals (status chips, checklist items, evidence items).
- Audio-reactive treatment: **subtle** — use RMS to breathe the violet accent glow on the brand mark and section headers (0-5% opacity modulation). No waveform graphics.
- SFX posture: **sparse, motion-matched, professional restraint**
- Audio-coupled moments:
  - Hook line: subtle keyboard ticks as text types
  - File drop: soft "thock" on upload zone
  - Loading step ticks: soft pop per step
  - Evidence flash: violet ring pulse + soft chime
  - Checkbox tick: crisp "thock"
  - Architecture layer stamps: paper-stamp sound per layer
  - Theme toggle: soft click
  - Final logo: low violet-hit resonance
- Restraint rule: Music never louder than -18dB under narration. SFX never compete with voice. No audio on text-heavy holds.

## Storyboard

### Scene 1 — Hook — 3s
**Screen:** Black. Text types out character-by-character: "You get a lease renewal. You have to act. But nobody reads these properly."
**Text:** Hook line only.
**Product material:** None (pure narrative).
**Sequential/interaction:** Yes — text types out with keyboard ticks.
**Audio intent:** Tension, intimacy. Music fades in under the last word.
**Audio-coupled idea:** Typing animation with subtle key ticks.
**Music:** Fade in from 0:00 at -18dB.
**Transition:** Slow crossfade (0.8s) → Scene 2

### Scene 2 — CLEARI Mark + Hero — 6s
**Screen:** CLEARI brand mark (doc icon, violet gradient) scales in with glow. Hero title: "Understand any document, *in plain language.*" Subtitle: "Upload a PDF or photo. Get facts, dates, next steps — each tied to the exact line."
**Text:** Hero title + subtitle.
**Product material:** Hero section from deployed app (recreated).
**Sequential/interaction:** Mark scales in → title fades up → subtitle fades up.
**Audio intent:** Warm arrival. Music settles into groove.
**Audio-coupled idea:** Mark glow pulses once on nearest beat.
**Music:** Hold at -18dB.
**Transition:** Slow crossfade (0.8s) → Scene 3

### Scene 3 — Upload & Analysis — 20s
**Screen:** Workspace section. Language toggle (English active). Drag PDF onto upload zone → file name appears → loading card with 3 steps ticking (Reading layout → Picking facts → Linking evidence) → result desk lands with summary, fact tiles, deadline timeline, amounts panel.
**Text:** "Analysis ready · AI analysis · English" meta line. Summary paragraph. Fact labels/values with status chips.
**Product material:** Actual upload → loading → result flow from deployed app.
**Sequential/interaction:** File drop (thock) → 3 loading steps pop sequentially (pop each) → result sections stagger in (summary → facts → deadlines → amounts).
**Audio intent:** Process momentum. Each step completion feels earned.
**Audio-coupled idea:** Beat-grid for 3 loading steps (snap to consecutive beats). Fact tiles arrive on beat-grid.
**Music:** Hold at -18dB, duck to -24dB when narration describes pipeline.
**Transition:** Slow crossfade (0.8s) → Scene 4

### Scene 4 — Evidence Trace — 18s
**Screen:** Click "Evidence" on first fact (Rent). Evidence library opens. Click first evidence item → preview line flashes violet, scrolls into center, "Verified" chip appears. Click second evidence → same behavior.
**Text:** "Evidence references · 6 quotes" header. Evidence quote text. "Verified" chip.
**Product material:** Evidence click → highlight + scroll from deployed app.
**Sequential/interaction:** Cursor clicks Evidence button → evidence list → click item → preview flash + scroll (0.6s) → chip appears.
**Audio intent:** Precision. The "aha" moment.
**Audio-coupled idea:** Violet ring pulse + soft chime on flash. Chip appears with paper-stamp sound.
**Music:** Hold at -18dB.
**Transition:** Slow crossfade (0.8s) → Scene 5

### Scene 5 — Deadlines + Action Map — 15s
**Screen:** Deadlines panel with 3 dates, each with status chip. Action Map: 4 checklist items, progress bar at 0% → tick first → 25% → tick second → 50% → tick third → 75% → tick fourth → 100%. "Nothing is saved or sent anywhere" note.
**Text:** Deadline labels/dates with chips. Checklist items. Progress bar percentage.
**Product material:** Deadlines + Action Map from deployed app.
**Sequential/interaction:** 4 checkboxes tick sequentially (beat-grid), progress bar animates smoothly per tick.
**Audio intent:** Completion satisfaction. Local-only honesty.
**Audio-coupled idea:** Crisp "thock" per checkbox. Progress bar whoosh.
**Music:** Hold at -18dB.
**Transition:** Slow crossfade (0.8s) → Scene 6

### Scene 6 — Architecture Reveal — 25s
**Screen:** Full-screen motion overlay (clean, editorial). Three layers stamp down sequentially with paper texture:
1. **Layer 1 — responseSchema** (violet): "Gemini responseSchema forces JSON shape at generation"
2. **Layer 2 — Zod** (mint): "Zod re-validates server-side — schema-invalid = safe error"
3. **Layer 3 — verifyQuotePresence → Demotion** (coral): "Normalized substring match against extractedFullText. No verified evidence? document_fact → demoted to interpretation. Absent info? Must return not_in_document."
Epistemic status chips animate in: mint (Stated), amber (Interpretation), coral (Not stated).
**Text:** Layer labels + descriptions. Three status chips.
**Product material:** Architecture diagram — recreated from code (lib/ai/gemini.ts, lib/ai/grounding.ts, lib/ai/schema.ts).
**Sequential/interaction:** Each layer stamps in (0.8s apart) → description types out → status chips pop in at end.
**Audio intent:** Intellectual clarity. The "why it works" moment.
**Audio-coupled idea:** Paper-stamp sound per layer. Status chips pop on beat-grid.
**Music:** Swell to -15dB at layer 1, hold -15dB through layer 3, return to -18dB.
**Transition:** Slow crossfade (0.8s) → Scene 7

### Scene 7 — Grounded Chat (Sample Mode) — 20s
**Screen:** Chat panel. "Grounded chat · Answers from this document" badge. Type: "What's the rent and when does it change?" → Answer appears with "Stated in the document" mint chip + evidence buttons. Click evidence → preview highlights. Type: "What's the parking fee?" → Answer: "Not stated in the document" with coral chip.
**Text:** Questions and answers. Status chips. Evidence buttons.
**Product material:** Sample workspace chat (explicitly labelled mock) from deployed app.
**Sequential/interaction:** Text types in input → Ask button → answer arrives with typing effect → chips appear → evidence buttons → second question types → answer with coral chip.
**Audio intent:** Demonstration of the same pipeline. Honest about sample mode.
**Audio-coupled idea:** Typing ticks on input. Answer types out with subtle key sounds. Chip sounds as before.
**Music:** Hold at -18dB, duck to -24dB under narration.
**Transition:** Slow crossfade (0.8s) → Scene 8

### Scene 8 — Honest Limitations — 18s
**Screen:** Quick cuts: Theme toggle (dark→light→dark). Hindi toggle (shows "हिंदी · Hindi" chip). Free-tier notice banner. "No database, no auth, no persistence" text. Sample workspace badge.
**Text:** "Hindi wired — quota-gated today" "Free-tier: Google may retain submissions" "No persistence"
**Product material:** Theme toggle, language toggle, privacy notice, sample badge from deployed app.
**Sequential/interaction:** Theme toggle click → light→dark. Language toggle tap. Notice text holds.
**Audio intent:** Transparency. Trust through honesty.
**Audio-coupled idea:** Soft click on toggles. Notice text holds in silence (music ducks).
**Music:** Fade to -24dB under narration, then fade out by 3:50.
**Transition:** Slow crossfade (1.0s) → Scene 9

### Scene 9 — Outro — 5s
**Screen:** CLEARI brand mark at full scale, centered. Violet glow breathes once. Tagline fades in: "Evidence-first. Honest about uncertainty."
**Text:** Tagline only.
**Product material:** Brand mark from app.
**Sequential/interaction:** Mark scales in → glow breathes → tagline fades up.
**Audio intent:** Final resonance. Quiet confidence.
**Audio-coupled idea:** Low violet-hit resonance on mark. Tagline fade silent.
**Music:** Fade out completely by 2:55. Silence on tagline.
**Transition:** Cut to black.

## Music mood for this video: steady, professional, warm groove
## Audio summary: Warm business groove bed at -18dB, ducked to -24dB under narration. Three-layer architecture swell at -15dB. Sparse SFX: keyboard ticks on typing, thock on drops/checks, paper-stamp on layers, chime on evidence flash, click on toggles, low resonance on final mark. Music fades out before tagline. Audio-reactive subtle violet glow on brand mark.

## Voiceover script
(See separate section below — full narration script for 175s)

## Voiceover script
You get a lease renewal. You have to act. But nobody reads these properly.

CLEARI turns one upload into a summary, the facts that matter, and a checklist — each claim tied to the exact line it came from. English or Hindi. PDF or photo. Ten megabytes max.

File goes to our server. Gemini analyses it. But we don't trust the model — we verify it. Three layers: API schema, Zod validation, then deterministic quote checking against the model's own transcript. Unverified facts get demoted.

Summary. Key facts. Deadlines. Amounts. Obligations. Every claim carries a status: Stated in the document, Interpretation, or Not stated.

Watch: Evidence. The quoted line flashes in the preview, page number shown. The Verified chip means our normalised substring check passed against the extracted text. No hallucinated citations.

Every quote in one place. Click any — same highlight, same scroll. Page numbers are 1-based from the model; we check they're at least 1.

Deadlines extracted with status chips. Action Map — tick steps, progress bar updates. Nothing is saved or sent anywhere — this is local preview state only.

Here's why it doesn't hallucinate. Layer 1: Gemini responseSchema forces JSON shape. Layer 2: Zod re-validates server-side — schema-invalid means safe error. Layer 3: verifyQuotePresence — case-folded, punctuation-stripped substring match against the model's transcript. No verified evidence? document_fact gets demoted to interpretation. Absent info? The model must return not_in_document — it cannot omit it.

Chat is stateless: we send the extracted text plus known evidence, not the file. Answer cites quotes, reuses evidence IDs, status chip shows certainty. Ask something absent…

Parking fee? Not in the document. Coral chip = Not stated. We'd rather say "not stated" than invent a number. Same grounding pipeline as analysis.

Provider rate-limited? Sample workspace — fully local, clearly labelled mock. Canned chat, evidence highlight, checklist — works offline. Your demo never dies.

Dark-first, light equally tuned. Hindi wired — quota-gated today. Free-tier notice: Google may retain submissions. No database, no auth, no persistence. CLEARI: evidence-first, honest about uncertainty.