# Reels That Keep People Watching Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Faster, hook-first reels with animated explainer scenes, a product scene that rebuilds the real Refattura app, and a `pipeline check` that blocks a post until it meets the rules.

**Architecture:** The voice is tightened right after alignment, so every later step (lip sync, mascot plan, sound, render) works in tight time. A beat may carry one typed `scene`; the planner treats each scene's box as an obstacle and the Reel draws the scene layer between the paper backdrop and the headline. `pipeline check` reads the post files (and the render when fresh) and reports errors and warnings; `pipeline ready` moves the post to `ready-for-review` only without errors.

**Tech Stack:** TypeScript 5.9 strict, Zod 4, Remotion 4.0.544, ffmpeg and whisper.cpp from `tools/`, Gemini TTS, tsx CLI, pnpm.

**Spec:** `docs/superpowers/specs/2026-11-23-retention-reels-design.md` (approved 2026-11-23). Read it before any task.

**Status:** executed on 2026-11-23, all 14 tasks, then a whole-branch review and its fixes. Tasks 10 and 11 were later replaced by the vertical app cards (spec section 4, D-038). Record of every decision: `2026-11-23-retention-reels-log.md`.

## Global Constraints

- Repo text in English; published text (script, captions, UI copy of the product scene) in Italian. Never the em dash (U+2014): the pre-commit guard blocks it.
- No Claude/Anthropic references and no `Co-Authored-By` in commits or branches. Small commits, conventional prefixes, branch `feat/retention-reels`.
- Testing per CLAUDE.md: no test framework, no TDD scaffolding. Every task verifies with `pnpm typecheck`, CLI runs on the TD17 post (`2026-11-24-td17-servizi-esteri`) and real renders or extracted frames (`--scale 0.5` for checks).
- Determinism: every random choice through `seededRandom(postId, ...)`.
- Colors only from `@reelkit/brand` tokens (the app tokens too, in their own set); motion on twos in the cut-paper parts; the app UI inside its window moves smoothly like the real app.
- Safe zone 1080x1920: top 250, bottom 480, left 64, right 150. Kicker y 418, headline from y 480, mascot roll top about y 1172, feet y 1634.
- Pace values: voice 25 to 45 s; at least 3.4 spoken words per second; first word by 300 ms; hook beat at most 12 words; pauses cut to 180 ms after `. ? !`, 120 ms after `, ; :`, 100 ms elsewhere, leading silence 100 ms; speed-up at most 1.10 and only on request (`--tempo`); no stretch over 3000 ms of voice without a visual event.
- Scenes: compact headline 76 px, at most 3 lines, while a beat has a scene; scene beats 4 to 9 words (warning above); app scene window about y 560 to 1160 with a karaoke line of 2 to 4 words above it; body text in the app at least 28 px on the 1080 frame.
- Delivery copy: Refattura creates the autofattura on Fatture in Cloud, which sends it to the SdI; never "Refattura la manda allo SdI".
- Placeholder data: fictitious buyer with a P.IVA that fails the checksum; suppliers only from Refattura's "needs autofattura" guides; never AWS, Google Workspace, Microsoft.
- The Refattura repository is read-only: running it locally must leave `git status` there clean.

## Review Focus

- A post folder from before this plan (TD17 has `voice.wav` and no `voice.raw.wav`): `align` must adopt `voice.wav` as the raw voice once and stay idempotent on every re-run (same `voice.wav`, same `words.json`). Pinned in Task 2.
- A pause that ends exactly where a mascot stretch is later inserted: tightening and stretching must compose (tight voice first, stretch on top), audio and captions must still end together. Pinned in Task 2 (verification on the rendered TD17).
- A scene whose `at` word is the elided form ("l'autofattura") or whose `until` points at an earlier beat: the schema must accept the first and reject the second with the beat id in the message. Pinned in Task 5.
- `pipeline ready` on a post whose render is older than `mouth.json` or `sound.json`: must refuse with the stale file named, never move the status. Pinned in Task 3.
- Style rules on Italian text with accented words ("non è X: è Y", "perché"): the ported rules must use the accent-aware word boundary of Redo's `ai-style.ts`, or they miss exactly the formula contrasts. Pinned in Task 3.

---

## File Structure

| File                                                                    | Responsibility                                                                         |
| ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `packages/schema/src/script.ts`                                         | `Post.goal`, `Script.payoff`, `Beat.scene` and their validation                        |
| `packages/schema/src/scene.ts` (new)                                    | `Scene` union (counter, notification, choice, calendar, stamp, strike, invoice, app)   |
| `packages/schema/src/timeline.ts`                                       | `TimelineBeat.scene` with resolved `atMs` and `untilMs`                                |
| `packages/schema/src/suppliers.ts` (new)                                | Suppliers that need an autofattura, copied from Refattura's guides, with the copy date |
| `packages/pipeline/src/audio/tighten.ts` (new)                          | Pause cuts from an alignment, the cut voice, the shifted alignment                     |
| `packages/pipeline/src/post/post.ts`, `src/cli.ts`                      | `tts` writes `voice.raw.wav`; `align` tightens; `check`, `ready` commands              |
| `packages/pipeline/src/tts/voice.ts`                                    | Faster house style prompt                                                              |
| `packages/pipeline/src/check/style.ts` (new)                            | Italian style signals ported from Redo `ai-style.ts`, with the reel exceptions         |
| `packages/pipeline/src/check/check.ts` (new)                            | `checkPost`: every error and warning of spec section 6                                 |
| `packages/pipeline/src/check/render.ts` (new)                           | Loudness and return transcription of `out/reel.mp4`                                    |
| `packages/brand/src/stage.ts` (new)                                     | Stage, compact headline and app window geometry; `sceneBox`                            |
| `packages/brand/src/app.ts` (new)                                       | `refatturaApp` tokens copied from Refattura `DESIGN.md` and `globals.css`              |
| `packages/pipeline/src/mascot/plan.ts`                                  | Scene obstacles, gaze `card`, `point` at the card, `upload` gag, side step             |
| `packages/pipeline/src/audio/sound.ts`, `audio/library.ts`              | Scene SFX, new `tick` tag                                                              |
| `packages/video/src/scenes/kit/*.tsx` (new)                             | One component per inline scene kind, plus `SceneLayer.tsx`                             |
| `packages/video/src/app-ui/*` (new)                                     | Rebuilt Refattura screens, `data.ts`, `AppScene.tsx` with window and camera            |
| `packages/video/src/components/RevealText.tsx`, `compositions/Reel.tsx` | Compact headline, karaoke line, scene layer                                            |
| `packages/video/src/lab/ScenesLab.tsx` (new)                            | `render:scenes` stills and short reel                                                  |
| `guidelines/generation.md`, `docs/decisions.md`, `CLAUDE.md`            | Rules, D-038, commands                                                                 |

---

## Block 1: rules and pace

### Task 1: Post goal and payoff in the schema

**Files:**

- Modify: `packages/schema/src/script.ts`
- Modify: `content/posts/2026-11-24-td17-servizi-esteri/post.json`

**Interfaces:**

- Produces: `Post.goal: 'signup' | 'inform'` (required); `Script.payoff?: string` (a beat id).

- [ ] **Step 1: Add `goal: z.enum(['signup', 'inform'])` to `Post` and `payoff: z.string().optional()` to `Script`**

The `Script` refinement adds: `payoff` must be the id of an existing beat that is neither the first nor the last beat (message `payoff "<id>" must be a beat between the hook and the CTA`).

- [ ] **Step 2: Set `"goal": "signup"` in the TD17 `post.json`**

- [ ] **Step 3: Verify**

Run: `pnpm typecheck` then `pnpm pipeline mascot 2026-11-24-td17-servizi-esteri`
Expected: typecheck clean; the mascot command still writes the plan (the post parses with the new field).

- [ ] **Step 4: Commit** `feat(schema): post goal and the payoff of the hook`

### Task 2: Raw voice, pause tightening and the faster style prompt

**Files:**

- Create: `packages/pipeline/src/audio/tighten.ts`
- Modify: `packages/pipeline/src/post/post.ts`, `packages/pipeline/src/cli.ts`, `packages/pipeline/src/tts/voice.ts`

**Interfaces:**

- Consumes: `AlignReport` (`align/align.ts`), `wavInfo` (`tts/types.ts`), the ffmpeg cut pattern of `audio/stretch.ts`.
- Produces:
  - `interface Cut { atMs: number; removeMs: number }` (raw time, `atMs` in the middle of a pause)
  - `tightenCuts(report: AlignReport): Cut[]`
  - `cutVoice(input: string, output: string, cuts: readonly Cut[], tempo?: number): { durationMs: number }`
  - `shiftByCuts(report: AlignReport, cuts: readonly Cut[], tempo?: number): AlignReport`
  - `postPaths(id).rawVoice` = `voice.raw.wav`; `alignPost(id, model, opts?: { tempo?: number })`

- [ ] **Step 1: Implement `tightenCuts`**

For each pause in `report.pauses` between two words: the target is 180 ms when the screen unit ending at the pause start ends with `.`, `?` or `!`, 120 ms with `,`, `;` or `:`, 100 ms otherwise; a cut removes `duration - target` centered in the pause, only when positive. A leading silence longer than 100 ms before the first word is cut too. Values are the Global Constraints'.

- [ ] **Step 2: Implement `cutVoice` and `shiftByCuts`**

`cutVoice` keeps the segments between cuts (the `atrim` and `concat` graph of `stretchVoice`, without inserted silence) and, when `tempo` is given and not 1, appends `atempo=<tempo>` (refuse a tempo outside 1 to 1.10). `shiftByCuts` maps every time `t` to `(t - removed before t) / tempo` for words, screen units, pauses and `durationMs`.

- [ ] **Step 3: Wire the posts**

`ttsPost` writes `voice.raw.wav`. `alignPost` adopts an existing `voice.wav` as `voice.raw.wav` when the raw file is missing, aligns the raw voice, writes the tight `voice.wav` and the shifted `words.json`. The alignment report gets `inputs` (sha256 of `voice.raw.wav` and `script.json`, first 16 hex) for the freshness check of Task 3. CLI: `align <id> [--tempo 1.05]`.

- [ ] **Step 4: Faster house style**

Read the current Gemini TTS documentation on controlling pace through the style prompt (Google developer docs MCP) and rewrite `VOICE_STYLE` for a brisk, energetic creator pace, keeping "friendly, lightly ironic". No new request in this task: the new prompt is heard first in Task 14.

- [ ] **Step 5: Verify on TD17**

Run: `pnpm pipeline align 2026-11-24-td17-servizi-esteri`, then again the same command.
Expected: `voice.raw.wav` created once; the printed duration drops from 25.2 s to about 23 s; no inner pause in `words.json` longer than 180 ms; the second run gives byte-identical `voice.wav` and `words.json` (`git hash-object` on both before and after).

Run: `pnpm pipeline lipsync …`, `mascot …`, `sound …`, `render … --scale 0.5`, then extract the last frames.
Expected: voice, captions and closing end together; listen to three cut points for clicks.

- [ ] **Step 6: Commit** `feat(pipeline): raw voice and pause tightening before alignment` (code) and `feat(content): TD17 on the tightened voice` (post files).

### Task 3: `pipeline check` and `pipeline ready` (text and timing)

**Files:**

- Create: `packages/pipeline/src/check/style.ts`, `packages/pipeline/src/check/check.ts`, `packages/schema/src/suppliers.ts`
- Modify: `packages/pipeline/src/cli.ts`, `packages/pipeline/src/post/post.ts`, `packages/schema/src/index.ts`

**Interfaces:**

- Consumes: `Post`, `Script`, `MascotPlan`, `MouthTrack`, `AlignReport`, fingerprint helpers of `post.ts`.
- Produces:
  - `interface Finding { level: 'error' | 'warning'; code: string; message: string; beat?: string }`
  - `interface StyleHit { rule: StyleRule; text: string; where: string }`, `type StyleRule = 'contrast' | 'stock' | 'intensifier' | 'lexicon' | 'connective' | 'colon' | 'punch' | 'triad' | 'question' | 'uniform'`
  - `styleHits(blocks: Array<{ where: string; text: string }>): StyleHit[]`
  - `checkPost(id: string): Promise<Finding[]>` (render findings are added in Task 13)
  - `visualEvents(plan: MascotPlan, timeline: ReelTimeline): number[]` (ms, sorted; Task 8 adds scenes)
  - `SUPPLIERS_NEEDING_AUTOFATTURA: { copied: string; names: string[] }`

- [ ] **Step 1: Port the Italian style rules**

Copy the `it` rules of `redergo-hub/apps/api/src/modules/content/checks/ai-style.ts` (read-only source) with the accent-aware `BOUNDARY`. Reel exceptions: the A or B question at the last beats is not `question`; sentences with a digit or ending the CTA are not `punch`. Errors: `contrast`, `stock`, `intensifier`; the rest warnings. Hype words of D-035 are an extra error rule `hype`.

Verify: `pnpm exec tsx -e "import {styleHits} from './packages/pipeline/src/check/style.ts'; console.log(styleHits([{where:'t',text:'Non è un costo: è un investimento. Vale la pena, davvero.'}]).map(h=>h.rule))"`
Expected: `[ 'contrast', 'stock', 'intensifier' ]`.

- [ ] **Step 2: Copy the supplier list**

From `refattura/src/content/suppliers/index.ts`, the names whose guide says an autofattura is needed, with `copied: '<date of the copy>'` and the Refattura commit hash in a comment.

- [ ] **Step 3: Implement `checkPost`**

Every text and timing error and warning of spec section 6 with the Global Constraints' values, codes in kebab case (`em-dash`, `style-contrast`, `voice-length`, `pace`, `first-word`, `hook-words`, `long-pause`, `static-stretch`, `signup-no-app`, `cta`, `stale-<file>`, `sources`, `supplier`, `caption-first-line`, `caption-question`, `scene-words`). `pace` = spoken words of `words.json` divided by the time from the first word start to the last word end. `long-pause` ignores the planned mascot stretches. A visual event is a palette change, the first frame of an authored mascot gag, or (from Task 8) a scene entering or changing state.

- [ ] **Step 4: CLI**

`pnpm pipeline check <id>` prints findings grouped by level and writes `content/posts/<id>/out/check.json`; exit code 1 with errors. `pnpm pipeline ready <id>` runs the check, also refuses when `out/reel.mp4` is missing or older than any of `voice.wav`, `words.json`, `mouth.json`, `mascot.json`, `sound.json`, `script.json`, `post.json` (naming the file), and only then calls `setStatus(id, 'ready-for-review')`.

- [ ] **Step 5: Verify**

Run: `pnpm pipeline check 2026-11-24-td17-servizi-esteri`
Expected: errors at least `pace`, `static-stretch`, `signup-no-app`; warning `supplier` for "Google Ads" and "Canva"; exit code 1.
Run: `pnpm pipeline ready 2026-11-24-td17-servizi-esteri`
Expected: refused, status in `post.json` unchanged.
Touch `mouth.json` after the render and run `ready` again: refused naming `mouth.json`.

- [ ] **Step 6: Rules and docs**

`guidelines/generation.md`: "Reel length and structure" rewritten (arc, hook, pace, rhythm, goal, payoff), the Fatture in Cloud delivery rule under "Tax accuracy", "Self-review" rewritten around `check` and `ready`. `CLAUDE.md` command table: `align --tempo`, `check`, `ready`. `docs/decisions.md`: start D-038 with block 1.

- [ ] **Step 7: Commit** `feat(pipeline): post checks and the ready gate` and `docs: hook, pace and self-review rules (D-038)`.

## Block 2: explainer scene kit

### Task 4: Scene geometry in the brand

**Files:**

- Create: `packages/brand/src/stage.ts`
- Modify: `packages/brand/src/index.ts`

**Interfaces:**

- Produces:
  - `interface Box { x: number; y: number; w: number; h: number }`
  - `stage = { left: 64, right: 930, bottom: 1150 }` (top depends on the headline)
  - `compactHeadline = { size: 76, line: 82, maxLines: 3, charWidth: 37 }`
  - `appWindow: Box` (x 64, y 560, w 866, h 600) and `karaokeLine = { y: 470, size: 72 }`
  - `sceneBox(kind: string, headlineBottom: number): Box` (`kind` is a `SceneKind` of `@reelkit/schema`; the brand package does not depend on the schema)

- [ ] **Step 1: Implement** with the values above; `sceneBox` returns the app window for `app` and, for inline kinds, a box from `headlineBottom + 24` to `stage.bottom`, with the kind's own height cap (counter and stamp 260, others 390), centered in the stage width.

- [ ] **Step 2: Verify** `pnpm typecheck`. Commit `feat(brand): stage geometry for the scenes`.

### Task 5: Scene schema and timeline

**Files:**

- Create: `packages/schema/src/scene.ts`
- Modify: `packages/schema/src/script.ts`, `packages/schema/src/timeline.ts`, `packages/schema/src/index.ts`, `packages/pipeline/src/post/post.ts`

**Interfaces:**

- Produces:
  - `SceneKind = 'counter' | 'notification' | 'choice' | 'calendar' | 'stamp' | 'strike' | 'invoice' | 'app'`
  - `Scene` = discriminated union on `kind` with the data columns of spec section 3, plus `at?: string` and `until?: string` on every kind; `app` has `state: 'upload' | 'processing' | 'review' | 'list' | 'xml'` and `focus?: string`
  - `Beat.scene?: Scene`; `TimelineBeat.scene?: Scene & { atMs: number; untilMs: number }` (final time)

- [ ] **Step 1: Schema.** Refinement on `Beat`: `scene.at` must be a word of `say` (use `holdsHighlight`, so "l'autofattura" works). Refinement on `Script`: `scene.until` must be a later beat id (message `beat <id>: scene until "<x>" is not a later beat`); `stamp.word` one of `SANZIONE`, `OK`, `SCADUTA`, `INVIATA`.

- [ ] **Step 2: Timeline.** `timelineOf` resolves `atMs` (start of the `at` unit, else the beat start) and `untilMs` (end of the `until` beat, else the beat end, cut at the next scene or palette change), both after the stretch.

- [ ] **Step 3: Verify** with a scratch copy of the TD17 script in the scratchpad: a `counter` scene with `at: "120"` parses; `until: "b01"` on beat b05 fails with the beat id; `at: "autofattura"` on b04 ("l'autofattura") parses. `pnpm typecheck`.

- [ ] **Step 4: Commit** `feat(schema): explainer scenes on beats`.

### Task 6: Inline scene components and the scene layer

**Files:**

- Create: `packages/video/src/scenes/kit/{Counter,Notification,Choice,Calendar,Stamp,Strike,Invoice}.tsx`, `packages/video/src/scenes/kit/SceneLayer.tsx`
- Modify: `packages/video/src/compositions/Reel.tsx`, `packages/video/src/components/RevealText.tsx`

**Interfaces:**

- Consumes: `sceneBox`, `compactHeadline` (Task 4), `TimelineBeat.scene` (Task 5), `CutoutStickerFilter`, `BoilFilter`, `headlineFamily`.
- Produces: `SceneLayer: React.FC<{ beats: TimelineBeat[]; p: (key: string) => CutoutPalette; headlineBottom: (beat: TimelineBeat) => number }>`; each kind `React.FC<{ scene: <kind data>; box: Box; p: CutoutPalette; local: number /* frames since enter */; exitIn: number /* frames to exit */ }>`.

- [ ] **Step 1: Compact headline.** `RevealText` gets `size?: number` and `lineHeight?: number`; the Reel passes `compactHeadline` values for beats with a scene. The headline check geometry in `plan.ts` (`headlineLines`) gets the same compact numbers for those beats.

- [ ] **Step 2: Components.** Each kind as in spec section 3, cut-paper finish, enter and exit on twos within 8 frames; the counter rolls its digits over the time from `atMs` to the beat end, Italian number format (`1.240,00`), headline digits font.

- [ ] **Step 3: Layer.** Drawn after the front motif pass and before the headlines, so cards sit under the headline and above the paper; one scene at a time.

- [ ] **Step 4: Verify** `pnpm typecheck`, then Task 8's lab.

- [ ] **Step 5: Commit** `feat(video): explainer scene kit`.

### Task 7: The planner and the sound know the scenes

**Files:**

- Modify: `packages/pipeline/src/mascot/plan.ts`, `packages/schema/src/mascot.ts`, `packages/pipeline/src/audio/sound.ts`, `packages/pipeline/src/audio/library.ts`

**Interfaces:**

- Consumes: `sceneBox`, `TimelineBeat.scene`.
- Produces: gaze target `'card'` in `MascotPlan.gaze`; planner problem `beat <id>: <what> covers the <kind> card`; SFX events with `reason: 'scene <kind>'`; catalog tag `tick` (`query: 'clock tick'`, `duration: [0.05, 0.4]`, `count: 2`).

- [ ] **Step 1: Obstacles.** The headline check in `plan.ts` also tests the scene box: body, held props and hops must stay below `box.y + box.h` of the active card, as they stay below the headline today.

- [ ] **Step 2: Gaze and point.** When a card enters, an automatic gaze `card` for 600 ms (counts in the automatic-rate limit); a `point` action in a beat with a scene aims at the card centre.

- [ ] **Step 3: Sound.** On scene entry: counter a `tick` run until the value lands then `stamp`; stamp `stamp`; notification `pop` per line; choice `pop` on the pick; others `swish`. Same spacing and priority rules as today (script gestures first). Run `pnpm pipeline audio-fetch` for `tick` only if the library lacks it.

- [ ] **Step 4: Verify** `pnpm typecheck`; the lab script of Task 8 plans and mixes without problems.

- [ ] **Step 5: Commit** `feat(pipeline): mascot and sound around the scene cards`.

### Task 8: Scenes lab and the visual-event check

**Files:**

- Create: `packages/video/src/lab/ScenesLab.tsx`
- Modify: `packages/video/src/Root.tsx`, `packages/video/package.json` (`render:scenes`), root `package.json`, `packages/pipeline/src/check/check.ts`

**Interfaces:**

- Consumes: every inline kind, `visualEvents` (Task 3).

- [ ] **Step 1: Lab.** Stills of every inline kind on the six palettes (`out/lab/scenes/<kind>.png`) and a 12 s reel cycling them over a hand-written timeline.

- [ ] **Step 2: Check.** `visualEvents` adds scene entries and app state changes; `checkPost` adds `scene-box` errors from `sceneBox` against the safe zone and the mascot box.

- [ ] **Step 3: Verify** `pnpm render:scenes`; read every still: text inside the card, nothing outside the safe zone, digits from the headline digits font, borders boil.

- [ ] **Step 4: Commit** `feat(video): scenes lab` and update `CLAUDE.md` (command) in the same commit.

## Block 3: product scene

### Task 9: Reference screens from the running app

**Files:** none in reelkit except `docs/decisions.md` (D-038, block 3 note). Screens saved to `packages/video/out/lab/app-ref/` (gitignored).

- [ ] **Step 1:** Read `refattura/README.md` and run it locally as it says (local database, seed or test data, test credentials only from its seed or example files). Record the Refattura commit hash.
- [ ] **Step 2:** With the browser pane, capture at 1440x900: Elabora (upload and progress), Revisione, Fatture (list with SdI results), dettaglio side panel, Anteprima XML. Fill missing states with the app's own seed or showcase data, never by editing its code.
- [ ] **Step 3:** Stop the app; `git -C ../refattura status` must be clean. Note the hash in D-038.

### Task 10: App tokens, fonts and base components

**Files:**

- Create: `packages/brand/src/app.ts`, `packages/video/src/app-ui/{ui.tsx,AppShell.tsx}`, `assets/fonts/inter/` (OFL, `Inter-Variable.ttf` and `OFL.txt` from the Google Fonts repository)
- Modify: `packages/brand/src/fonts.ts` (`inter` entry), `packages/brand/src/index.ts`, `packages/video/package.json` (`lucide-react`)

**Interfaces:**

- Produces: `refatturaApp` (the OKLCH tokens of `DESIGN.md`: primary, background, card, muted, foreground, pencil, border, input, success, warning, danger; radius 4/8/12; badge and button metrics); `Button`, `Badge` (`tone: 'grey' | 'blue' | 'green' | 'amber' | 'red'`), `Card`, `Stepper`, `Dropzone`, `TableRow`, `AppShell` (sidebar 240 with `logotype.svg`, header 64).

- [ ] **Step 1:** Tokens and font; `pnpm add lucide-react --filter @reelkit/video` (check the current lucide-react docs for the React 19 peer range).
- [ ] **Step 2:** Components with the exact labels of the app (Italian), checked against the reference screens of Task 9.
- [ ] **Step 3:** Verify `pnpm typecheck`; commit `feat(video): Refattura app tokens and components`.

### Task 11: Placeholder data, screens and the app scene

**Files:**

- Create: `packages/video/src/app-ui/data.ts`, `packages/video/src/app-ui/screens/{Upload,Processing,Review,List,Xml}.tsx`, `packages/video/src/app-ui/AppScene.tsx`
- Modify: `packages/video/src/scenes/kit/SceneLayer.tsx`, `packages/video/src/lab/ScenesLab.tsx`

**Interfaces:**

- Consumes: Task 10 components, `appWindow`, `karaokeLine`.
- Produces: `demoMonth: { buyer: { name: string; piva: string; city: string }; invoices: DemoInvoice[] }`, `DemoInvoice { file; supplier; vat?; country; number; date; amount; td: 'TD17' | 'TD18' | 'TD19'; status; sdi? }`; `AppScene: React.FC<{ state; focus?; local: number; p: CutoutPalette }>`.

- [ ] **Step 1: Data.** 12 invoices of one month from the supplier list of Task 3 plus one fictitious EU goods supplier (TD18, "Da revisionare"); buyer and P.IVA invented, the P.IVA failing the checksum; formats per Global Constraints and spec section 4.
- [ ] **Step 2: Screens and states** as spec section 4, the list with SdI results through Fatture in Cloud.
- [ ] **Step 3: Window and camera.** Cut-paper window frame on the paper, app at about 2x inside, camera easing to the `focus` region (`dropzone`, `row:<n>`, `button`, `badge:<n>`, `xml`); consecutive app beats keep the window and switch states with the app's own motion. Karaoke line of 2 to 4 words of `say` above the window.
- [ ] **Step 4: Verify** `pnpm render:scenes` gets one still per state; compare each with the Task 9 reference side by side (layout, labels, colors, badges); text at least 28 px measured on the still.
- [ ] **Step 5: Commit** `feat(video): Refattura app scene with placeholder data`.

### Task 12: The mascot around the app scene

**Files:**

- Modify: `packages/schema/src/mascot.ts`, `packages/pipeline/src/mascot/plan.ts`, `packages/video/src/mascot/props.tsx`, `packages/video/src/compositions/reel/MascotLayer.tsx`

**Interfaces:**

- Produces: `MascotAction` gains `'upload'` (only in a beat whose scene is `app` in state `upload`, else planner problem); prop `'pdf'`; SFX `swish`.

- [ ] **Step 1:** Side step: during an app scene the mascot walks to the lane end the window leaves free and comes back after it (deadline rules of the planner).
- [ ] **Step 2:** `upload` gag: hold the PDF, toss it on the `at` word, the sheet flies into the dropzone on the pattern of the flying letter (start point frozen at the toss, as since D-035).
- [ ] **Step 3: Verify** `pnpm render:choreo` updated with the gag; the frames show the PDF landing in the dropzone. Commit `feat: the mascot uploads a PDF into the app scene`.

## Block 4: TD17 rewritten and render checks

### Task 13: Render checks

**Files:**

- Create: `packages/pipeline/src/check/render.ts`
- Modify: `packages/pipeline/src/check/check.ts`

**Interfaces:**

- Produces: `measureLoudness(file: string): { lufs: number; truePeak: number }` (ffmpeg `ebur128=peak=true`); `heardShare(file: string, words: string[], model): Promise<number>` (whisper on the mix, the matching of `alignWords`).

- [ ] **Step 1:** Errors `loudness` (outside -14 ±1 LUFS or true peak above -1 dBTP) and `transcription` (under 90% heard), only when the render is fresh.
- [ ] **Step 2: Verify** on the current TD17 render: loudness about -14.1 passes; `transcription` reports a share. Commit `feat(pipeline): loudness and return transcription checks`.

### Task 14: The new TD17

**Files:**

- Modify: `content/posts/2026-11-24-td17-servizi-esteri/{script.json,post.json}` and every generated file of the post

- [ ] **Step 1: Script.** Re-read `guidelines/` and the spec; write a `signup` reel: hook on a supplier from the list (Meta Ads, for instance) with something at stake, `invoice` scene, `counter` for the VAT to integrate (marked as an example in the caption and the voice), app scene from `upload` (mascot `upload` gag) to `list` with "Inviata" through Fatture in Cloud, an A or B question, CTA "refattura.it"; `payoff` set if the hook promises something. Sources checked again and dated.
- [ ] **Step 2: Pipeline.** `tts` (one request, new style prompt), `align` (add `--tempo` only if `check` reports `pace` and Edoardo agrees), `lipsync`, `mascot`, `sound`, `render`.
- [ ] **Step 3: Verify.** `pnpm pipeline check` clean; frames at the hook (frame 0, 15, 45), at each scene entry and in the app scene, read at phone size; then `pnpm pipeline ready`.
- [ ] **Step 4: Docs.** D-038 completed (results: length, pace, events, loudness), `CLAUDE.md` phase table, `generation.md` adjusted for anything learned.
- [ ] **Step 5: Commit** `feat(content): TD17 rewritten for retention` and `docs: retention reels (D-038)`. Edoardo watches it on a phone; his feedback becomes rules.
