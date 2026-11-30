# Publishing, milestone 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Everything of the publishing spec that does not need Redo: the published reel with the cover on frame 0, the LinkedIn PDF of a carousel, the sources line in the caption, the new `post.json` fields, frozen statuses and rejected posts back to review, and the docs.

**Architecture:** `pipeline cover` derives `out/publish.mp4` from `out/reel.mp4` and `out/cover.jpg` with ffmpeg; `pipeline carousel` builds `out/linkedin.pdf` from the Instagram slides with pdf-lib; both are fingerprinted in the records the commands already write, so `check` and `ready` gate them. Schema and status rules change in `@reelkit/schema` and `packages/pipeline`. No network call.

**Tech Stack:** TypeScript (tsx CLI), Zod, ffmpeg from `tools/`, pdf-lib 1.17.1 (MIT), Remotion only through the existing commands.

**Spec:** `docs/superpowers/specs/2026-11-30-publishing-design.md` (milestone 1 of "Two milestones").

## Global Constraints

- Repository text in English; published text in Italian. Never the em dash (U+2014): the pre-commit guard blocks it.
- Minimal tests (CLAUDE.md): no unit-test scaffolding; every task is verified by running the real command and inspecting its output (frames, ffprobe, page counts).
- `pnpm` only. JSON kept in git written with `writeJson` (Prettier's format).
- `COVER_FRAMES = 1` (33 ms at 30 fps), one constant in `@reelkit/brand`; 3 is the fallback if a platform does not show the cover.
- `out/reel.mp4` is never modified; `out/publish.mp4` is the published copy: same frame count, same audio stream, frames below `COVER_FRAMES` replaced by the cover.
- Published text per channel: caption, blank line, `sourceLine`, blank line, hashtags separated by spaces; at most 2200 characters (Instagram and TikTok).
- A post is moved by reelkit at most to `ready-for-review`; `approved` and `published` posts are frozen for `render`, `cover`, `carousel` and `ready` (a `--scale` check render stays allowed: it writes nothing and changes no status).
- Never rename a post folder. Keep `note` on a rejected post brought back by `ready`.
- Every decision taken on Edoardo's behalf goes to `docs/superpowers/plans/2026-11-30-publishing-log.md` ("Task N: Ruling: ... - cost if wrong: ...").

## Review Focus

1. A reel re-rendered after `pipeline cover`: `publish.mp4` must read as stale (its fingerprint includes the reel's hash), so `ready` refuses until `pipeline cover` runs again.
2. Color of frame 0: the cover JPEG is full range, the video limited range; without the range conversion the cover frame flashes brighter than the reel.
3. `pipeline cover --scale 0.5` and `pipeline carousel --scale 0.5` must never write `publish.mp4` or `linkedin.pdf`, nor mark them fresh.
4. `pipeline carousel --only tiktok` must not mark the PDF fresh, and `--only linkedin` must refuse stale Instagram slides instead of packing old ones.
5. The same slides must give the same `linkedin.pdf` bytes (fixed dates and producer), or every run churns Git LFS.

---

### Task 1: `sourceLine` and the new post fields

**Files:**

- Modify: `packages/schema/src/script.ts` (the `Post` object, around line 172)
- Modify: the nine `content/posts/*/post.json` (rename the key `firstComment` to `sourceLine`, value unchanged)
- Modify: `packages/pipeline/src/check/copy.ts` (`checkCaption`, `COPY_RULES`)
- Modify: `packages/pipeline/src/check/check.ts` and `packages/pipeline/src/check/carousel.ts` (the published `blocks` and `checkSuppliers` input)
- Modify: `guidelines/generation.md` (line 41 "first comments", line 189 "Optional first comment", and a "Sources line" rule in the caption section)

**Interfaces:**

- Produces: `Post.sourceLine?: string`; `Post.publishAt?: string` (ISO 8601 instant, `z.iso.datetime({ offset: true })` or the Zod 4 equivalent used in the repo); `Post.redo?: { documentId: string; pushedAt: string; fields: Record<string, string>; assets: Record<string, string>; reviewSeen?: string }`; `Post.channels?: Partial<Record<'instagram' | 'tiktok' | 'linkedin', { status: 'pending' | 'sent' | 'failed'; at?: string; url?: string; error?: string }>>`. `firstComment` is removed from the schema.
- Produces: `publishedText(post: Post): string` in `packages/pipeline/src/check/copy.ts`: caption, `\n\n`, sourceLine (when present), `\n\n`, `post.hashtags.join(' ')`.
- Produces: `COPY_RULES.maxPublishedText = 2200`.

- [ ] **Step 1: Schema.** Replace `firstComment` with `sourceLine` (same doc comment intent: the sources line published at the end of the caption) and add `publishAt`, `redo`, `channels` as optional, each with a one-line doc comment naming the spec.
- [ ] **Step 2: Migrate the nine posts.** A one-off tsx snippet (not committed) reads each `post.json`, renames the key keeping its position, writes with `writeJson`. Run `pnpm format:check` and `git diff --stat` (nine files, one line each).
- [ ] **Step 3: Checks.** In `checkCaption`: error `caption-long` when `publishedText(post).length > COPY_RULES.maxPublishedText` (message with the count); warning `source-line-missing` when `post.sources.length > 0` and no `sourceLine`; warning `source-line-url` when `sourceLine` contains `http`. In both checks add `{ where: 'source line', text: post.sourceLine }` to the style blocks (when present) and include it in the `checkSuppliers` text.
- [ ] **Step 4: Guideline.** `generation.md`: the caption's last line before the hashtags is the sources line ("Fonte: ..." or "Fonti: ..."), short, the source's name and edition or date, no URL; the full list with URLs stays in `sources`. Replace "first comments" in line 41 with "the sources line"; replace line 189 with the sources line.
- [ ] **Step 5: Verify.** `pnpm typecheck` passes; `pnpm pipeline check <id>` on all nine posts: no `caption-long`, no `source-line-missing`; note in the log any new style or plain-language finding on a sources line and the minimal rewrite, if one is an error.
- [ ] **Step 6: Commit** `feat(schema): the sources line in the caption, publishing fields of post.json` (schema, checks, guideline, nine `post.json`).

### Task 2: Statuses: frozen posts and rejected posts back to review

**Files:**

- Modify: `packages/pipeline/src/post/post.ts` (`setStatus`, `renderPost`)
- Modify: `packages/pipeline/src/post/carousel.ts` (`renderCarouselPost`)
- Modify: `packages/pipeline/src/post/cover.ts` (`renderCover`)
- Modify: `packages/pipeline/src/cli.ts` (`ready`, around line 246)

**Interfaces:**

- Produces: `assertNotFrozen(id: string, command: string): void` in `post.ts`: throws `"<id> is <status>: it is scheduled or published, unschedule it in Redo first (<command> refused)"` when the status is `approved` or `published`.

- [ ] **Step 1:** `assertNotFrozen` in `post.ts`; called at the start of `renderPost`, `renderCarouselPost` and `renderCover` when no `scale` is given, and in `ready`.
- [ ] **Step 2:** `ready` accepts `rejected`: the guard becomes `approved` or `published` only; a rejected post that passes moves to `ready-for-review` with its `note` kept, and the printed line says it was rejected before.
- [ ] **Step 3: Verify** on a scratch copy of one post (a copied folder under `content/posts/` with a test id, deleted after; or by setting the status by hand and restoring it with `git checkout`): `approved` refuses `render`, `cover`, `carousel`, `ready`; `--scale` still runs; `rejected` + `ready` gives `ready-for-review` with `note` kept. Restore the post, `git status` clean except the code.
- [ ] **Step 4: Commit** `feat(pipeline): scheduled and published posts are frozen, ready brings a rejected post back`.

### Task 3: The published reel, cover on frame 0

**Files:**

- Modify: `packages/brand/src/cover.ts` (add `COVER_FRAMES`)
- Create: `packages/pipeline/src/post/publish.ts`
- Modify: `packages/pipeline/src/post/cover.ts` (`CoverRecord`, `staleCover`, `renderCover`)
- Modify: `packages/pipeline/src/post/post.ts` (`postPaths`: `publish: out/publish.mp4`)
- Modify: `packages/pipeline/src/check/cover.ts` (findings) and `packages/pipeline/src/cli.ts` (`ready` message)

**Interfaces:**

- Consumes: `bin.ffmpeg` from `packages/pipeline/src/tools/registry.ts`; `postPaths(id).reel`, `.cover`, `.coverRecord`.
- Produces: `export const COVER_FRAMES = 1` in `@reelkit/brand`; `publishInputsOf(id: string): string` (sha256 of `reel.mp4` bytes, `cover.jpg` bytes and `String(COVER_FRAMES)`, 16 hex chars); `writePublishVideo(id: string): void` (writes `out/publish.mp4` atomically through a temp file); `CoverRecord.publish?: string`; `staleCover(id)` returns `'cover.jpg'`, `'publish.mp4'` or `null`.

- [ ] **Step 1: `writePublishVideo`.** ffmpeg: input `reel.mp4`, `-loop 1 -i cover.jpg`, filter `[1:v]scale=in_range=full:out_range=limited,format=yuv420p[c];[0:v][c]overlay=shortest=1:enable='lt(n,COVER_FRAMES)'`, `-map 0:a -c:a copy`, `libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart`; fails with ffmpeg's stderr. (The arguments of the spike of 2026-11-30; the preset is the builder's.)
- [ ] **Step 2: `renderCover`.** Renders the still only when `cover.jpg` is stale (an unchanged cover is not re-rendered, so its LFS bytes stay), then writes `publish.mp4` when it is missing or its fingerprint differs, and records `{ inputs, tiktokCoverMs, publish }`. Drop the printed "TikTok: drag the cover" line; keep `tiktokCoverMs` in the record. `--scale` keeps today's behavior and never touches `publish.mp4`.
- [ ] **Step 3: Staleness.** `staleCover` returns `'publish.mp4'` when the cover is fresh and `publish.mp4` is missing or `record.publish !== publishInputsOf(id)`. In `check/cover.ts`: error `publish-missing` (no file) or `publish-stale` (fingerprint), message with `pipeline cover <id>`; `cover-stale` stays a warning for `cover.jpg`. `ready` prints which of the two is stale.
- [ ] **Step 4: Verify on the five reels.** `pnpm pipeline cover <id>` for each; then for each: ffprobe frame count of `publish.mp4` equals `reel.mp4` (`-count_frames`); audio stream md5 equal (`ffmpeg -i X -map 0:a -c copy -f md5 -`); frame 0 extracted and compared with `cover.jpg` (mean color per channel within 3 of 255, e.g. `signalstats` or a scaled 1x1 extraction); frame 1 of `publish.mp4` matches frame 1 of `reel.mp4` the same way; a 4-frame contact sheet (frames 0, 1, 2, 30) of one reel looked at. Then edit `out/cover.json` by hand to an old `publish` value, `pipeline check` reports `publish-stale`, `pipeline cover` restores it (Review Focus 1). `--scale 0.5` leaves `publish.mp4` untouched (mtime unchanged) (Review Focus 3).
- [ ] **Step 5: Commit** `feat(pipeline): the published reel carries the cover on its first frame` (code), then `feat(content): published copies of the five reels` (the five `publish.mp4` and `cover.json`).

### Task 4: The LinkedIn document of a carousel

**Files:**

- Modify: `packages/pipeline/package.json` (dependency `pdf-lib` `1.17.1`)
- Create: `packages/pipeline/src/post/linkedin.ts`
- Modify: `packages/pipeline/src/post/carousel.ts` (`CarouselRenderRecord`, `staleCarouselRender`, `renderCarouselPost`), `packages/pipeline/src/post/post.ts` (`postPaths`: `linkedinPdf: out/linkedin.pdf`), `packages/pipeline/src/cli.ts` (`--only linkedin`, the `ready` message)
- Modify: `.gitattributes` (`content/**/*.pdf filter=lfs diff=lfs merge=lfs -text`)

**Interfaces:**

- Consumes: `postPaths(id).igDir`, `loadCarousel(id)` (its `inputs` fingerprint and `post.title`).
- Produces: `writeLinkedinPdf(id: string): Promise<void>`: one page per `out/ig/NN.jpg` in order, page size 1080 x 1350 points, the JPEG drawn full page, title `post.title`, author and creator "Refattura", producer "reelkit", creation and modification dates fixed to `post.date` at 00:00 UTC so the bytes are deterministic. `CarouselRenderRecord.linkedin?: string`. `staleCarouselRender(id)` returns `'ig' | 'tiktok' | 'linkedin' | null` (`linkedin` when the PDF is missing or `record.linkedin !== inputs`, checked after `ig` and `tiktok`).

- [ ] **Step 1:** `pnpm --filter @reelkit/pipeline add pdf-lib@1.17.1` (check the package name of the pipeline workspace in its `package.json`); `writeLinkedinPdf` with pdf-lib (`PDFDocument.create`, `embedJpg`, `setTitle`, `setCreationDate`, `setModificationDate`, `save({ useObjectStreams: false })` if needed for stable bytes).
- [ ] **Step 2:** `renderCarouselPost`: after a full (not scaled) render that includes `ig`, writes the PDF and records `linkedin = inputs`. `--only linkedin`: no Remotion; refuses when `ig` is stale ("render the Instagram slides first"); writes the PDF from the existing slides. The post becomes `rendered` only when `staleCarouselRender` is `null`.
- [ ] **Step 3: `.gitattributes`** rule, and `ready`'s carousel message names `linkedin` ("run `pipeline carousel <id> --only linkedin`").
- [ ] **Step 4: Verify on the four carousels.** `pnpm pipeline carousel <id> --only linkedin` for each; a tsx one-liner with pdf-lib prints page count (6, 6, 7, 6) and the first page's size (1080 x 1350); running it twice gives the same sha256 (Review Focus 5); `git check-attr filter content/posts/<id>/out/linkedin.pdf` says `lfs`; `--only tiktok` on one carousel leaves `record.linkedin` as it was and the PDF untouched; with `out/ig/` removed in a scratch copy, `--only linkedin` refuses (Review Focus 4); `--scale 0.5` writes no PDF (Review Focus 3).
- [ ] **Step 5: Commit** `feat(pipeline): the LinkedIn document of a carousel` (code, `.gitattributes`, lockfile), then `feat(content): LinkedIn documents of the four carousels`.

### Task 5: The nine posts, docs and decision

**Files:**

- Modify: `guidelines/generation.md` (the TikTok rule at line 158: the published copy carries the cover on frame 0; LinkedIn gets the carousel as a document; the same caption on the three channels unless Redo has one per channel)
- Modify: `CLAUDE.md` (commands `cover` and `carousel`, Structure line for a post's files, the post's way after `ready-for-review` through Redo and Buffer, the rule that Claude never schedules, publishes, unschedules or withdraws a Redo document, Phase 5 and 6 rows, "Where we are")
- Modify: `docs/decisions.md` (D-055 "Publishing, milestone 1": what was built, the spike, `COVER_FRAMES`, the sources line, frozen statuses, what waits for Redo)
- Modify: `docs/known-issues.md` (only if the work leaves a deferred finding)

- [ ] **Step 1:** `pnpm pipeline check` then `pnpm pipeline ready` on all nine posts: all `ready-for-review`, no errors; warnings listed in the log.
- [ ] **Step 2:** Docs as listed; `pnpm format:check` and `pnpm typecheck` pass.
- [ ] **Step 3: Commit** `docs: publishing milestone 1 built (D-055)`.
- [ ] **Step 4:** Fresh review of the branch `feat/publishing` against the spec (a reviewer subagent that has not seen this plan's execution), fixes in one pass, deferred ones in `docs/known-issues.md`, the log completed.
