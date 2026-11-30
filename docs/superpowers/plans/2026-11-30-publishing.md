# Publishing, milestone 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everything of the publishing spec that does not need Redo: the published reel with the cover on frame 0, the LinkedIn PDF of a carousel, the sources line in the caption, the generation-only statuses and the `redo` field of `post.json`, and the docs.

**Architecture:** `pipeline cover` derives `out/publish.mp4` from `out/reel.mp4` and `out/cover.jpg` with ffmpeg; `pipeline carousel` builds `out/linkedin.pdf` from the Instagram slides with pdf-lib; both are fingerprinted in the records the commands already write, so `check` and `ready` gate them, and both are ignored by git (they go to Redo). Schema and status changes in `@reelkit/schema` and `packages/pipeline`. No network call.

**Tech Stack:** TypeScript (tsx CLI), Zod, ffmpeg from `tools/`, pdf-lib 1.17.1 (MIT), Remotion only through the existing commands.

**Spec:** `docs/superpowers/specs/2026-11-30-publishing-design.md` (milestone 1 of "Two milestones").

## Global Constraints

- reelkit only generates: no editorial state (approved, scheduled, rejected, published) in the repository, no network call in this milestone.
- Repository text in English; published text in Italian. Never the em dash (U+2014): the pre-commit guard blocks it.
- Minimal tests (CLAUDE.md): no unit-test scaffolding; every task is verified by running the real command and inspecting its output (frames, ffprobe, page counts).
- `pnpm` only. JSON kept in git written with `writeJson` (Prettier's format).
- `COVER_FRAMES = 1` (33 ms at 30 fps), one constant in `@reelkit/brand`; 3 is the fallback if a platform does not show the cover.
- `out/reel.mp4` is never modified; `out/publish.mp4` is the published copy: same frame count, same audio stream, frames below `COVER_FRAMES` replaced by the cover.
- `out/publish.mp4` and `out/linkedin.pdf` never enter git. The outputs already in Git LFS stay until milestone 2.
- Published text per channel: caption, blank line, `sourceLine`, blank line, hashtags separated by spaces; at most 2200 characters.
- Never rename a post folder.
- Every decision taken on Edoardo's behalf goes to `docs/superpowers/plans/2026-11-30-publishing-log.md` ("Task N: Ruling: ... - cost if wrong: ...").

## Review Focus

1. A reel re-rendered after `pipeline cover`: `publish.mp4` must read as stale (its fingerprint includes the reel's hash), so `ready` refuses until `pipeline cover` runs again.
2. Color of frame 0: the cover JPEG is full range, the video limited range; without the range conversion the cover frame flashes brighter than the reel.
3. `pipeline cover --scale 0.5` and `pipeline carousel --scale 0.5` must never write `publish.mp4` or `linkedin.pdf`, nor mark them fresh.
4. `pipeline carousel --only tiktok` must not mark the PDF fresh, and `--only linkedin` must refuse stale Instagram slides instead of packing old ones.
5. The same slides must give the same `linkedin.pdf` bytes (fixed dates and producer), so a second run is a no-op.

---

### Task 1: `sourceLine`, statuses and the `redo` field

**Files:**

- Modify: `packages/schema/src/post.ts` (`PostStatus`), `packages/schema/src/script.ts` (the `Post` object, around line 172)
- Modify: the nine `content/posts/*/post.json` (rename the key `firstComment` to `sourceLine`, value unchanged)
- Modify: `packages/pipeline/src/check/copy.ts` (`checkCaption`, `COPY_RULES`), `packages/pipeline/src/check/check.ts` and `packages/pipeline/src/check/carousel.ts` (published `blocks`, `checkSuppliers` input)
- Modify: `packages/pipeline/src/cli.ts` (`ready`, around line 246), `packages/pipeline/src/grid.ts:30`, `packages/pipeline/src/post/post.ts:87` (`setStatus` type)
- Modify: `guidelines/generation.md` (line 41 "first comments", line 189 "Optional first comment", a "Sources line" rule in the caption section)

**Interfaces:**

- Produces: `PostStatus = 'idea' | 'scripted' | 'rendered' | 'ready-for-review' | 'sent'` (`approved`, `published`, `rejected` removed); `Post.sourceLine?: string` (`firstComment` removed); `Post.note` removed; `Post.redo?: { documentId: string; pushedAt: string; fields: Record<string, string>; assets: Record<string, string> }`.
- Produces: `publishedText(post: Post): string` in `check/copy.ts`: caption, `\n\n`, sourceLine (when present) and `\n\n`, `post.hashtags.join(' ')`; `COPY_RULES.maxPublishedText = 2200`.
- Produces: `setStatus(id, status: Extract<PostStatus, 'scripted' | 'rendered' | 'ready-for-review' | 'sent'>)`.

- [ ] **Step 1: Schema.** `PostStatus` and `Post` as above, each new field with a one-line doc comment naming the spec; the `PostStatus` doc comment says the editorial states live in Redo.
- [ ] **Step 2: Migrate the nine posts.** A one-off tsx snippet (not committed) renames the key keeping its position and writes with `writeJson`. `pnpm format:check` passes; `git diff --stat` shows nine files.
- [ ] **Step 3: Checks.** In `checkCaption`: error `caption-long` when `publishedText(post).length > 2200` (with the count); warning `source-line-missing` when `post.sources.length > 0` and no `sourceLine`; warning `source-line-url` when `sourceLine` contains `http`. In both checks add `{ where: 'source line', text: post.sourceLine }` to the style blocks when present, and the line to the `checkSuppliers` text.
- [ ] **Step 4: Statuses in code.** `ready` drops its guard on decisions (none left in reelkit): any post that passes becomes `ready-for-review`. `grid.ts` drops the `rejected` filter. `setStatus` type as above.
- [ ] **Step 5: Guideline.** `generation.md`: the caption's last line before the hashtags is the sources line ("Fonte: ..." or "Fonti: ..."), short, the source's name and edition or date, no URL; the full list with URLs stays in `sources`. Line 41: "first comments" becomes "the sources line"; line 189 becomes the sources line.
- [ ] **Step 6: Verify.** `pnpm typecheck` passes; `pnpm pipeline check <id>` on all nine posts: no `caption-long`, no `source-line-missing`; any new finding on a sources line goes to the log, with the minimal rewrite if it is an error.
- [ ] **Step 7: Commit** `feat(schema): the sources line in the caption, generation-only statuses`.

### Task 2: The published reel, cover on frame 0

**Files:**

- Modify: `packages/brand/src/cover.ts` (add `COVER_FRAMES`)
- Create: `packages/pipeline/src/post/publish.ts`
- Modify: `packages/pipeline/src/post/cover.ts` (`CoverRecord`, `staleCover`, `renderCover`), `packages/pipeline/src/post/post.ts` (`postPaths.publish`), `packages/pipeline/src/check/cover.ts`, `packages/pipeline/src/cli.ts` (`ready` message)
- Modify: `.gitignore` (`/content/posts/*/out/publish.mp4`)

**Interfaces:**

- Consumes: `bin.ffmpeg` (`packages/pipeline/src/tools/registry.ts`); `postPaths(id).reel`, `.cover`, `.coverRecord`.
- Produces: `export const COVER_FRAMES = 1` in `@reelkit/brand`; `publishInputsOf(id: string): string` (sha256 of `reel.mp4` bytes, `cover.jpg` bytes and `String(COVER_FRAMES)`, 16 hex chars); `writePublishVideo(id: string): void` (writes through a temp file, then renames); `CoverRecord.publish?: string`; `staleCover(id)` returns `'cover.jpg' | 'publish.mp4' | null`.

- [ ] **Step 1: `writePublishVideo`.** ffmpeg: input `reel.mp4`, `-loop 1 -i cover.jpg`, filter `[1:v]scale=in_range=full:out_range=limited,format=yuv420p[c];[0:v][c]overlay=shortest=1:enable='lt(n,COVER_FRAMES)'`, `-map 0:a -c:a copy`, `-c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart`; throws with ffmpeg's stderr.
- [ ] **Step 2: `renderCover`.** Renders the still only when `cover.jpg` is stale (an unchanged cover is not re-rendered), then writes `publish.mp4` when missing or its fingerprint differs, and records `{ inputs, tiktokCoverMs, publish }`. Drops the printed "TikTok: drag the cover" line; keeps `tiktokCoverMs` in the record. `--scale` keeps today's behavior and never touches `publish.mp4`.
- [ ] **Step 3: Staleness.** `staleCover` returns `'publish.mp4'` when the cover is fresh and `publish.mp4` is missing or `record.publish !== publishInputsOf(id)`. `check/cover.ts`: error `publish-missing` or `publish-stale`, with `pipeline cover <id>`; `cover-stale` stays a warning for `cover.jpg` alone. `ready` prints which file is stale.
- [ ] **Step 4: Verify on the five reels.** `pnpm pipeline cover <id>` for each; then for each: frame count of `publish.mp4` equals `reel.mp4` (`ffprobe -count_frames`); audio md5 equal (`ffmpeg -i X -map 0:a -c copy -f md5 -`); frame 0 compared with `cover.jpg` and frame 1 with frame 1 of `reel.mp4` (mean color per channel within 3 of 255, scaled 1x1 extraction); a contact sheet of frames 0, 1, 2 and 30 of one reel looked at; `git status` does not list `publish.mp4`. A hand-edited old `publish` value in `cover.json` gives `publish-stale` in `check`, and `pipeline cover` restores it (Review Focus 1). `--scale 0.5` leaves `publish.mp4` untouched (Review Focus 3).
- [ ] **Step 5: Commit** `feat(pipeline): the published reel carries the cover on its first frame` (code, `.gitignore`, and the five `cover.json` if their committed copies changed).

### Task 3: The LinkedIn document of a carousel

**Files:**

- Modify: `packages/pipeline/package.json` (dependency `pdf-lib` `1.17.1`)
- Create: `packages/pipeline/src/post/linkedin.ts`
- Modify: `packages/pipeline/src/post/carousel.ts` (`CarouselRenderRecord`, `staleCarouselRender`, `renderCarouselPost`), `packages/pipeline/src/post/post.ts` (`postPaths.linkedinPdf`), `packages/pipeline/src/cli.ts` (`--only linkedin`, the `ready` message)
- Modify: `.gitignore` (`/content/posts/*/out/linkedin.pdf`)

**Interfaces:**

- Consumes: `postPaths(id).igDir`, `loadCarousel(id)` (its `inputs` and `post`).
- Produces: `writeLinkedinPdf(id: string): Promise<void>`: one page per `out/ig/NN.jpg` in order, 1080 x 1350 points, the JPEG drawn full page, title `post.title`, author and creator "Refattura", producer "reelkit", creation and modification dates fixed to `post.date` at 00:00 UTC. `CarouselRenderRecord.linkedin?: string`. `staleCarouselRender(id)` returns `'ig' | 'tiktok' | 'linkedin' | null` (`linkedin` when the PDF is missing or `record.linkedin !== inputs`, checked after `ig` and `tiktok`).

- [ ] **Step 1:** `pnpm --filter @reelkit/pipeline add pdf-lib@1.17.1`; `writeLinkedinPdf` with `PDFDocument.create`, `embedJpg`, `setTitle`, `setAuthor`, `setCreator`, `setProducer`, `setCreationDate`, `setModificationDate`, `save`.
- [ ] **Step 2:** `renderCarouselPost`: after a full render that includes `ig`, writes the PDF and records `linkedin = inputs`. `--only linkedin`: no Remotion; refuses when `ig` is stale ("render the Instagram slides first"); writes the PDF from the existing slides. The post becomes `rendered` only when `staleCarouselRender` is `null`.
- [ ] **Step 3:** `.gitignore` rule; `ready`'s carousel message names `linkedin` ("run `pipeline carousel <id> --only linkedin`").
- [ ] **Step 4: Verify on the four carousels.** `pnpm pipeline carousel <id> --only linkedin` for each; a tsx one-liner with pdf-lib prints page count (6, 6, 7, 6) and the first page's size (1080 x 1350); a second run gives the same sha256 (Review Focus 5); `git status` does not list the PDFs; `--only tiktok` on one carousel leaves `record.linkedin` and the PDF as they were; with the Instagram record made stale by hand, `--only linkedin` refuses (Review Focus 4); `--scale 0.5` writes no PDF (Review Focus 3).
- [ ] **Step 5: Commit** `feat(pipeline): the LinkedIn document of a carousel` (code, `.gitignore`, lockfile, the four `render.json` if their committed copies changed).

### Task 4: The nine posts, docs and decision

**Files:**

- Modify: `guidelines/generation.md` (the TikTok rule at line 158: the published copy carries the cover on frame 0; LinkedIn gets the carousel as a document; the same caption on the three channels unless Redo has one per channel)
- Modify: `CLAUDE.md` (reelkit only generates; commands `cover` and `carousel`; Structure line for a post's files and what git keeps; statuses; the post's way after `ready-for-review` through Redo and Buffer; the rule that Claude never schedules, publishes, unschedules or withdraws a Redo document; Phase 5 and 6 rows; "Where we are")
- Modify: `docs/decisions.md` (D-055 "Publishing, milestone 1: reelkit only generates")
- Modify: `docs/known-issues.md` (only if the work leaves a deferred finding)

- [ ] **Step 1:** `pnpm pipeline check` then `pnpm pipeline ready` on all nine posts: all `ready-for-review`, no errors; warnings listed in the log.
- [ ] **Step 2:** Docs as listed; `pnpm format:check` and `pnpm typecheck` pass.
- [ ] **Step 3: Commit** `docs: publishing milestone 1, reelkit only generates (D-055)`.
- [ ] **Step 4:** Fresh review of the branch `feat/publishing` against the spec (a reviewer subagent that has not seen this execution), fixes in one pass, deferred ones in `docs/known-issues.md`, the log completed and committed.
