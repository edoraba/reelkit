# Reel covers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** every reel gets a designed cover (`out/cover.jpg`, Scena direction) and the time of its TikTok cover frame, gated by `check` and `ready`, plus a profile grid preview of reels and carousels.

**Architecture:** a `cover` block in `post.json` and the reel's own scene card feed a `Cover` still composition (Remotion), rendered by `pnpm pipeline cover <id>`, which also computes the TikTok frame from the reel's timeline and records both with a fingerprint in `out/cover.json`. The check and `ready` read that record as they read `out/render.json`. `pnpm pipeline grid` tiles cover images and carousel first slides with ffmpeg and runs one pure rule function.

**Tech Stack:** TypeScript, Zod 4, Remotion 4.0.544 (`remotion still`), tsx CLI, ffmpeg from `tools/`.

**Spec:** `docs/superpowers/specs/2026-11-27-reel-covers-design.md` (approved by Edoardo, 2026-11-27).

## Global Constraints

- Cover: 1080x1920, sRGB JPEG, at most 8 MB; everything that carries meaning inside y 240 to 1680 (`gridCrop`); title and card inside y 420 to 1500 as far as the title allows.
- Title at most 6 words (error), about 30 characters (warning), at most 3 lines at the cover size (error); `highlight` a part of the title; `stamp.word` at most 8 characters, tone `ok` or `no`.
- The card is always one of the reel's own scenes: default the first beat's, else the beat named by `cover.beat`; never `app`.
- No rubric label (D-047), no small line above the title (D-050), no em dash, the copy rules of `guidelines/generation.md`.
- The reel video is not touched; `pipeline cover` never changes the post status; Claude Code moves a post at most to `ready-for-review`.
- JSON kept in git written with `writeJson` (`packages/pipeline/src/json.ts`); colors only from `@reelkit/brand`; every random choice from `seededRandom(postId, ...)`.
- English in the repo, Italian on screen; no `Co-Authored-By`, no em dash; `pnpm` only; minimal tests: real renders, extracted frames, probe posts deleted afterwards.

## Review Focus

1. A `cover` block edited after the cover render (a new title): the check warns `cover-stale` and `ready` refuses with "run `pipeline cover <id>`". Pinned in Task 4.
2. A reel whose first beat has no scene and no `cover.beat`, or a `cover.beat` naming an `app` beat or a beat that does not exist: `cover-scene` error, never a cover without a card. Pinned in Task 4.
3. A seven-word title, or a word wider than the title line: `cover-title-words` or `cover-title-wide`, with the same line breaks the composition draws. Pinned in Task 4.
4. The TikTok frame on a hook whose card settles late (a counter rolling) or a short first beat: the frame is never after the hook headline leaves. Pinned in Task 3.
5. `pipeline cover` on a carousel, and `pipeline grid` with a reel that has no cover yet: a clear error for the first, a gray tile and a warning for the second. Pinned in Tasks 3 and 6.

---

### Task 1: Cover schema, shared layout and grid rules

**Files:**

- Modify: `packages/schema/src/script.ts` (the `Post` object)
- Create: `packages/brand/src/cover.ts`; Modify: `packages/brand/src/index.ts`, `packages/brand/src/stage.ts`

**Interfaces:**

- Produces: `PostCover` (Zod) and `Post.cover?: PostCover`; `COVER_POSES`; `coverLayout`; `coverTitleLines(title, highlight): string[]`; `cardSettleFrames: Record<string, number>` (keyed by scene kind, as `CARD_HEIGHT`: brand does not depend on the schema); `gridFindings(posts: GridPost[]): string[]` with `GridPost = { id: string; palette: CutoutPaletteKey }`.

- [ ] **Step 1:** In `script.ts`, `PostCover = z.object({ title: z.string().min(1).max(60), highlight: z.string().min(1), stamp: z.object({ word: z.string().min(1).max(8), tone: z.enum(['ok', 'no']) }).optional(), beat: z.string().optional(), mascot: z.object({ pose: z.enum(COVER_POSES).optional(), eyes: Eyes.optional() }).optional() })` with a refine that `highlight` is in `title`; `COVER_POSES` = the 15 poses of `guidelines/generation.md` ("Mascot in the beat"). Add `cover: PostCover.optional()` to `Post` (without it `setStatus`, which re-parses `post.json`, would drop the block).
- [ ] **Step 2:** `cover.ts` in brand: `coverLayout = { x: 80, titleTop: 310, titleSize: 104, titleWidth: 920, titleLines: 3, maxWords: 6, maxChars: 30 }`; `coverTitleLines` = `wrapTitle(title, titleSize, titleWidth, highlight)`.
- [ ] **Step 3:** `cardSettleFrames` in `stage.ts`: frames after a card enters until its own animation is done, read from each kit component in `packages/video/src/scenes/kit/` (entry `ENTER` 8 in `Card.tsx`; invoice VAT mark `ramp(local, 12, 8)` = 20; calendar circle `ramp(local, 10, 10)` = 20; choice 8, or `PICK_AT` 18 + 8 with a `pick`; stamp, strike, notification from their files), each with a comment naming its source line. The counter settles with the reel's roll, `clamp(beatEnd - from - 4, 12, 45)` (`SceneLayer.tsx`), computed where used.
- [ ] **Step 4:** `gridFindings` (newest first or oldest first, same result): for each window of three consecutive posts, a palette twice; all three light or all three dark (`cutoutPalette(key).tone`); for each pair three apart, the same palette. One line per finding naming the ids.
- [ ] **Step 5:** Verify with `pnpm exec tsx -e` from the repo root: `Post.parse` of the TD17 `post.json` plus `cover: { title: 'Meta Ads senza IVA?', highlight: 'senza IVA' }` passes, with `highlight: 'IVA italiana'` throws; `coverTitleLines('Meta Ads senza IVA?', 'senza IVA')` gives 1 or 2 lines; `gridFindings` on `[blu, notte, notte, viola]` reports the notte pair and on `[blu, ghiaccio, viola, azzurro]` reports nothing. Then `pnpm typecheck`, commit `feat(schema): cover block of a reel, cover layout and grid rules`.

### Task 2: The Cover composition

**Files:**

- Modify: `packages/video/src/scenes/kit/SceneLayer.tsx` (export the per-kind switch)
- Create: `packages/video/src/compositions/cover/Cover.tsx`, `packages/video/src/compositions/cover/sample.ts`; Modify: `packages/video/src/Root.tsx`

**Interfaces:**

- Consumes: `coverLayout`, `coverTitleLines` (Task 1); the carousel pieces (`Slide`, `Cut`, `Mascot`, `TitleLines`, `VerdictStamp`, `FROZEN`); the lab's `Scena` in `packages/video/src/lab/covers/CoverLab.tsx` as the reference for layout.
- Produces: `CoverProps = { postId: string; palette: CutoutPaletteKey; cover: PostCover; scene: Scene; rollFrames: number; year: number }`; `<Still id="Cover">` 1080x1920; `SceneCard` exported from `SceneLayer.tsx` (the current `One`, taking a `Scene` without timing).

- [ ] **Step 1:** Rename `One` to `SceneCard`, export it, keep `SceneLayer` using it; `pnpm render:scenes` must still render (spot-check one frame per kind against the committed look).
- [ ] **Step 2:** `Cover.tsx`: paper of `palette` with grain, motifs as the lab's `Motifs` (star, blob, wave band under y 1680) seeded by `postId`; title with `coverTitleLines` at `coverLayout`; the card through `SceneCard` inside `<Freeze frame={60}>` with `exitIn` large, box `{ x: 190, y: titleBottom + 70, w: 700, h: 330 }` (calendar 470), scaled 1.3 and turned -2 degrees about the card's top center; mascot bottom left (feet at y 1670, width 360) with `cover.mascot` pose and eyes (default `point`, `open`), gaze toward the card; stamp bottom right if any. Nothing of the rubric.
- [ ] **Step 3:** `sample.ts` with the TD17 cover; register `<Still id="Cover" ... defaultProps={coverSample}>`.
- [ ] **Step 4:** From `packages/video`: `pnpm exec remotion still Cover out/cover-check/td17.jpg`, look at it next to `out/lab/covers/scena/element-0.jpeg`. Expected: the same composition; title, card, mascot and stamp inside y 240 to 1680.
- [ ] **Step 5:** `pnpm typecheck`, commit `feat(video): Cover still composition in the Scena direction`.

### Task 3: `pipeline cover`

**Files:**

- Create: `packages/pipeline/src/post/cover.ts`; Modify: `packages/pipeline/src/post/post.ts` (`postPaths`: `cover`, `coverRecord`), `packages/pipeline/src/check/check.ts` (`headlineTimes` returns `completeMs` and `endMs`), `packages/pipeline/src/cli.ts`, `content/posts/2026-11-24-td17-servizi-esteri/post.json`

**Interfaces:**

- Consumes: `PostCover`, `cardSettleFrames` (Task 1); `Cover` still (Task 2); `loadPost`, `timelineOf`, `headlineTimes`, `writeJson`.
- Produces: `coverCard(script: Script, cover: PostCover): { beat: string; scene: Scene } | { error: string }`; `tiktokCoverMs(t: ReelTimeline, plan?: MascotPlan): number`; `coverInputsOf(id: string): string`; `staleCover(id: string): string | null` ("cover.jpg" when missing or stale, else null); `renderCover(id: string, opts?: { scale?: number }): void`; `out/cover.json = { inputs: string, tiktokCoverMs: number }`.

- [ ] **Step 1:** `headlineTimes` also returns, per beat, `completeMs` (absolute ms when its last word is on screen, the `shownLast` it already computes) and `endMs` (absolute ms when it leaves, its `to`). Existing callers unchanged.
- [ ] **Step 2:** `coverCard`: `cover.beat` or the first beat; error when the beat does not exist, has no scene, or its scene is `app`.
- [ ] **Step 3:** `tiktokCoverMs`: hook `completeMs`; if the first beat has a scene, also its `atMs` plus `cardSettleFrames[kind]` (counter: the roll formula) in ms; take the later, add 200 ms, cap at the hook's `endMs` minus 2 frames.
- [ ] **Step 4:** `coverInputsOf`: sha256, first 16 hex, of `JSON.stringify(post.cover)` followed by the bytes of `script.json`, `words.json` and `mascot.json` (empty when missing). `renderCover`: refuse a carousel (`<id> is a carousel: its first slide is its cover`) and a post without `cover`; props to `packages/pipeline/out/render/<id>-cover.json`; spawn `pnpm exec remotion still Cover <tmp> --props=<file> --image-format=jpeg --jpeg-quality=92` in `packages/video` (as `renderCarouselPost`); move to `out/cover.jpg`, refuse over 8 MB; `writeJson(out/cover.json, { inputs, tiktokCoverMs })`; print `-> content/posts/<id>/out/cover.jpg` and `TikTok: drag the cover to <s> s (video_cover_timestamp_ms <ms>)`. `--scale` writes `packages/pipeline/out/render/<id>-cover.jpg` and records nothing. Status untouched.
- [ ] **Step 5:** CLI `case 'cover'` with `--scale`; add `cover` to the unknown-command list.
- [ ] **Step 6:** Add to the TD17 `post.json`: `"cover": { "title": "Meta Ads senza IVA?", "highlight": "senza IVA", "stamp": { "word": "TD17", "tone": "ok" } }` (Prettier). Run `pnpm pipeline cover 2026-11-24-td17-servizi-esteri`. Expected: `out/cover.jpg` 1080x1920 (ffprobe), `out/cover.json`, status still `ready-for-review`, a TikTok time between 1.5 and the hook's end; extract that frame (`ffmpeg -ss <s> -i out/reel.mp4 -frames:v 1`) and see hook words and card complete.
- [ ] **Step 7:** Review Focus 4 and 5: `pnpm pipeline cover 2026-12-09-autofattura-si-o-no` (expected: the carousel error, exit 1); print `tiktokCoverMs` and the hook `endMs` for all five reels (`pnpm exec tsx -e`): every time under its `endMs`. Then `pnpm typecheck`, commit `feat(pipeline): pipeline cover renders the cover and finds the TikTok frame`.

### Task 4: Checks and ready

**Files:**

- Create: `packages/pipeline/src/check/cover.ts`; Modify: `packages/pipeline/src/check/check.ts`, `packages/pipeline/src/cli.ts`

**Interfaces:**

- Consumes: `coverLayout`, `coverTitleLines`, `headlineWidth`, `unknownGlyphs` (brand); `coverCard`, `staleCover` (Task 3); `checkStyle` (copy.ts).
- Produces: `checkCover(id: string, post: Post, script: Script, r: Report): StyleBlock[]` (its findings, and the title and stamp as style blocks for the shared copy check).

- [ ] **Step 1:** `checkCover`: errors `cover-missing`, `cover-title-words` (over `maxWords`), `cover-title-lines` (over `titleLines` with `coverTitleLines`), `cover-title-wide` (a word wider than `titleWidth` at `titleSize`, as `title-wide` of the carousels), `cover-highlight`, `cover-scene` (the `coverCard` error); warnings `cover-title-long` (over `maxChars`), `glyph-unknown` on the title, `cover-stale` (`staleCover`, message "out/cover.jpg is missing or older than its inputs, run `pipeline cover <id>`"). Return the title as a style block and the stamp word as a label (`allow: ['punch']`).
- [ ] **Step 2:** Call it from `checkPost` for reels, its blocks joining the existing `checkStyle` call.
- [ ] **Step 3:** `ready`: for a reel with no errors, after `staleRender`, refuse when `staleCover(id)` is not null, printing "cover: out/cover.jpg is missing or older than its inputs, run `pipeline cover <id>`".
- [ ] **Step 4:** Probes on a copy of the TD17 folder as `content/posts/2026-11-24-probe-cover` (ids edited in `post.json` and `script.json`; folder deleted at the end of the step): title "Meta Ads arriva senza IVA italiana oggi" (7 words: `cover-title-words`); title with "Autofatturazionecomunitaria" (`cover-title-wide`); `beat` "b99" and then the beat of an `app` scene in the lotto reel's shape (`cover-scene`); no `cover` (`cover-missing`); a rendered cover, then the title edited (`cover-stale` warning, `ready` refuses). Record each output in the log.
- [ ] **Step 5:** `pnpm typecheck`, commit `feat(pipeline): check and ready gate the reel cover`.

### Task 5: Covers of the five reels

**Files:**

- Modify: the `post.json` of the five reels; their `out/cover.jpg`, `out/cover.json`, `out/check.json`

- [ ] **Step 1:** `cover` blocks (Prettier after editing):
  - `2026-11-24-td17-servizi-esteri`: done in Task 3.
  - `2026-12-07-errori-iva-due-volte`: "L'IVA pagata due volte", highlight "due volte", stamp `NO` / `no`.
  - `2026-12-11-storie-fattura-in-dollari`: "Figma in dollari, che cambio?", highlight "cambio", no stamp.
  - `2026-12-14-a-o-b-td17-td18`: "Software tedesco, che codice?", highlight "codice", stamp `A o B?` / `ok`, mascot pose `think`.
  - `2026-12-18-lo-risolve-lotto-fine-mese`: "5 fatture estere a fine mese", highlight "fine mese", stamp `5 PDF` / `ok`.
- [ ] **Step 2:** `pnpm pipeline cover <id>` for each, then `pnpm pipeline ready <id>`. Expected: no errors, each `ready-for-review`; findings other than the cover's unchanged from `out/check.json` before.
- [ ] **Step 3:** Look: tile the five covers (ffmpeg, as in CLAUDE.md) and the five TikTok frames side by side; every cover as a 3:4 crop at 360 px wide (the grid tile) must read. At most 3 correction rounds on sizes and positions in `Cover.tsx`, recorded in the log.
- [ ] **Step 4:** Commit `feat(content): covers of the five reels`.

### Task 6: `pipeline grid`

**Files:**

- Create: `packages/pipeline/src/grid.ts`; Modify: `packages/pipeline/src/cli.ts`

**Interfaces:**

- Consumes: `gridFindings`, `cutoutPalette` (brand); `loadPostJson`, `loadPost`, `loadCarousel`, `postPaths`; `bin.ffmpeg`.
- Produces: `renderGrid(opts: { from?: string; count?: number }): { file: string; findings: string[] }`.

- [ ] **Step 1:** Posts in `content/posts` with `post.json`, not `rejected`, date from `--from` on, the first `count` (default 12) by date; newest first. Palette: a reel's first beat, a carousel's first slide. Image: reel `out/cover.jpg`, carousel `out/ig/01.jpg`; missing image: a gray tile and the finding "<id>: no cover image".
- [ ] **Step 2:** ffmpeg: each image cropped to its centered 3:4, scaled to 360x480, a small white mark at the top right (one square for a reel, two offset squares for a carousel, `drawbox`), tiled three across with 4 px gaps (`xstack`), written to `packages/pipeline/out/grid/grid.png`; print the file and every finding of `gridFindings` plus the missing images.
- [ ] **Step 3:** CLI `case 'grid'` with `--from` and `--count`; add `grid` to the unknown-command list.
- [ ] **Step 4:** Run `pnpm pipeline grid`. Expected: nine tiles in date order newest first, as the cover lab profile with direction B; the finding for `2026-12-07-errori-iva-due-volte` and `2026-12-09-autofattura-si-o-no` (notte twice in a row). Review Focus 5: move one reel's `out/cover.jpg` aside, run again (gray tile, the missing-image finding), put it back.
- [ ] **Step 5:** `pnpm typecheck`, commit `feat(pipeline): pipeline grid previews the profile and its palette rules`.

### Task 7: Rules and docs

**Files:**

- Modify: `guidelines/generation.md` ("Cover"), `guidelines/strategy.md` ("Profile grid": `pipeline grid`), `CLAUDE.md` (commands `pipeline cover`, `pipeline grid`, `render:covers`; launch config `cover-lab`; "How a reel is made" with `cover` after `render`; Phase 4 row; "Where we are"), `docs/decisions.md` (D-051), the spec's status line; Create: `docs/superpowers/plans/2026-11-27-reel-covers-log.md`

- [ ] **Step 1:** "Cover" in `generation.md` from draft to rules: the `cover` block and its limits, the card from the reel (`beat`), no labels, the grid band and the square, the TikTok frame and how to set it by hand, `pipeline cover` and its checks.
- [ ] **Step 2:** D-051 (why, chosen direction and approach with the lab, the platform facts with their dates, what was built, the five covers); spec status "approved ... built"; log with every ruling.
- [ ] **Step 3:** `pnpm format:check`, `pnpm typecheck`, `pnpm pipeline check` on all nine posts (no errors). Commit `docs: reel covers built (D-051)`.
