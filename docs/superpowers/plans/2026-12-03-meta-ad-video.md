# Meta ad video Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** an ad is content of its own in `content/ads/<id>/`, made with the reel pipeline, and the first one (Edoardo's outline for the Meta lead campaign) is rendered as a 9:16 video and a 4:5 copy, checked and `ready-for-review`.

**Architecture:** `format: "ad"` in `post.json`; `postPaths` resolves `content/ads/<id>` before `content/posts/<id>`, so every per-post command works and every scanner of `content/posts` ignores ads; `render` of an ad also writes `out/feed-4x5.mp4` (ffmpeg crop); `check` and `ready` get the ad's few rules.

**Tech Stack:** TypeScript (tsx CLI), Zod, Remotion 4.0.544, ffmpeg from `tools/`, Gemini TTS (one request).

**Spec:** `docs/superpowers/specs/2026-12-03-meta-ad-video-design.md`

## Global Constraints

- Everything in the repo in English; the ad's copy (voice, screen, cards, caption, sources line) in Italian.
- Never the em dash (U+2014) anywhere; the pre-commit guard blocks it.
- No reference to Claude or Anthropic and no `Co-Authored-By` in commits; small descriptive commits on `feat/meta-ad-video`.
- `pnpm`, never `npm`. Minimal tests: verify with `pnpm typecheck`, real commands, real renders and extracted frames.
- Colors and geometry from `@reelkit/brand`, never written by hand in a component or a command.
- JSON the pipeline keeps in git written with `writeJson`; Prettier on hand-written `post.json` and `script.json` before `tts`/`align`.
- One Gemini request for the voice (D-029); any change to an approved voice goes to Edoardo as a sample first.
- Ad rules from the spec: voice 15 to 30 s; no "refattura.it" CTA rule; no cover, rubric or hashtags; feed copy = centered 1080x1350 at y 285; text above y 1248 (Meta's bottom 35%).
- Every decision taken on Edoardo's behalf goes in `docs/superpowers/plans/2026-12-03-meta-ad-video-log.md`.

## Review Focus

- An id that exists in both `content/posts` and `content/ads`: every command stops with a clear error naming both folders (Task 1, Step 3).
- A half-size render of an ad (`--scale 0.5`) never writes `out/feed-4x5.mp4`, `out/render.json` or the status (Task 2, Step 5).
- An ad whose `reel.mp4` changed after its 4:5 copy (or whose copy is missing) is not ready, with the command that fixes it (Task 2, Step 6).
- `cover`, `carousel` and `linkedin` on an ad stop with a message, never a stack trace from a missing file (Task 1, Step 4).
- `pnpm pipeline grid` and the LinkedIn duplicate check never see the ad: grid output unchanged with the ad present (Task 4, Step 10).

---

### Task 1: The ad format and its folder

**Files:**

- Modify: `packages/schema/src/post.ts` (`PostFormat`)
- Modify: `packages/pipeline/src/post/post.ts` (`postPaths`)
- Modify: `packages/pipeline/src/cli.ts` (`render`, `cover` cases, header comment)
- Modify: `packages/pipeline/src/post/carousel.ts`, `packages/pipeline/src/post/linkedin.ts` only if their format guard does not already name the format (it does: leave them)

**Interfaces:**

- Produces: `PostFormat` includes `'ad'`; `postDir(id: string): string` exported from `post/post.ts`; `postPaths(id).feed` (`<dir>/out/feed-4x5.mp4`).

- [ ] **Step 1:** Add `'ad'` to `PostFormat` with a doc line: an ad for the paid campaigns, in `content/ads/`, never sent to Redo (D-059).
- [ ] **Step 2:** In `post/post.ts` add `export function postDir(id: string): string`: `content/ads/<id>` when that folder exists, else `content/posts/<id>`; when both exist throw `` `${id} exists in content/posts and in content/ads: rename one` ``. `postPaths` uses it and adds `feed: path.join(dir, 'out', 'feed-4x5.mp4')`. Update the doc comment of `postPaths` (a post or an ad folder).
- [ ] **Step 3:** Verify the both-folders error: `mkdir content/ads/2026-11-24-td17-servizi-esteri` then `pnpm pipeline check 2026-11-24-td17-servizi-esteri`. Expected: `error: 2026-11-24-td17-servizi-esteri exists in content/posts and in content/ads: rename one`. Remove the folder.
- [ ] **Step 4:** In `cli.ts`: `render` accepts `reel` and `ad`; `cover` refuses an ad with `` `${id} is an ad: it has no cover, the ads team picks a frame in Ads Manager` ``. Header comment: per post or ad (`content/posts/<id>/` or `content/ads/<id>/`), and the ad's extra output in the `render` line. `carousel` and `linkedin` already throw "<id> is a <format>, not a ..." on a wrong format: confirm by reading `post/carousel.ts:67` and `post/linkedin.ts:67`.
- [ ] **Step 5:** `pnpm typecheck`. Expected: no errors. (Exhaustive `switch`es on the format, if any, now fail here: give `ad` the reel's branch where it renders and the refusal where it does not.)
- [ ] **Step 6:** Commit `feat(schema): the ad format, in content/ads`.

### Task 2: The 4:5 copy and the ad's ready gate

**Files:**

- Modify: `packages/brand/src/format.ts` (`feedCrop`)
- Create: `packages/pipeline/src/post/feed.ts`
- Modify: `packages/pipeline/src/post/post.ts` (`renderPost`)
- Modify: `packages/pipeline/src/cli.ts` (`ready`)
- Modify: `.gitignore`

**Interfaces:**

- Consumes: `postPaths(id).feed`, `postPaths(id).reel`, `postPaths(id).renderRecord` (Task 1).
- Produces: `feedCrop = { width: 1080, height: 1350, top: 285 } as const` in `@reelkit/brand`; in `post/feed.ts`: `feedInputsOf(id: string): string`, `writeFeedVideo(id: string): void`, `staleFeed(id: string): boolean`.

- [ ] **Step 1:** `feedCrop` in `format.ts`, with its doc: the centered 4:5 band of the 9:16 frame that Meta's feeds show (y 285 to 1635); the 4:5 copy of an ad.
- [ ] **Step 2:** `post/feed.ts`, modeled on `post/publish.ts`: `feedInputsOf` hashes `reel.mp4` plus the three `feedCrop` values (16 hex chars); `writeFeedVideo` writes through `out/feed-4x5.tmp.mp4` with ffmpeg `-vf crop=1080:1350:0:285` (from `feedCrop`), `libx264 -crf 18 -preset medium -pix_fmt yuv420p`, BT.709 tags kept (`-colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv`), `-c:a copy`, `+faststart`, then renames; throws with ffmpeg's stderr; `staleFeed` is true when the file is missing or `out/render.json` has no `feed` equal to `feedInputsOf(id)`.
- [ ] **Step 3:** `renderPost`: after a full-size render of an ad (`loadPostJson(id).format === 'ad'`), call `writeFeedVideo(id)` and write `out/render.json` as `{ inputs, feed: feedInputsOf(id) }`; log `-> content/ads/<id>/out/feed-4x5.mp4`. Reels unchanged (no `feed` key).
- [ ] **Step 4:** `ready` in `cli.ts`: for an ad, `stale` is `staleRender(id)`, else `'feed-4x5.mp4'` when `staleFeed(id)`; the message for it: `` `render: out/feed-4x5.mp4 is missing or older than out/reel.mp4, run \`pipeline render ${id}\`` ``. The cover gate stays reel-only.
- [ ] **Step 5:** `.gitignore`: `/content/ads/*/out/feed-4x5.mp4`, `/content/ads/*/out/feed-4x5.tmp.mp4` (with the publish lines: a copy made from the reel, not in git) and `content/ads/*/review/` (with the posts' review line). Verified in Task 4 (Step 6: a `--scale 0.5` render leaves no `feed-4x5.mp4`, no `render.json` and the status unchanged).
- [ ] **Step 6:** Verified in Task 4 (Step 9): delete `out/feed-4x5.mp4` of the rendered ad, run `pnpm pipeline ready <id>`. Expected: the feed message and `not ready: status stays rendered`; then `pnpm pipeline render <id>` writes it again.
- [ ] **Step 7:** `pnpm typecheck`, then commit `feat(pipeline): the 4:5 feed copy of an ad, and its ready gate`.

### Task 3: The ad's checks

**Files:**

- Modify: `packages/pipeline/src/check/check.ts` (`RULES`, `checkPost`)
- Modify: `packages/pipeline/src/check/copy.ts` (`checkFormatFields`, `checkCaption`)

**Interfaces:**

- Consumes: `PostFormat` `'ad'` (Task 1).
- Produces: `RULES.ad = { minVoiceMs: 15_000, maxVoiceMs: 30_000 }`; finding code `hashtags-ad`.

- [ ] **Step 1:** `checkFormatFields`: for an ad, `audience-not-linkedin` and `goal-linkedin` as for a reel, no `rubric-missing`, and `hashtags-ad` (error) when it has any hashtag: "an ad has no hashtags: the ads team writes the ad's text".
- [ ] **Step 2:** `checkCaption`: the `caption-question` warning only when the format is not `ad` (the caption of an ad is a proposed primary text); `caption-first-line` stays (Meta shows about 125 characters).
- [ ] **Step 3:** `checkPost`: `const ad = post.format === 'ad'`; no `checkCover` for an ad (no cover, no published copy); no `cta` rule for an ad (its action is the form); `voice-length` against `RULES.ad` for an ad, with the same message shape. Everything else as for a reel.
- [ ] **Step 4:** `pnpm typecheck`; `pnpm pipeline check 2026-11-24-td17-servizi-esteri` gives the same findings as `out/check.json` in git (`git diff --stat` on that file shows no change).
- [ ] **Step 5:** Commit `feat(pipeline): the checks of an ad`.

### Task 4: The ad

**Files:**

- Create: `content/ads/2026-12-03-meta-autofatture-in-azienda/post.json`, `script.json`, then the pipeline's files
- Create: `docs/superpowers/plans/2026-12-03-meta-ad-video-log.md`

**Interfaces:**

- Consumes: Tasks 1 to 3.

- [ ] **Step 1:** Re-read `guidelines/generation.md` and `brand.md`. Write `script.json` from the spec's beat table (b01 to b09, Edoardo's words, "in pochi secondi" out). Invoice cards: OpenAI Ireland Ltd (Irlanda, reverse charge wording of Refattura's guide) on b01, moving on frame 0; Figma, Inc. in dollars (`currency: "USD"`, as in `2026-12-11-storie-fattura-in-dollari`) on b03 with `at` on its first content word. App beats b05 (`upload`, mascot `upload` on "documenti"), b06 (`processing`), b07 (`review`, `focus: "button"`).
- [ ] **Step 2:** Write `post.json`: `format: "ad"`, `goal: "signup"`, `status: "scripted"`, `date: "2026-12-03"`, `title` (the ad's name), `caption` (a proposed primary text, its first line within 125 characters, no em dash, the copy rules), `hashtags: []`, `sourceLine` and `sources`: Refattura's docs for the product claims (upload of the PDF, the data read, the check before creating), refattura.it/pricing for the free trial without card (checked today, on the page or in `../refattura`), and the OpenAI and Figma sources of `2026-12-09-autofattura-si-o-no` re-checked today. Prettier on both files.
- [ ] **Step 3:** `pnpm pipeline check <id>` before any voice: the copy findings only (style, jargon, suppliers); fix the copy until no error is about text; `stale-words` is expected.
- [ ] **Step 4:** `pnpm pipeline tts <id>` (one Gemini request), `pnpm pipeline align <id>`. Read the printed words: every word heard or close; voice between 15 and 30 s; pace at least 3.4 words per second.
- [ ] **Step 5:** `pnpm pipeline lipsync <id>`, `pnpm pipeline mascot <id>` (no problems), `pnpm pipeline sound <id>`.
- [ ] **Step 6:** `pnpm pipeline render <id> --scale 0.5`. Expected: the file in `packages/pipeline/out/render/`, no `content/ads/<id>/out/feed-4x5.mp4`, no `out/render.json`, status still `scripted`.
- [ ] **Step 7:** Contact sheets of the half-size render with ffmpeg from `tools/` at the hook (frame 0 and 45), each beat's middle, the app states and the closing; the safe lines drawn on the sheet only (y 269 and 1248 at full scale). Check: no text below y 1248 or above y 269; the hook card moving on frame 0; headlines readable; the mascot never on the text. Fix and re-render, at most 3 rounds.
- [ ] **Step 8:** `pnpm pipeline render <id>` (full size). Expected: `out/reel.mp4`, `out/feed-4x5.mp4` (1080x1350, `ffprobe` shows the same duration and an audio stream), status `rendered`. Contact sheet of the 4:5 copy: headline, cards and mascot inside it.
- [ ] **Step 9:** `pnpm pipeline check <id>`: no errors (loudness -14 ±1 LUFS, return transcription at least 90%). Then the stale test of Task 2 Step 6, then `pnpm pipeline ready <id>` -> `ready-for-review`.
- [ ] **Step 10:** `pnpm pipeline grid` output unchanged with the ad present (no ad tile, same findings as before).
- [ ] **Step 11:** Log every call taken for Edoardo (card data, gestures, crop offset, caption, name) in the log file. Commit `content: the first Meta ad, autofatture in azienda` (the ad's folder, the log).

### Task 5: Docs, review, hand-over

**Files:**

- Modify: `docs/decisions.md` (D-059), `guidelines/generation.md` (section "Ads"), `CLAUDE.md` (intro line, commands `render`/`check`/`ready`, structure, "How an ad is made", "Where we are"), `docs/superpowers/plans/2026-12-03-meta-ad-video-log.md`

- [ ] **Step 1:** D-059: why (the task), what (format, folder, 4:5 copy, checks), the ad, what was measured (voice, LUFS, check), Meta's safe zone from third-party guides.
- [ ] **Step 2:** `generation.md`, "Ads (D-059)": an ad is not a post; where it lives; how it is made (the reel's commands, `render` writes the 4:5 copy, no `cover`); its rules (15 to 30 s of voice, the CTA is the form, text above y 1248, no Meta invoice on screen in a Meta ad, no hashtags, the caption a proposed primary text); what the ads team gets (`out/reel.mp4` for Reels and Stories, `out/feed-4x5.mp4` for Feeds).
- [ ] **Step 3:** `CLAUDE.md` lines above; `pnpm format:check` and `pnpm guard` green.
- [ ] **Step 4:** A fresh reviewer on the branch (`git diff main...feat/meta-ad-video`) with the spec; fix what it finds or log why not.
- [ ] **Step 5:** Commit `docs: the Meta ad, how an ad is made (D-059)`; tell Edoardo where the two files are and offer to attach them to the Redo task.
