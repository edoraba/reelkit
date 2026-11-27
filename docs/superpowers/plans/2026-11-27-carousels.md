# Carousels in the Manifesto direction: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A carousel post is written as `carousel.json`, rendered by one command into Instagram (1080x1350) and TikTok (1080x1920) JPEG slides in the Manifesto look of the lab, and gated by `pipeline check` and `pipeline ready`, with a first real carousel `ready-for-review`.

**Architecture:** Data-driven slide templates (approach A of the spec). `@reelkit/schema` validates `carousel.json`; `@reelkit/brand` owns the geometry every side shares (content boxes, giant-word slots, word widths from the font metrics, layer colors); `packages/video` draws five slide kinds in a `Carousel` composition per format; `packages/pipeline` renders, fingerprints and checks.

**Tech Stack:** TypeScript 5.9, Zod 4, Remotion 4.0.544 (GPU, ANGLE), tsx CLI, fontkit (dev only, to read font metrics once).

**Spec:** `docs/superpowers/specs/2026-11-27-carousels-design.md` (approved by Edoardo 2026-11-27). Lab reference: `packages/video/src/lab/carousels/Manifesto.tsx` and `kit.tsx`, rendered by `pnpm render:carousels`.

## Global Constraints

- Repository text in English; published text (slides, caption, hashtags) in Italian. Never the em dash (U+2014): the pre-commit guard blocks it.
- No Claude or Anthropic reference and no `Co-Authored-By` in commits. Small commits on `feat/carousels`; never push without Edoardo.
- Always `pnpm`, never `npm`. `remotion` and every `@remotion/*` at exactly 4.0.544.
- Testing as in CLAUDE.md: no test framework, no TDD scaffolding. A task is done when `pnpm typecheck` passes and its verification command (tsx one-liner, CLI run or render looked at frame by frame) gives the expected output.
- Colors only from `@reelkit/brand`; every cut piece at least 2:1 on what it sits on, text 4.5:1, the front of a giant word 3:1 on the paper (spec 3).
- Instagram slides 1080x1350, JPEG, sRGB, under 8 MB; TikTok slides 1080x1920, JPEG, under 20 MB (spec, Constraints).
- Instagram content box x 96 to 984; TikTok content box x 64 to 930, y 250 to 1440 (spec 5).
- No rubric label on any slide (D-047). Page number "n/N" bottom right on Instagram only. Mascot only on the `cta` slide.
- Every random choice through `seededRandom(postId, 'carousel', ...)`.
- Files written from Python or shell keep LF line endings (`.gitattributes` has `eol=lf`).
- Every decision taken on Edoardo's behalf goes in `docs/superpowers/plans/2026-11-27-carousels-log.md` as a **Ruling** with its cost if wrong; a fresh review of the branch at the end; then `docs/decisions.md`.

## Review Focus

1. **A giant word the metrics measure narrower than Chrome draws it** (accented capitals "SÌ", digits from Shantell "TD17", "22%", the euro sign): the word must never leave its slot or the slide. Pinned in Task 1 (width table checked against a render) and Task 5 (debug outline of the slot on the lab content).
2. **A title that wraps to more lines than its template has room for** (Italian words are long): it must not run into the giant word. Pinned in Task 3 (title line estimate in `carouselLayout`) and Task 7 (`title-lines` error).
3. **A cover pair on a light palette** (Azzurro, Lavanda), where no second color set exists: `pipeline check` must refuse it with a clear message, the render must not crash. Pinned in Task 2 and Task 7.
4. **One format rendered and the other stale** (`--only ig`, then `carousel.json` edited): `ready` must refuse until both are fresh. Pinned in Task 6 and Task 7.
5. **A TikTok slide whose text or mascot enters the TikTok interface** (bottom 480 px, right 150 px): pinned in Task 5 (debug overlay of the safe area on the 9:16 render).

---

### Task 1: Word widths from the font metrics

**Files:**

- Create: `packages/brand/scripts/glyph-widths.ts`, `packages/brand/src/glyph-widths.json`, `packages/brand/src/measure.ts`
- Modify: `packages/brand/src/index.ts` (export `measure`), `packages/brand/package.json` (devDependency `fontkit` and its types if published separately; check the current fontkit documentation for variable fonts), root `package.json` (`"brand:glyphs": "tsx packages/brand/scripts/glyph-widths.ts"`)

**Interfaces:**

- Produces: `headlineWidth(text: string, size: number): number` (px, advance widths summed, no kerning), `GLYPH_SAFETY = 1.04` (exported, multiplied in by callers that fit a box).

- [ ] **Step 1:** Write `glyph-widths.ts`: open `assets/fonts/sourgummy/SourGummy-Variable.ttf` at `wght` 800 and `assets/fonts/shantellsans/ShantellSans-Variable.ttf` at `wght` 800 with fontkit; for every character of U+0020 to U+007E, U+00A0 to U+00FF, plus `€ · ’ “ ”`, store the advance width in em (advance / unitsPerEm); digits 0 to 9 come from Shantell multiplied by 0.9 (the `size-adjust` of `headlineDigits`, D-037). Write `{ "source": "...", "widths": { "a": 0.52, ... } }` with sorted keys.
- [ ] **Step 2:** Run `pnpm brand:glyphs`. Expected: `packages/brand/src/glyph-widths.json` with about 200 entries, digits present.
- [ ] **Step 3:** Implement `headlineWidth` in `measure.ts`: sum of `widths[ch]` times `size`; an unknown character counts as the width of "o".
- [ ] **Step 4:** Verify against Chrome: `pnpm exec tsx -e "import {headlineWidth} from './packages/brand/src/measure.ts'; for (const [t,s] of [['TD17',330],['22%',400],['SÌ',460],['NO?',420],['Autofattura:',104]]) console.log(t, s, Math.round(headlineWidth(t,s)))"`; then open `pnpm studio` in the browser pane (it loads the fonts through `packages/video/src/brand/fonts.ts`) and in its console run `const c = document.createElement('canvas').getContext('2d'); c.font = "800 330px 'Headline Digits', 'Sour Gummy'"; c.measureText('TD17').width` for the same five pairs. Expected: every metric width within 4% of Chrome's; record the five pairs in the log.
- [ ] **Step 5:** `pnpm typecheck`, then commit: `feat(brand): word widths of the headline font from its metrics`.

### Task 2: Layer colors of the giant word

**Files:**

- Create: `packages/brand/src/carousel.ts` (exported from `packages/brand/src/index.ts`; Task 3 adds the layout to it)
- Modify: `packages/brand/scripts/contrast.ts`

**Interfaces:**

- Produces: `layerColors(p: CutoutPalette, layers: 2 | 3, avoid?: readonly string[]): string[] | null` (front first; `null` when no set meets the rule; `avoid` excludes front colors already used, for the second word of a cover pair).

- [ ] **Step 1:** Implement `layerColors`: candidates from `paper` (white, sky, ice, lavender, blue, navy, violet, ink); a set is valid when the back layer is `visibleOn` the paper, each layer `visibleOn` the one behind it, and the front has `contrast >= 3` on the paper. Try first the lab's sets by palette key (`notte`: `[white, sky, blue]`, then `[lavender, blue, sky]`; `blu`: `[white, sky, navy]`; `viola`: `[white, navy, lavender]`; `ghiaccio`: `[blue, navy]`), then search the candidates in a fixed order (deterministic, no randomness).
- [ ] **Step 2:** Extend `contrast.ts`: print, for each palette, the 3-layer set, the 2-layer set and the second cover set (`avoid` = first front); exit 1 when a palette has no 2-layer set.
- [ ] **Step 3:** Run `pnpm brand:contrast`. Expected: exit 0; Notte, Blu, Viola, Ghiaccio show a 3-layer set equal to the lab's first choice; Azzurro and Lavanda show `null` for 3 layers and a valid 2-layer set (spec 3). Record the table in the log.
- [ ] **Step 4:** `pnpm typecheck`, commit: `feat(brand): layer colors of the giant carousel word (D-026 rule)`.

### Task 3: Carousel schema and shared layout

**Files:**

- Create: `packages/schema/src/carousel.ts`, `packages/video/src/compositions/carousel/sample.ts` (the lab content as a typed `Carousel`, postId `2026-12-09-autofattura-si-o-no`)
- Modify: `packages/schema/src/index.ts`, `packages/brand/src/index.ts`

**Interfaces:**

- Produces (schema): `Carousel`, `CarouselSlide` (Zod discriminated union on `kind`), types `Carousel`, `CarouselSlide`, `CoverSlide`, `WordSlide`, `PointsSlide`, `TagsSlide`, `CtaSlide`, `CarouselStamp`.
- Produces (brand): `type CarouselFormat = 'ig' | 'tiktok'`; `carouselFormats: Record<CarouselFormat, { width: number; height: number; content: Box }>` with `ig: { width: 1080, height: 1350, content: { x: 96, y: 110, w: 888, h: 1150 } }` and `tiktok: { width: 1080, height: 1920, content: { x: 64, y: 250, w: 866, h: 1190 } }`; `type BigSlot = 'cover-one' | 'cover-a' | 'cover-b' | 'word' | 'numeral' | 'tag'`; `fitBig(text: string, slot: BigSlot, format: CarouselFormat): { size: number; fits: boolean }`; `titleLines(text: string, size: number, width: number): number` (greedy word wrap with `headlineWidth`); `templateTitle: Record<CarouselSlide['kind'], { size: number; lines: number }>` (title size and the lines each template has room for, from the lab: cover lead 104/1, word 100/2, points 104/3, tags 104/1, cta 104/2), used by the video (Task 5) and the check (Task 7).

- [ ] **Step 1:** Write the schema with the fields of spec 2. Palette `z.enum(['blu', 'notte', 'azzurro', 'ghiaccio', 'viola', 'lavanda'])`. Hard caps (above the warnings of Task 7): `lead` 24, `big` 8 per word, `sub` 60, `overline` 48, `title` 60, `body` 140, `points` 2 to 3 items of at most 40, `tags` 2 to 3 of at most 14, `save` 48, `stamp.word` 12, `object` `{ kind: 'magnifier', text?: string (max 6) }`. `Carousel = { postId: PostId, slides: 4..10 }` with `superRefine`: first slide `cover`, last `cta`, no other `cover` or `cta`, `highlight` is a substring of `title`.
- [ ] **Step 2:** Write `fitBig`. Slots, as a share of the content width, with cap and floor in px (from the lab, tuned in Task 5): `cover-a` 0.62, 460, 260; `cover-b` 0.98, 420, 240; `cover-one` 0.98, 420, 240; `word` 1.0, 400, 220; `numeral` fixed 230; `tag` 0.8, 170, 110. Size = min(cap, slot width / (`headlineWidth(text, 1)` x `GLYPH_SAFETY` + 2 x step share)), with the layer step 0.035 of the size; `fits` false under the floor.
- [ ] **Step 3:** Write `sample.ts` from `packages/video/src/lab/carousels/content.ts` and the Manifesto slides, as in spec 2. Verify: `pnpm exec tsx -e "..."` parsing `sample.ts` with `Carousel.parse`, then a copy with the cover last (expected ZodError "first slide must be a cover"), and `fitBig('TD17','word','ig')`, `fitBig('AUTOFATTURA','word','ig')` (expected `fits: false`).
- [ ] **Step 4:** `pnpm typecheck`, commit: `feat(schema): carousel.json with five Manifesto slide kinds`.

### Task 4: Shared drawing pieces out of the lab

**Files:**

- Create: `packages/video/src/compositions/carousel/pieces.tsx`
- Modify: `packages/video/src/lab/carousels/kit.tsx` (re-export from `pieces.tsx`), `packages/video/src/lab/carousels/Manifesto.tsx` (import `Layered`, `Tag`, `Folio` from `pieces.tsx`)

**Interfaces:**

- Produces: `Slide`, `Cut`, `Sheet`, `VerdictStamp`, `Mascot`, `Title`, `Text`, `Logotype`, `Layered`, `Tag`, `Folio` with the lab signatures, plus `width`/`height` props on `Slide` and `Cut` (default 1080x1350) so the 9:16 format can use them. `Layered` takes `colors: readonly string[]` from `layerColors`.

- [ ] **Step 1:** Move the components; the lab keeps rendering through the re-exports.
- [ ] **Step 2:** Verify: `pnpm render:carousels`, then compare `out/lab/carousels/manifesto/element-*.png` with the committed look (tile them with ffmpeg as in CLAUDE.md). Expected: the same six slides.
- [ ] **Step 3:** `pnpm typecheck`, commit: `refactor(video): carousel drawing pieces out of the lab`.

### Task 5: The Carousel composition and the five templates

**Files:**

- Create: `packages/video/src/compositions/carousel/Carousel.tsx` (default props: `sample.ts` of Task 3), `packages/video/src/compositions/carousel/motifs.ts`, `packages/video/src/compositions/carousel/kinds/{Cover,Word,Points,Tags,Cta}.tsx`
- Modify: `packages/video/src/Root.tsx` (`Carousel-ig`, `Carousel-tiktok`)

**Interfaces:**

- Consumes: Tasks 1 to 4.
- Produces: `CarouselProps = { carousel: Carousel; format: CarouselFormat; debug?: boolean }`; compositions `Carousel-ig` (1080x1350) and `Carousel-tiktok` (1080x1920), 30 fps, `calculateMetadata` sets `durationInFrames` to the number of slides; frame n draws slide n inside `<Freeze frame={150}>`. `slideMotifs(postId: string, index: number, kind: CarouselSlide['kind'], p: CutoutPalette, format: CarouselFormat): MotifPlacement[]`.

- [ ] **Step 1:** `Carousel.tsx`: paper of the slide's palette over the whole frame, the template drawn in the format's content box (coordinates relative to `content.x`, `content.y`), motifs from `slideMotifs`, `Folio` bottom right inside the content box on `ig` only, nothing of the rubric. `debug` draws the content box and every giant-word slot as outlines, and on `tiktok` the reel `safeZone`.
- [ ] **Step 2:** Templates, laid out as the lab slides of the same kind (Manifesto.tsx is the reference for positions and sizes): `Cover` (lead, one giant word or the pair with "o" between, sub at the bottom), `Word` (overline, title with label, giant word centered, body, stamp on paper beside the title), `Points` (title, giant magnifier bleeding off the top right with `object.text` in the lens, numbered points with layered numerals), `Tags` (title, two or three cut-paper tags stacked and turned, stamp, body), `Cta` (logotype card, title, "refattura.it" in DM Mono, `save`, mascot `wave` with `happy` eyes at the bottom right, clear of the folio). Giant words get `fitBig` sizes and `layerColors` (two layers when three return null; the cover's second word with `avoid`).
- [ ] **Step 3:** `motifs.ts`: one or two motifs per slide from a set per kind (star, blob, frond, wave band, as in the lab), placed in the corners the template leaves free, colors from `p.motifs` visible on the paper, choice and order from `seededRandom(postId, 'carousel', index)`; on `tiktok` a wave band at the bottom and a motif in the top band.
- [ ] **Step 4:** Render the sample with outlines: `pnpm exec remotion render Carousel-ig out/carousel-check/ig --sequence --props='{"debug":true}'` (and `Carousel-tiktok`), from `packages/video`. Expected: every giant word inside its slot, nothing outside the content box, nothing inside the TikTok interface areas; record any slot or cap retuned in the log and in `fitBig`.
- [ ] **Step 5:** Render without `debug` and look at each slide next to the lab slide of the same kind (tile with ffmpeg). Expected: the same composition and colors, page numbers bottom right on Instagram, none on TikTok, no rubric label.
- [ ] **Step 6:** `pnpm typecheck`, commit: `feat(video): Carousel composition with the five Manifesto templates`.

### Task 6: `pipeline carousel`

**Files:**

- Create: `packages/pipeline/src/post/carousel.ts`
- Modify: `packages/pipeline/src/post/post.ts` (`postPaths` gains `carousel`, `igDir`, `tiktokDir`; new `loadPostJson(id): Post`), `packages/pipeline/src/cli.ts` (command `carousel`, `--only ig|tiktok`, `--scale`; `render` on a carousel post says to use `carousel`; usage text)

**Interfaces:**

- Produces: `loadCarousel(id: string): { post: Post; carousel: Carousel }` (ids of folder, post.json and carousel.json must agree); `carouselInputsOf(id: string): string` (16-hex sha256 of `carousel.json`); `renderCarouselPost(id: string, opts?: { only?: CarouselFormat; scale?: number }): void`; `staleCarouselRender(id: string): CarouselFormat | null` (first format with no slides or a recorded fingerprint different from `carouselInputsOf`). `out/render.json` for a carousel: `{ "formats": { "ig": "<hash>", "tiktok": "<hash>" } }`.

- [ ] **Step 1:** `renderCarouselPost`: write the props (`{ carousel, format }`) to `packages/pipeline/out/render/<id>-<format>.json`; for each format (or `only`) run `pnpm exec remotion render Carousel-<format> <tmp dir> --sequence --image-format=jpeg --jpeg-quality=92 --props=<file>` in `packages/video` (as `renderPost` spawns it); move the frames to `out/ig/01.jpg`, `02.jpg`... (or `out/tiktok/`), removing old slides first; refuse a slide over 8 MB (ig) or 20 MB (tiktok). A `--scale` render goes to `packages/pipeline/out/render/<id>/<format>/` and records nothing. After a full render, update only the rendered format's fingerprint in `out/render.json`; set status `rendered` when both formats are fresh.
- [ ] **Step 2:** Verify on a scratch post (copy the sample into `content/posts/2026-12-09-autofattura-si-o-no/` with a minimal `post.json`, finished in Task 9): `pnpm pipeline carousel 2026-12-09-autofattura-si-o-no --only ig` (expected: six JPEGs 1080x1350, `render.json` with `ig` only, status unchanged), then without `--only` (expected: twelve JPEGs, status `rendered`), `identify`-style check with ffmpeg (`ffprobe` from `tools/ffmpeg`) of sizes and dimensions.
- [ ] **Step 3:** `pnpm typecheck`, commit: `feat(pipeline): pipeline carousel renders Instagram and TikTok slides`.

### Task 7: Checks for carousels

**Files:**

- Create: `packages/pipeline/src/check/copy.ts` (shared checks moved out of `checkPost`), `packages/pipeline/src/check/carousel.ts`
- Modify: `packages/pipeline/src/check/check.ts` (`checkPost` dispatches on `post.format` read with `loadPostJson`; reel checks use `copy.ts`), `packages/pipeline/src/cli.ts` (`ready` uses `staleCarouselRender` for carousels and names the stale format)

**Interfaces:**

- Produces: `checkCopy(post: Post, files: string[], blocks: StyleBlock[], copy: string, add: { error: ..., warn: ... }): void` (em dash in the files, style hits, caption first line and question, suppliers, sources); `checkCarousel(id: string): Promise<Finding[]>`; `CAROUSEL_RULES = { maxTitleChars: 40, maxBodyChars: 90, maxSlideWords: 30 }`. Findings of a slide carry `beat: 's<n>'`.

- [ ] **Step 1:** Move the shared checks into `copy.ts` without changing their messages; run `pnpm pipeline check 2026-12-07-errori-iva-due-volte` before and after. Expected: the same findings.
- [ ] **Step 2:** `checkCarousel`: `carousel.json` that fails the schema is one error `carousel-schema` with Zod's message; errors `palette-repeat` (two neighbors on the same palette), `big-too-long` (a `fitBig` with `fits: false`, naming the word and the floor), `cover-pair-colors` (no second color set on the cover's palette), `title-lines` (a title over `templateTitle[kind].lines` at its size, from `titleLines`); the spec's "last slide without refattura.it" is covered by the schema (the last slide is a `cta`, whose template always prints it); the stale render is `ready`'s gate (`staleCarouselRender`); warnings `palette-tone` (dark and light not alternating), `title-long`, `body-long`, `slide-words`; plus everything of `checkCopy` with the slide texts as blocks (an `overline`, a tag and the stamp words allowed as `punch`).
- [ ] **Step 3:** Verify on a copy with errors: `content/posts/2026-12-10-check-carousel/` (deleted after the step) with the cover pair on Lavanda, two Blu slides in a row, `big: "AUTOFATTURA"`, an em dash in a body. Expected: `pnpm pipeline check 2026-12-10-check-carousel` exits 1 and lists `cover-pair-colors`, `palette-repeat`, `big-too-long`, `em-dash`. Then `pnpm pipeline carousel <id> --only ig`, edit `carousel.json`, `pnpm pipeline ready <id>`: expected "not ready", naming the stale format. Delete the folder.
- [ ] **Step 4:** `pnpm typecheck`, commit: `feat(pipeline): self-review and ready gate for carousels`.

### Task 8: Guidelines and CLAUDE.md

**Files:**

- Modify: `guidelines/generation.md` (new section "Carousels"), `guidelines/brand.md` (giant layered type, formats, page number), `guidelines/strategy.md` (frequency), `CLAUDE.md` (commands `pnpm pipeline carousel` and `pnpm render:carousels`, structure line of a carousel post, Phase 4 status, how a carousel is made), `README.md` if it lists commands

- [ ] **Step 1:** `generation.md` "Carousels": arc (cover with a question or a stake from the viewer's week; slide 2 stops the scroll on its own; one idea per slide; examples or verdicts; the `cta` slide), 6 to 10 slides, the slide kinds table of spec 2 with the limits of Tasks 3 and 7, sources as for reels, no rubric label, short giant words (at most about 6 characters).
- [ ] **Step 2:** `brand.md`: the layered giant type (`layerColors`, two layers on Azzurro and Lavanda), Instagram and TikTok formats with their content boxes, page number bottom right on Instagram only, mascot only on the last slide.
- [ ] **Step 3:** `strategy.md`: reels stay the main format; a carousel now and then, about one every week or two, alternating with reels, any rubric ("Scadenzario" fits best); the old "3 reels and 1 carousel per week" line replaced.
- [ ] **Step 4:** Commit: `docs: carousel rules in the guidelines and CLAUDE.md`.

### Task 9: The first carousel

**Files:**

- Create: `content/posts/2026-12-09-autofattura-si-o-no/post.json`, `content/posts/2026-12-09-autofattura-si-o-no/carousel.json` (the sample of Task 5), outputs under `out/`

- [ ] **Step 1:** `post.json`: `format: "carousel"`, `goal: "inform"`, rubric "Errori da evitare", title "Autofattura sì o no: sei fornitori", hashtags `#autofattura #partitaiva #IVA #TD17 #fatturaelettronica`, caption and first comment in Italian following `generation.md`; draft caption:

  > Prima di fare l'autofattura, guarda chi ti fattura e se c'è l'IVA italiana.
  >
  > Meta Ads, OpenAI e Figma arrivano senza IVA italiana: serve il TD17. AWS, Google Workspace e Microsoft 365 la mettono già in fattura, quindi l'autofattura non serve.
  >
  > Le guide per ogni fornitore sono su refattura.it. Quale fornitore estero paghi ogni mese?

  Sources (each with the date checked): Meta Business Help Center "Taxes on Meta ads placement", AWS Tax Help European Union, Google Workspace Help "IVA in Italia" (as in the Errori and TD17 posts), Agenzia delle Entrate guide v1.10 (TD17 p. 11), Refattura's supplier guides for OpenAI, Figma and Microsoft 365 (URLs from `../refattura/src/content/suppliers/index.ts`, read-only).

- [ ] **Step 2:** `pnpm pipeline carousel 2026-12-09-autofattura-si-o-no`, `pnpm pipeline check ...`, fix until no errors, `pnpm pipeline ready ...`. Expected: status `ready-for-review`; warnings listed in the log.
- [ ] **Step 3:** Look at the twelve slides and at the Instagram cover cropped to 3:4 (`crop=1012:1350` with ffmpeg). Expected: readable as a grid tile, no text cut, no rubric label.
- [ ] **Step 4:** Commit: `feat(content): first carousel, autofattura sì o no`.

### Task 10: Review and record

- [ ] **Step 1:** Fresh review of the whole branch (a new reviewer with the spec and this plan); fix what matters, defer the rest to `docs/known-issues.md`.
- [ ] **Step 2:** `docs/decisions.md` D-049 (what was built, the rulings that matter, the first carousel), the execution log `docs/superpowers/plans/2026-11-27-carousels-log.md`, the spec status line ("approved 2026-11-27, built ...").
- [ ] **Step 3:** `pnpm typecheck`, `pnpm brand:contrast`, commit: `docs: carousels built (D-049)`. Ask Edoardo before merging or pushing.
