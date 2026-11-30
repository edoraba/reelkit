# Publishing through Redo and Buffer: design

Date: 2026-11-30. Status: approved by Edoardo on 2026-11-30 ("approvo con fonti in didascalia"), then narrowed the same day: reelkit only generates ("su reelkit SOLO e unicamente generazione"), and the media live in Redo ("anche i vari pdf, mp4, jpg ecc staranno su redo"). Part of Phase 6 (publishing); it also replaces Phase 5 (the planner), whose review and calendar move to Redo. Decisions behind it: D-053 (Buffer Free for the three channels, the cover as the first frame) and the choices of 2026-11-30 below.

## Intent

Refattura's reels and carousels are ready (nine posts `ready-for-review`) and nothing publishes them yet. Edoardo wants them on Instagram, TikTok and the Refattura LinkedIn page, free, with many posts approved and scheduled at once, and the review and approval done in Redo Content, where Redergo's blog articles are already written, previewed, scheduled and published.

Redo Content is Redergo's headless CMS (`../redergo-hub`, module `content`): spaces, user-defined types, drafts with revisions, scheduling by a server sweep every minute, webhooks, an API usable with a personal token. It was built for websites: today it has no review state, no comments on documents, no preview inside Redo (the preview is an iframe of the space's site), no video player, and it publishes nowhere but its own delivery API. Edoardo: what is missing in Redo gets built there ("se manca qualcosa su redo lo possiamo sviluppare"), from a prompt he gives to a Claude session in that repository.

So the work is split in two, with a hard line between them:

- **reelkit** (this repository) only generates: scripts, voices, renders, covers, slides, the files to publish, and hands each post over to Redo as a draft with its media and texts. It keeps no editorial state (approved, scheduled, rejected, published) and, once a post is in Redo, no copy of its media in git.
- **Redo** stores the media, shows the post as it will look on each channel, lets a person send it back with a note or schedule it, and at the scheduled time hands it to Buffer, which publishes it on Instagram, TikTok and LinkedIn. The Redo side is described in the prompt `docs/superpowers/specs/2026-11-30-publishing-redo-prompt.md`.

## Goals

1. Every reel has a published video whose first frame is its designed cover, so Instagram, TikTok and LinkedIn show the cover in the grid without a cover upload (Buffer cannot upload one).
2. Every carousel has, besides its Instagram and TikTok slides, a PDF for LinkedIn's document post.
3. One command sends a `ready-for-review` post to Redo as a draft with its media and texts, and updates the same draft after a regeneration, without ever publishing or scheduling it.
4. Once every post is in Redo, the generated files (`out/`) leave git: they are build output, regenerated from the inputs; git keeps what generation needs (texts, scripts, plans, voices).
5. Edoardo can approve and schedule any number of posts at once in Redo, with no program of ours running at the posting time.
6. The guidelines and `CLAUDE.md` describe the new line: generation here, everything after the hand-off in Redo.

## Non-goals

- Publishing on any channel from reelkit: no Buffer, Instagram, TikTok or LinkedIn call from this repository.
- Reading Redo's editorial state back into the repository (scheduled, published, rejected, Buffer's outcome): it lives in Redo only.
- The Redo code: built in `redergo-hub` from the prompt, not here (that repository is read-only from here).
- The editorial calendar (which post on which day): Edoardo schedules in Redo; the folder dates stay placeholders and are never renamed.
- Analytics and retention numbers (later, they feed the rubric formats of D-038).
- Stories, Facebook, YouTube Shorts.
- Paid Buffer features: custom cover upload, first comment, hashtag manager.

## Anti-goals (failure even if it works)

- A post reaching a channel without a person's decision in Redo, or reelkit scheduling or publishing a document in Redo.
- A text edited by a person in Redo silently overwritten by a later push from reelkit.
- A media file of a post that exists only on one PC: before `out/` leaves git, every post's media are in Redo.
- The cover frame visible as a glitch at the start of the reel: as few frames as possible (Edoardo: "il meno possibile").
- A secret on disk or in the repository: the Redo token lives in Envergo (D-046).
- A paid service or a card on any account.

## Constraints

- Buffer Free (checked 2026-11-30, D-053): 3 channels, 10 scheduled posts per channel at a time, automatic publishing for Instagram business or creator accounts, TikTok business accounts and LinkedIn pages; media only as public HTTPS URLs reachable until the post goes out; no custom Reel cover, no frame choice, no first comment on Free. Instagram via Buffer: Reels 3 s to 15 min, 4:5 to 9:16, at most 300 MB, "share to feed" set before publishing; carousels up to 20 items, ratio 3:4 to 1.91:1 set by the first item; at most 5 hashtags in the caption.
- Redo Content (read 2026-11-30 in `redergo-hub`): field kinds text, richText, number, datetime, boolean, choice, media, gallery, reference, list, slug, url; media and gallery take image, video or file; MP4 and WebM up to 50 MB stored as uploaded (no transcoding, so frame 0 stays the cover), images up to 25 MB, PDF accepted; upload with a personal token through a presigned URL (up to 50 MB) or from an HTTPS URL; a token can create and write drafts and also publish and schedule (reelkit must not); an API write keeps a revision of the draft as it was, marked with the writer's source (`token` for a personal token, `connector` for the MCP connector), while the editor saves one at most every 10 minutes; status is derived (draft, scheduled, published, published_changed, withdrawn).
- The repository is public; reels, covers, slides and voices are in Git LFS today.
- Our files today: reels 1080x1920 H.264 30 fps with AAC, 28 to 32 s, 10 to 13 MB; covers 1080x1920 JPEG; carousels 6 or 7 slides, Instagram 1080x1350 and TikTok 1080x1920 JPEG.
- Determinism: renders, covers and slides come back the same from the same inputs, which is what lets `out/` leave git.

## Approaches

Earlier rounds (D-053): Instagram on its own API with a runner of ours (GitHub Actions, a PC's Task Scheduler, or by hand) and TikTok and LinkedIn on Buffer; Edoardo chose everything on Buffer and no runner of ours. Then three ways to split the work with Redo:

- **A. Redo for the review only**: reelkit sends drafts to Redo; a command run by hand reads the approved posts and queues them on Buffer with their date. Small Redo work, but Buffer Free holds 10 posts per channel, so a long batch needs the command run again later, by hand.
- **B. Redo does the review, the calendar and the hand-off** (chosen by Edoardo, 2026-11-30, "B, Redo fa tutto"): reelkit sends drafts; Redo previews them, a person schedules them, and at the time Redo's own sweep publishes the document and hands it to Buffer, which posts at once. No runner of ours (Redo's sweep already runs every minute), no 10-post limit (the calendar is in Redo), one Buffer connector that Redergo's blog can use too (LinkedIn posts via Buffer were planned for redergo.com and never built).
- **C. Redo later**: approval by hand in `post.json`, a command that queues on Buffer. No Redo work, the same 10-post limit, no shared preview.

The first version of B also read Redo's state back into `post.json` (`redo-pull`: approved, rejected, published, Buffer's outcome) and kept the media in Git LFS. Edoardo narrowed it: reelkit only generates, the media live in Redo. So there is no pull, and `out/` leaves git once the media are in Redo.

## Design

### The published reel: cover on frame 0

`pipeline cover <id>` keeps writing `out/cover.jpg` and `out/cover.json`, and now also writes `out/publish.mp4`: `out/reel.mp4` with the first `COVER_FRAMES` frames replaced by the cover. `COVER_FRAMES` is 1 (33 ms), one constant in `@reelkit/brand`; it becomes 3 if a platform does not show the cover on the first real post (D-053). Nothing shifts: same frame count, same audio, same timings.

How (from the spike of 2026-11-30): ffmpeg overlays the cover on the frames below `COVER_FRAMES`, converting the JPEG's full range to the video's limited range so the cover frame matches the reel's colors, re-encodes H.264 `yuv420p` at a quality close to the source (CRF 18 gave 10 to 12 MB), copies the audio, `+faststart`. `out/reel.mp4` is never changed: it stays the reel as rendered, the one `check` and the fingerprints know.

`out/cover.json` gains the fingerprint of `publish.mp4` (the reel's and the cover's hashes and `COVER_FRAMES`). `pipeline check` errors `publish-missing` or `publish-stale` on a reel, and `pipeline ready` asks for `pipeline cover` as it does for a stale cover. `--scale 0.5` never writes `publish.mp4`. `publish.mp4` never enters git (`.gitignore`): it goes to Redo.

The TikTok frame of D-051 (`tiktokCoverMs`, "drag the cover to 1.5 s") is no longer needed: `pipeline cover` stops printing it; the value stays in `cover.json` for a paid plan or a native API later. `guidelines/generation.md` drops "The video is never changed for the cover" for: the reel is never changed; the published copy carries the cover on its first frame.

### The LinkedIn document of a carousel

`pipeline carousel <id>` also writes `out/linkedin.pdf`: the Instagram slides (1080x1350) as pages, in order, with the post's `title` as the document title. LinkedIn shows a document post as a swipeable carousel, the native form of a carousel there. The PDF never enters git (`.gitignore`): it goes to Redo. Its staleness follows the Instagram slides (already fingerprinted against `carousel.json`). If the Buffer connector cannot post a document, Redo falls back to the Instagram slides as a multi-image post (at most 9 images on LinkedIn through Buffer; our carousels have 6 or 7). Since the LinkedIn post design (`docs/superpowers/specs/2026-11-30-linkedin-post-design.md`), a carousel reaches LinkedIn only through a LinkedIn post that reuses this PDF with its own text; the `carousel` type of Redo has no `document` field and publishes on Instagram and TikTok only.

TikTok gets the TikTok slides (1080x1920) as a photo post; Instagram the Instagram slides as a carousel.

### What git keeps

- **Kept** (what generation needs): `post.json`, `script.json`, `carousel.json`, `words.json`, `mascot.json`, `mouth.json`, `sound.json`, and the voices `voice.raw.wav` and `voice.wav` in Git LFS (Claude's call: a new TTS changes a voice Edoardo approved by ear and spends the Gemini free quota, so the voice is an input, not an output).
- **Not kept** (build output, in Redo): everything in a post's `out/` folder: `reel.mp4`, `publish.mp4`, `cover.jpg`, the slides, `linkedin.pdf`, and the records (`render.json`, `cover.json`, `check.json`). A fresh clone regenerates them with `render`, `cover` and `carousel`.
- **When**: `publish.mp4` and `linkedin.pdf` are ignored from the start. The outputs already in Git LFS leave git (`git rm --cached`, the `out/` folders in `.gitignore`, the LFS rules for `content/**` outputs dropped) only in milestone 2, after `redo-push` has put every post in Redo (anti-goal: no media on one PC only).

### Statuses

`PostStatus` becomes `idea`, `scripted`, `rendered`, `ready-for-review`, `sent` (Claude's call, from "SOLO generazione"). `approved`, `rejected` and `published` leave the schema: they are Redo's states. `post.note` leaves too: a request for changes and its note live in Redo, and `redo-push` prints the note when it updates a document that has one.

- `render`, `cover` and `carousel` set `rendered` as today; `ready` sets `ready-for-review`; `redo-push` sets `sent`. Any status can go back to `rendered` with a new render: the only guard on a scheduled or published post is in `redo-push`, which reads the document's state in Redo before writing.
- The nine existing posts are `ready-for-review` and stay so.

### The Redo space and its two types

One space, slug `refattura-social`, name "Refattura social", locale `it`, house rule no em dash, created on the Redo side. Two types, `reel` and `carousel`, created on the Redo side from presets, with these fields (the contract between the two repositories; Redo may add fields, for example a caption per channel, and reelkit ignores what it does not write):

| apiName         | Kind                     | reel     | carousel | Written by reelkit from                                                    |
| --------------- | ------------------------ | -------- | -------- | -------------------------------------------------------------------------- |
| `reelkitId`     | text                     | required | required | the post id (folder name), never changed                                   |
| `title`         | text                     | required | required | `post.title` (internal title)                                              |
| `caption`       | text, multi-line         | required | required | `post.caption`                                                             |
| `hashtags`      | list of text             | required | required | `post.hashtags` (3 to 5, with `#`)                                         |
| `video`         | media, video             | required | -        | `out/publish.mp4`                                                          |
| `cover`         | media, image             | required | -        | `out/cover.jpg` (for the preview and the grid; Buffer does not use it)     |
| `slides`        | gallery, image           | -        | required | `out/ig/*.jpg` in order (Instagram)                                        |
| `slidesTiktok`  | gallery, image           | -        | required | `out/tiktok/*.jpg` in order                                                |
| `rubric`        | text                     | required | required | `post.rubric`                                                              |
| `goal`          | choice `signup`,`inform` | required | required | `post.goal`                                                                |
| `sourceLine`    | text                     | optional | optional | `post.sourceLine` (published after the caption, see "Sources")             |
| `sources`       | richText                 | optional | optional | `post.sources` as a list of links with their check date                    |
| `suggestedDate` | datetime                 | optional | optional | `post.date` at 00:00 Europe/Rome (a placeholder, shown as a hint)          |
| `reviewNotes`   | richText                 | optional | optional | the warnings of `out/check.json`, one line each, so the reviewer sees them |

`sources` and `reviewNotes` are for the reviewer and are never published. The channels a post goes to, the per-channel captions, the review state and Buffer's outcome are Redo's fields, written and shown by Redo.

### `pipeline redo-push <id>` (milestone 2)

Sends one post to Redo as a draft. Refused unless the post is `ready-for-review` (so after `pipeline ready`, which already needs fresh renders, covers and no check errors). Steps:

1. Reads the Redo token (`REDO_API_TOKEN`, Edoardo's personal token with write scope) and the Redo API origin through `secret()` (D-046); checks that the space and both types exist with the fields above, and stops with what is missing otherwise.
2. Finds the document by `post.redo.documentId`, or creates a draft of the post's type. A document that is scheduled or published is never written: the push stops and says to unschedule it in Redo first.
3. If a person edited the draft since reelkit's last write, stops and prints, field by field, Redo's value next to the repository's, unless `--force`; Claude then carries the person's edits into `post.json` and pushes again. How: Redo cannot tell reelkit's writes from a person's by the revision source (a personal token writes as `token`, and the editor saves a revision at most every 10 minutes), so `post.redo.fields` keeps the SHA-256 of the value reelkit last wrote in each field, and the push compares it with the draft's current value.
4. Uploads each media file whose SHA-256 is not already in `post.redo.assets` (presigned upload, up to 50 MB), waits until Redo reports the asset `ready`, and keeps `sha256 -> assetId` in `post.redo.assets`. Unchanged files are never uploaded twice.
5. Writes the fields, records `post.redo = { documentId, pushedAt, fields, assets }` with `writeJson`, and sets the status `sent`.
6. If the document has a request for changes, prints its note and calls Redo's explicit "changes made" action (see the prompt), which clears it: the post is back in review.
7. Never calls publish, schedule, unschedule or withdraw.

`--dry-run` prints what would be created, uploaded and written.

### Where the posting time comes from

Edoardo picks date and time in Redo when he schedules. `suggestedDate` shows the folder date as a hint; no default hour in reelkit.

### Sources

Buffer Free has no first comment, so the sources line moves to the end of the caption (Edoardo, 2026-11-30: "fonti in didascalia"):

- `post.json`: `firstComment` is renamed `sourceLine`, the same text ("Fonte: ..." or "Fonti: ..."), on the nine existing posts too.
- Published text on every channel, composed by Redo: the channel's caption (or `caption`), a blank line, `sourceLine`, a blank line, the hashtags.
- `guidelines/generation.md`: the caption's last line before the hashtags is the sources line, short, the source's name and edition or date, no URL (links are not clickable in Instagram and TikTok captions); the full list with URLs stays in `sources`, shown to the reviewer in Redo.
- `pipeline check`: `sourceLine` goes through the checks of every published text (jargon, em dash, style); an error when caption, sources line and hashtags together pass 2200 characters (the Instagram and TikTok limit); a warning when a post has `sources` and no `sourceLine`.

### Rules, docs and the token

- `guidelines/generation.md`: the published reel carries the cover on frame 0 (replaces the TikTok frame rule and "The video is never changed for the cover"); LinkedIn gets the carousel as a document; captions are the same on the three channels unless Redo has a per-channel one.
- `CLAUDE.md`: reelkit only generates; the post's way after `ready-for-review` (`redo-push`, then Redo and Buffer); the statuses; what git keeps; Phase 5 and 6 rows (the planner is Redo; publishing is Redo and Buffer); the rule that Claude never schedules, publishes, unschedules or withdraws a Redo document, from the pipeline or from the Redo connector. `docs/brief.md` stays as written; the decision records the change.
- `docs/decisions.md`: a new decision when each milestone is built.
- Envergo, project `reelkit`, env `dev`: `REDO_API_TOKEN` (created by Edoardo in Redo, write scope) and `REDO_API_URL`; `SecretName` grows by these two (milestone 2).

### Two milestones

The Redo half is not designed yet, so the work comes in two parts:

1. **Now**: `publish.mp4` and `COVER_FRAMES`, `linkedin.pdf` (both ignored by git), `sourceLine` (renamed on the nine posts, with its checks), the statuses (`sent`, no editorial states, no `note`), the `redo` field of `post.json`, `check` and `ready` on the new files, the guideline and `CLAUDE.md` changes that do not depend on Redo.
2. **When Redo has shipped its half**: `redo-push`, built on the shapes the Redo session reports (the review state and its "changes made" action, the document state); this spec is updated first if they differ from the contract above. Then every post pushed, and `out/` out of git.

### Verification

No unit tests beyond what the schema needs. Checked by running it: `publish.mp4` of the five reels (frame 0 is the cover, frame 1 is frame 1 of the reel, same frame count and duration, audio bit-identical); the four PDFs (page count and size, the same bytes twice); `git status` shows neither file; `redo-push --dry-run` then a real push of one reel and one carousel into the space, read back with Redo's API; a second push with nothing changed uploads nothing; an edit made in Redo stops the next push. The first real publication on each channel checks the cover frame (1 frame, or 3).

## Left to the builder

- The exact ffmpeg arguments (encoder preset, range conversion), checked by extracting frames 0 and 1 and comparing colors with `out/cover.jpg` and the reel.
- The PDF library (a small dependency of `packages/pipeline`, pure JavaScript, MIT or similar) and its page size in points.
- Names of the TypeScript modules, the Redo HTTP client (plain `fetch`), retries and timeouts, the shape of the printed output.
- How `sources` is formatted in Redo's rich text.
- Whether `redo-push` waits for `ready` assets with polling or a single check with a clear retry message.
- Redo's API origin (asked to Edoardo when he creates the token, milestone 2).

## Answered by Edoardo (2026-11-30)

- The sources are published, as the caption's last line before the hashtags (`sourceLine`).
- reelkit only generates; the media live in Redo. This replaced `redo-pull`, the mirrored editorial states and the rejected post brought back by `ready` of the first version.
