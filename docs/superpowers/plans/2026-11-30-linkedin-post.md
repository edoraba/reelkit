# The LinkedIn post Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A LinkedIn post becomes a real reelkit post: `format: "linkedin"` in `post.json`, its creative in `linkedin.json` (the six templates of the lab) or the reuse of another post's media, rendered by `pnpm pipeline linkedin <id>`, checked (copy by audience, `linkedin-duplicate`), made `ready-for-review`.

**Architecture:** The lab's templates move into a production composition, `LinkedInPost` (`packages/video/src/compositions/linkedin/`), which also runs an overflow check in the page and cancels the render on a text out of its box; the lab renders its `content.json` through the same slide view. The schema gets the `linkedin` format and a `LinkedIn` type for `linkedin.json`. The pipeline renders the slides as JPEGs (and a PDF for `as: "document"`, with the PDF code of the carousels moved to a shared module), fingerprints `linkedin.json` in `out/render.json`, and a new `check/linkedin.ts` applies the LinkedIn rules, with the near-duplicate comparison in `check/duplicate.ts`.

**Tech Stack:** TypeScript (tsx CLI), Zod 4.6.7, Remotion 4.0.544 (`cancelRender`, `delayRender`), pdf-lib 1.17.1, simple-icons (already a dev dependency of `packages/video`).

**Spec:** `docs/superpowers/specs/2026-11-30-linkedin-post-design.md` (approved 2026-11-30). Decisions behind it: D-055, D-056 in `docs/decisions.md`.

## Global Constraints

- Repository text in English; published text (titles, captions, slide text) in Italian. Never the em dash (U+2014): the pre-commit guard blocks it.
- Minimal tests (CLAUDE.md): no unit-test scaffolding. Every task is verified by running the real command and looking at its output (frames, check findings, PDF page counts). One-off measuring scripts live in the session scratchpad, never in the repo.
- `pnpm` only. JSON kept in git written with `writeJson` or run through Prettier; `pnpm format:check` and `pnpm typecheck` pass at the end of every task.
- LinkedIn limits (spec, Constraints): images 1080x1350; text up to 3000 characters (caption, sources line and hashtags together); hook in the first 140 characters; 0 to 3 hashtags; 1 to 10 slides.
- Reels and carousels keep 3 to 5 hashtags, now enforced by `check` (the schema takes 0 to 5 for every format).
- `audience` (`commercialisti`, `pmi`) only on LinkedIn posts; `goal: "recommend"` only on LinkedIn posts; `rubric` required on reels and carousels, optional on LinkedIn.
- Media never in git: `out/linkedin/` and `out/linkedin.pdf` are ignored; `out/render.json` and `out/check.json` follow the other posts (in git until milestone 2 of D-055).
- The sober system of `guidelines/brand.md`, "LinkedIn", is fixed: the move into the composition must not change a pixel of the lab's images.
- reelkit only generates: no Redo or Buffer call; statuses stop at `ready-for-review`.
- Never rename a post folder. Commits without any AI attribution.
- Every decision taken on Edoardo's behalf goes to `docs/superpowers/plans/2026-11-30-linkedin-post-log.md` ("Task N: Ruling: ... Cost if wrong: ...").

## Review Focus

1. A post switched from `"as": "document"` to `"images"` keeps an old `out/linkedin.pdf` on disk: the render must delete it and its record, so a stale PDF can never be handed over (Task 3, step 4).
2. A `reuse` that points to a missing post, to the wrong kind of media (a reel's `document`, a carousel's `video`), to a LinkedIn post, or to stale media: each is an error naming the cause and the command to run, never a crash (Task 4, step 5).
3. The overflow check at `--scale 0.5` and in Studio, where the page is scaled: measured in composition pixels, a slide that passes at full size passes scaled too (Task 3, step 4).
4. A LinkedIn post with no hashtags: its published text ends with the sources line or the caption, no trailing blank lines, and `caption-long` counts that text (Task 4, step 5).
5. The duplicate check never compares a post with itself or with reels and carousels on the creative, and fails two LinkedIn posts that reuse the same media (Task 4, step 5).

---

### Task 1: The schema of a LinkedIn post

**Files:**

- Modify: `packages/schema/src/post.ts` (`PostFormat`, new `LinkedInAudience`)
- Modify: `packages/schema/src/script.ts` (the `Post` object)
- Create: `packages/schema/src/linkedin.ts`
- Modify: `packages/schema/src/index.ts`
- Modify: `packages/video/src/lab/linkedin/content.json` (to the production slide shape)

**Interfaces:**

- Produces: `PostFormat = 'reel' | 'carousel' | 'linkedin'`; `LinkedInAudience = 'commercialisti' | 'pmi'`; `Post.goal: 'signup' | 'inform' | 'recommend'`; `Post.rubric?: string`; `Post.audience?: LinkedInAudience`; `Post.hashtags: string[]` (0 to 5).
- Produces in `linkedin.ts`: `LinkedInBg = 'light' | 'grey' | 'ink' | 'navy'`; `LinkedInBrand = { name: string; icon?: 'meta' | 'figma' | 'google' | 'stripe' | 'notion' }`; `LinkedInSlide` (discriminated union on `template`: `numero`, `regola`, `caso`, `confronto`, `prodotto`, `checklist`; the checklist one a discriminated union on `kind`: `cover`, `point`, `cta`, `card`); `LinkedInImages = { postId; as: 'images' | 'document' (default 'images'); slides: LinkedInSlide[] (1 to 10) }`; `LinkedInReuse = { postId; reuse: { post: PostId; media: 'video' | 'document' } }`; `LinkedIn = LinkedInImages | LinkedInReuse` (both strict objects, so a file with both `slides` and `reuse` fails); types exported with the same names.

- [ ] **Step 1: Post fields.** As in Interfaces, each new field with a one-line doc comment naming the spec. `hashtags` loses `.min(3)`.
- [ ] **Step 2: `linkedin.ts`.** Slide fields as in the spec's table; `regola.rows` as objects `{ code, text }` (the lab's tuples read badly in JSON); `regola` takes either `rows` or `body` with `brands` (refine). Caps, from the lab's longest texts with margin: `title` 80, `body` 160, `numero.caption` 100, `big` 4, `unit` 30, timeline `date` 20 and `label` 40 (exactly 2 points), `split.base` and `split.vat` 14, `split.share` 0.05 to 0.95, `rows` 2 to 4 (`code` 6, `text` 60), `brands` 1 to 4 (`name` 24), invoice `supplier` 32, `badge` 4, `branch` 32, `number` 20, `date` 10, `amount` 14, `vat` 20, `note` 56, `tone` `ok` or `no`, `columns` exactly 2 (`label` 22, `tone` `ok` `no` `code`, `verdict` 22, 1 to 4 `brands` or 1 to 4 `items` of 40, never both), `screen` `review` or `xml`, checklist `n` 3, card `items` 2 to 4 of 40. A `superRefine` on `LinkedInImages`: every `highlight` is a part of its `title`, with the slide index in the path.
- [ ] **Step 3: Lab content.** `content.json` creatives keep `id`, `audience`, `post`; every slide gets `template`, `chips` becomes `brands`, `rows` become objects; the creative-level `template` goes. Prettier on the file.
- [ ] **Step 4: Verify.** `pnpm typecheck` passes; a tsx one-liner parses every slide of the lab with `LinkedInSlide` and prints the count (16); a slide with a highlight not in its title and one with `rows` and `brands` both fail with a readable path.
- [ ] **Step 5: Commit** `feat(schema): the linkedin format and linkedin.json`.

### Task 2: The `LinkedInPost` composition, the lab on top of it

**Files:**

- Create: `packages/video/src/compositions/linkedin/LinkedInPost.tsx` (the composition and `LinkedInSlideView`), `ground.ts` (sizes, fonts, `GROUND`, `gradientText`, `toneColor`), `pieces.tsx` (`Column`, `Title`, `Body`, `Rule`, `Backdrop`, `Footer`, `BrandTile`), `templates.tsx` (the six templates), `fit.ts` (the overflow check), `sample.ts` (default props)
- Modify: `packages/video/src/lab/linkedin/LinkedInLab.tsx` (reduced to the lab frames over `LinkedInSlideView`), `packages/video/src/lab/linkedin/collect.mjs` (template from the first slide)
- Modify: `packages/video/src/Root.tsx` (register `LinkedInPost`)

**Interfaces:**

- Consumes: `LinkedInSlide`, `LinkedInBg` from Task 1.
- Produces: `LINKEDIN_POST = { width: 1080, height: 1350 }`; `type LinkedInPostProps = { slides: LinkedInSlide[] }`; `LinkedInPostComposition: React.FC<LinkedInPostProps>` (frame n draws slide n, folio `n / total` when more than one slide); `LinkedInSlideView: React.FC<{ slide: LinkedInSlide; index: number; folio?: string }>`; composition id `LinkedInPost`, 30 fps, `durationInFrames` = number of slides (`calculateMetadata`).
- Produces in `fit.ts`: `useFitCheck(root: React.RefObject<HTMLDivElement | null>, index: number): void`. Every text element of a template carries `data-fit="<field>"` (`title`, `body`, `big`, `unit`, `caption`, `timeline`, `split`, `rows`, `brands`, `invoice`, `note`, `columns`, `screen`, `n`, `items`). After `document.fonts.ready` (inside a `delayRender`), an element overflows when its scroll size exceeds its client size by more than 1 px, when its right edge passes `1080 - 96 + 2`, or when its bottom passes the footer rule minus 16 px (`1350 - 150 - 16`), all measured in composition pixels (the element's rect relative to the root's rect, divided by the root's on-screen scale). The first overflow calls `cancelRender(new Error('linkedin-overflow: slide <n>, <field>: <what>'))`.

- [ ] **Step 1: Baseline.** `pnpm render:linkedin`, then copy `packages/video/out/lab/linkedin/frames` to the scratchpad.
- [ ] **Step 2: Move.** The lab's code into the five modules, unchanged in look; templates take a typed slide (`Extract<LinkedInSlide, { template: 'numero' }>`...); `data-fit` on every text element; `LinkedInSlideView` draws `Backdrop`, the template, `Footer`, and runs `useFitCheck`.
- [ ] **Step 3: Lab.** `LinkedInLab` parses the creatives' slides with `LinkedInSlide` at module load and draws frame n with `LinkedInSlideView` and its creative's folio; `collect.mjs` takes `template` from `slides[0]`.
- [ ] **Step 4: Verify.** `pnpm render:linkedin` again; every frame against the baseline with ffmpeg (`-lavfi psnr`): identical or PSNR at least 60 dB; `pnpm typecheck` passes. In Studio, `LinkedInPost` shows the sample.
- [ ] **Step 5: Commit** `feat(video): the LinkedInPost composition, the lab drawn through it`.

### Task 3: `pnpm pipeline linkedin <id>`

**Files:**

- Create: `packages/pipeline/src/post/pdf.ts` (from today's `post/linkedin.ts`)
- Rewrite: `packages/pipeline/src/post/linkedin.ts` (the LinkedIn post)
- Modify: `packages/pipeline/src/post/carousel.ts` (calls `writeSlidesPdf`), `packages/pipeline/src/post/post.ts` (`postPaths.linkedin`, `postPaths.linkedinDir`), `packages/pipeline/src/cli.ts` (the command; `render` and `cover` refuse a LinkedIn post), `packages/pipeline/src/grid.ts` (skips LinkedIn posts)
- Modify: `.gitignore` (`/content/posts/*/out/linkedin/`)

**Interfaces:**

- Consumes: `LinkedIn`, `Post` from Task 1; composition `LinkedInPost` from Task 2.
- Produces in `pdf.ts`: `writeSlidesPdf(opts: { dir: string; out: string; title: string; date: string }): Promise<number>` (pages written; same metadata and same bytes for the same slides as today, through a temp file).
- Produces in `linkedin.ts`: `loadLinkedIn(id: string): { post: Post; linkedin: LinkedIn | null; inputs: string | null }` (`null` without `linkedin.json`, a text-only post; throws when the post is not `linkedin` or ids disagree); `slidesOf(l: LinkedIn | null): LinkedInSlide[]`; `pdfInputsOf(inputs: string, post: Post): string` (sha256 of the `linkedin.json` fingerprint, `post.title` and `post.date`, 16 hex); `staleLinkedInRender(id: string): 'slides' | 'pdf' | null` (`slides` when the JPEGs are missing, not one per slide, or `record.slides !== inputs`; `pdf` when `as: "document"` and the PDF is missing or `record.pdf !== pdfInputsOf(...)`; `null` for reuse and text-only); `renderLinkedInPost(id: string, opts: { scale?: number }): Promise<void>`.
- Produces: `out/render.json` of a LinkedIn post `{ slides: string; pdf?: string }`; `postPaths(id).linkedin` (`linkedin.json`), `.linkedinDir` (`out/linkedin`).

- [ ] **Step 1: `pdf.ts`.** Move the PDF writer, parameterized; the carousel calls it with `igDir`, `linkedinPdf`, `post.title`, `post.date`. `pnpm pipeline carousel <id> --only linkedin` on one carousel gives the same sha256 as before the move.
- [ ] **Step 2: Render.** `renderLinkedInPost`: reuse or text-only prints that there is nothing to render; else writes the props to `packages/pipeline/out/render/<id>-linkedin.json`, runs `remotion render LinkedInPost <frames> --props=... --sequence --image-format=jpeg --jpeg-quality=92 [--scale]` with its output captured, and on failure throws with the `linkedin-overflow` lines it printed (or the output's tail). Frames become `01.jpg`...; each at most 5 MB. A scaled render goes to `packages/pipeline/out/render/<id>/linkedin/` and records nothing. A full render records `slides`; with `as: "document"` it writes the PDF and records `pdf`; with `as: "images"` it deletes `out/linkedin.pdf` and drops `pdf` from the record. Status `rendered` when `staleLinkedInRender` is `null`.
- [ ] **Step 3: CLI and grid.** `pnpm pipeline linkedin <id> [--scale 0.5]`, in the usage comment and the command list; `render` and `cover` on a LinkedIn post throw "run `pipeline linkedin <id>`"; `grid` filters LinkedIn posts before `--count`. `.gitignore` rule.
- [ ] **Step 4: Verify** on a throwaway post in `content/posts/` (deleted before the commit) with the lab's `checklist-commercialisti` slides: full render as `document` (5 JPEGs at 1080x1350, a PDF of 5 pages, record with both fingerprints, `git status` shows neither); a second run of `--scale 0.5` passes and writes only to `packages/pipeline/out/render/` (Review Focus 3); switched to `images`, the PDF and `record.pdf` are gone (Review Focus 1); a title made too long for its slide stops the render with `linkedin-overflow: slide 1, title` (spec, Verification).
- [ ] **Step 5: Commit** `feat(pipeline): pipeline linkedin renders a LinkedIn post`.

### Task 4: The checks of a LinkedIn post

**Files:**

- Modify: `packages/pipeline/src/check/copy.ts` (`publishedText`, `COPY_RULES`, `checkFormatFields`, `checkLinkedInCaption`)
- Create: `packages/pipeline/src/check/linkedin.ts`, `packages/pipeline/src/check/duplicate.ts`
- Modify: `packages/pipeline/src/check/check.ts` (dispatch, `checkFormatFields` for reels), `packages/pipeline/src/check/carousel.ts` (`checkFormatFields`)
- Modify: `packages/pipeline/src/cli.ts` (`ready` on a LinkedIn post)

**Interfaces:**

- Consumes: `loadLinkedIn`, `slidesOf`, `staleLinkedInRender` (Task 3); `staleRender` (`check/check.ts`), `staleCover` (`post/cover.ts`), `staleCarouselRender` (`post/carousel.ts`).
- Produces in `copy.ts`: `publishedText(post)` without the hashtags part when there are none; `COPY_RULES.maxLinkedInText = 3000`, `COPY_RULES.maxLinkedInHook = 140`; `checkFormatFields(post: Post, r: Report): void` with the errors `audience-missing` (LinkedIn without `audience`), `audience-not-linkedin`, `goal-linkedin` (`recommend` on a reel or carousel), `rubric-missing` (reel or carousel), `hashtags` (reel or carousel outside 3 to 5), `hashtags-linkedin` (more than 3); `checkLinkedInCaption(post: Post, r: Report): void` with `caption-long` (over 3000), the warnings `linkedin-hook` (first sentence of the caption over 140 characters) and `source-line-missing`.
- Produces in `linkedin.ts`: `slideTexts(s: LinkedInSlide): Array<{ field: string; text: string; label: boolean }>` (every published text of a slide, brands' names included; `label` for short labels that are not sentences); `checkLinkedIn(id: string): Promise<Finding[]>`.
- Produces in `duplicate.ts`: `grams(texts: readonly string[]): Set<string>` (word 3-grams per text, lowercased, words `[\p{L}\p{N}]+`, united); `jaccard(a: Set<string>, b: Set<string>): number` (0 when both are empty); `DUPLICATE: { creative: number; caption: number }`; `linkedinDuplicates(id: string): Finding[]`.

- [ ] **Step 1: Shared field checks.** `checkFormatFields` called by the reel, carousel and LinkedIn checks; the nine existing posts give no new finding.
- [ ] **Step 2: Thresholds.** A scratch tsx script measures, with `grams` and `jaccard`, the creative and the caption of every pair of the lab (current `content.json`), and the old comparison pair (the `confronto-commercialisti` of commit `df8f570` against today's `confronto-pmi`), also with two long, different captions added. `DUPLICATE.creative` and `DUPLICATE.caption` go between the highest current pair and the old pair's creative (spec: about 0.53 against at most 0.07), with the numbers in the log.
- [ ] **Step 3: `linkedin-duplicate`.** Against every other `format: "linkedin"` post: creative (every `slideTexts` text) and caption (caption and title) each above its threshold is an error naming the other post, the part and the similarity; two posts reusing the same `post` and `media` fail; a post with `reuse` is also compared on the caption with the reused post's caption and title.
- [ ] **Step 4: `checkLinkedIn`.** In order: em dash in `post.json` and `linkedin.json`; `checkFormatFields`; `checkLinkedInCaption`; `checkSources`; schema errors of `linkedin.json` as `linkedin-schema` (one line per Zod issue, then return); the style blocks (caption paragraphs, source line, title, `slide s<n>` per slide text, labels with `allow: ['punch']`) through `checkStyle`, and through `checkPlainLanguage` only for `audience: "pmi"`; `checkSuppliers` on every text; `example-unmarked` (warning) when a `numero`, `caso` or `prodotto` slide exists and no slide text, caption or sources line matches `/esempi/i`; for `reuse`, `reuse-stale` (error) when the post is missing, is not a reel (`video`) or a carousel (`document`), or its media is stale (`staleRender` or `staleCover` for a reel, `staleCarouselRender` for a carousel), naming the command; `render-stale` (error) from `staleLinkedInRender`; `linkedinDuplicates`. `checkPost` dispatches `linkedin` to it; `ready` uses `staleLinkedInRender` for LinkedIn posts and prints the command.
- [ ] **Step 5: Verify** with throwaway posts (deleted before the commit): the lab's twelve creatives written as LinkedIn posts pass `linkedin-duplicate`; the old comparison pair fails it on the creative with two different captions; two posts reusing the same carousel fail (Review Focus 5); a post compared alone gives no duplicate finding; a reuse of a missing post, of a reel as `document`, of a LinkedIn post, and of a carousel with its PDF deleted each give `reuse-stale` with its cause (Review Focus 2); a post with no hashtags has a published text with no trailing blank line (Review Focus 4); a `pmi` post with "reverse charge" warns `jargon`, the same text on `commercialisti` does not; `pnpm pipeline check` on the nine existing posts gives the same findings as before.
- [ ] **Step 6: Commit** `feat(pipeline): the checks of a LinkedIn post, linkedin-duplicate`.

### Task 5: Three real LinkedIn posts

**Files:**

- Create: `content/posts/2026-12-01-<slug>/` (commercialisti, `as: "document"`, the checklist of the lab), `content/posts/2026-12-03-<slug>/` (PMI, `as: "images"`, one image from the lab), `content/posts/2026-12-08-<slug>/` (reuse of a carousel's `linkedin.pdf`, its own text, a goal different from the other two), each with `post.json` (and `linkedin.json`); folder dates are placeholders, Tuesday or Wednesday as `strategy.md` suggests.

- [ ] **Step 1: Write** the three posts following `guidelines/generation.md` ("LinkedIn posts", "Writing like a person", sources); sources copied from the existing posts that state the same facts, with their `checked` dates; Prettier on every JSON.
- [ ] **Step 2: Render and look.** `pnpm pipeline linkedin <id>` on the two with slides; extract a contact sheet of the slides and look at every one (text, logo, folio, nothing cut); the PDF page count.
- [ ] **Step 3: Check and ready.** `pnpm pipeline check` then `ready` on the three: no errors, warnings listed in the log; all `ready-for-review`; `pnpm pipeline grid` does not show them; `git status` shows no JPEG or PDF of theirs.
- [ ] **Step 4: Commit** `content: three LinkedIn posts, one per shape`.

### Task 6: Docs, decision and review

**Files:**

- Modify: `guidelines/generation.md` ("LinkedIn posts": how a post is made, the shapes of `linkedin.json` with the templates table, the checks, what to do when `linkedin-duplicate` fires; "Post text": 3 to 5 hashtags on reels and carousels; "Self-review": the new codes)
- Modify: `CLAUDE.md` (the command row, the files of a LinkedIn post in "Structure", "How a LinkedIn post is made", "Where we are", the handoff)
- Modify: `docs/decisions.md` (D-057), `docs/known-issues.md` (only for deferred findings)
- Modify: the spec's status line ("built", with the plan)

- [ ] **Step 1:** Docs as listed; `pnpm format:check`, `pnpm typecheck` pass. Commit `docs: the LinkedIn post, how it is made (D-057)`.
- [ ] **Step 2:** A fresh review of `feat/linkedin-post` against the spec and this plan by a reviewer that has not seen the execution; fixes in one pass, deferred ones in `docs/known-issues.md`; the log completed. Commit.
- [ ] **Step 3:** Ask Edoardo before merging into `main` and pushing.
