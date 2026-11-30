# Known issues

Small problems found and deferred on purpose: none of them is visible in the reels rendered so far. Fix them when they show up in a reel or when the code around them changes. Remove an entry once it is fixed (the commit is the record).

## Outside this repository

- **Question rule and lowercase, in Redo.** The style rule `question` of Redo's `ai-style.ts` (`redergo-hub`, `apps/api/src/modules/content/checks/ai-style.ts`) uses `\p{Lu}` with the `i` flag, which also matches lowercase letters, so "...va bene? forse" counts as a question answered at once. Fixed in reelkit's port (`packages/pipeline/src/check/style.ts`, 2026-11-25); `redergo-hub` is read-only from here, fix it there in its own session.

## Reel covers and grid (D-051 review, deferred)

- **The grid shows the oldest posts.** `pipeline grid` sorts by date and keeps the first `--count` (12): with more posts and no `--from` it shows the oldest twelve, not the top of the profile; take the last `count` when `--from` is absent. A `--count` that is not a number gives "No posts to show".
- **A draft breaks the grid.** A reel with only `post.json`, or a carousel without `carousel.json`, stops `pipeline grid` with "Missing script.json": show it as a gray tile with a finding, as a missing image.
- **The cover's calendar year is not fingerprinted.** The year of a calendar card comes from `post.date`, outside the cover's inputs: setting the real publication date can change the calendar on the cover without `cover-stale` (the reel's render fingerprint has the same gap). Hash the year with the cover block.
- **`ready` names one stale thing at a time.** It looks at the cover only once the render is fresh, so after a script edit the cover comes up only after a second `ready`; print both.
- **A neighbor pair is reported twice.** `gridFindings` reports two neighbors with the same palette in each three-post window that holds them; report the pair once.
- **An orphaned comment.** In `packages/brand/src/stage.ts` the "Height of each inline card" comment now sits above `cardSettleFrames`, not above `CARD_HEIGHT`.
- **Import order.** In `packages/pipeline/src/check/check.ts` the `headlineTimes` import and re-export sit apart from the other imports.
- **Settle frames copied by hand.** `cardSettleFrames` repeats the scene kit's timings (the exit and the counter's thump are now shared constants, the rest is not): if the kit changes, the TikTok frame drifts. Low impact while the "400 ms before the end" rule applies.

## Publishing, milestone 1 (D-055 review, deferred)

- **Uneven severity of the cover checks.** A stale `cover.jpg` is a warning that hides the publish check, a fresh cover with a stale `publish.mp4` is an error: `check` exits 0 when both are stale and 1 in the milder case (`ready` refuses both). The `publish.mp4` branch of `ready`'s message never runs, because `check` errors first.
- **Implicit color matrix.** `writePublishVideo` converts only the range; ffmpeg's own scaler turns the cover from BT.601 to BT.709 (frame 0 within about one level of the ideal). Naming `in_color_matrix=bt601:out_color_matrix=bt709` in the same `scale` would not depend on ffmpeg's negotiation; the looped JPEG is also converted at every frame of the reel for one frame used.
- **Two names for one source.** The Agenzia delle Entrate guide is "guida alle fatture elettroniche v1.10" in five sources lines and "Guida alla compilazione delle fatture elettroniche v1.10" in two (12-02, 12-23); the Lo risolve line is not a "Fonte: ..." line. Published text: Edoardo's call.
- **A byte order mark breaks a JSON file.** Every JSON of a post is read with `JSON.parse` on the UTF-8 text, which refuses a leading byte order mark ("is not valid JSON"); Windows PowerShell 5.1 writes one with `Set-Content -Encoding utf8`. Editors and Prettier write none; strip it on read if a file ever comes that way (found building the LinkedIn post, D-057).
- **`ready` demotes `sent`.** Running `ready` on a `sent` post with nothing stale moves it back to `ready-for-review`; harmless while the push skips unchanged files (milestone 2).
