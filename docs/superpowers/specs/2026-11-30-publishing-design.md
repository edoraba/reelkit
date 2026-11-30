# Publishing through Redo and Buffer: design

Date: 2026-11-30. Status: approved by Edoardo on 2026-11-30 ("approvo con fonti in didascalia"): the sources are published at the end of the caption (below), and `ready` brings a rejected post back to review. Part of Phase 6 (publishing); it also takes over the review part of Phase 5 (the planner), which moves to Redo. Decisions behind it: D-053 (Buffer Free for the three channels, the cover as the first frame) and the choice of 2026-11-30 below (Redo does the review, the calendar and the hand-off to Buffer).

## Intent

Refattura's reels and carousels are ready (nine posts `ready-for-review`) and nothing publishes them yet. Edoardo wants them on Instagram, TikTok and the Refattura LinkedIn page, free, with many posts approved and scheduled at once, and the review and approval done in Redo Content, where Redergo's blog articles are already written, previewed, scheduled and published.

Redo Content is Redergo's headless CMS (`../redergo-hub`, module `content`): spaces, user-defined types, drafts with revisions, scheduling by a server sweep every minute, webhooks, an API usable with a personal token. It was built for websites: today it has no review state, no comments on documents, no preview inside Redo (the preview is an iframe of the space's site), no video player, and it publishes nowhere but its own delivery API. Edoardo: what is missing in Redo gets built there ("se manca qualcosa su redo lo possiamo sviluppare"), from a prompt he gives to a Claude session in that repository.

So the work is split in two:

- **reelkit** (this repository) produces the files to publish and sends each post to Redo as a draft; later it reads back what happened (scheduled, published, sent back with a note) into `post.json`.
- **Redo** shows the post as it will look on each channel, lets a person send it back with a note or schedule it, and at the scheduled time hands it to Buffer, which publishes it on Instagram, TikTok and LinkedIn. The Redo side is described in the prompt `docs/superpowers/specs/2026-11-30-publishing-redo-prompt.md`.

## Goals

1. Every reel has a published video whose first frame is its designed cover, so Instagram, TikTok and LinkedIn show the cover in the grid without a cover upload (Buffer cannot upload one).
2. Every carousel has, besides its Instagram and TikTok slides, a PDF for LinkedIn's document post.
3. One command sends a `ready-for-review` post to Redo as a draft with its media and texts, and updates the same draft after a regeneration, without ever publishing or scheduling it.
4. One command reads the state of the posts in Redo into `post.json`: scheduled (approved, with its time), sent back (rejected, with the note), published (with what Buffer reported per channel), and the texts a person changed in Redo.
5. Edoardo can approve and schedule any number of posts at once in Redo, with no program of ours running at the posting time.
6. The guidelines and `CLAUDE.md` describe the new way a post goes from `ready-for-review` to the channels.

## Non-goals

- Publishing on any channel from reelkit: no Buffer, Instagram, TikTok or LinkedIn call from this repository.
- The Redo code: built in `redergo-hub` from the prompt, not here (that repository is read-only from here).
- The editorial calendar (which post on which day): Edoardo schedules in Redo; the folder dates stay placeholders and are never renamed.
- Analytics and retention numbers (later, they feed the rubric formats of D-038).
- Stories, Facebook, YouTube Shorts.
- Paid Buffer features: custom cover upload, first comment, hashtag manager.

## Anti-goals (failure even if it works)

- A post reaching a channel without a person's decision in Redo, or reelkit scheduling or publishing a document in Redo (it moves a post at most to `ready-for-review`, CLAUDE.md).
- A text edited by a person in Redo silently overwritten by a later push from reelkit.
- `post.json` telling a different story from Redo (approved in one, rejected in the other) after a pull.
- The cover frame visible as a glitch at the start of the reel: as few frames as possible (Edoardo: "il meno possibile").
- A secret on disk or in the repository: the Redo token lives in Envergo (D-046).
- A paid service or a card on any account.

## Constraints

- Buffer Free (checked 2026-11-30, D-053): 3 channels, 10 scheduled posts per channel at a time, automatic publishing for Instagram business or creator accounts, TikTok business accounts and LinkedIn pages; media only as public HTTPS URLs reachable until the post goes out; no custom Reel cover, no frame choice, no first comment on Free. Instagram via Buffer: Reels 3 s to 15 min, 4:5 to 9:16, at most 300 MB, "share to feed" set before publishing; carousels up to 20 items, ratio 3:4 to 1.91:1 set by the first item; at most 5 hashtags in the caption.
- Redo Content (read 2026-11-30 in `redergo-hub`): field kinds text, richText, number, datetime, boolean, choice, media, gallery, reference, list, slug, url; media and gallery take image, video or file; MP4 and WebM up to 50 MB stored as uploaded (no transcoding, so frame 0 stays the cover), images up to 25 MB, PDF accepted; upload with a personal token through a presigned URL (up to 50 MB) or from an HTTPS URL; a token can create and write drafts and also publish and schedule (reelkit must not); an API write keeps a revision of the draft as it was, marked with the writer's source (`token` for a personal token, `connector` for the MCP connector), while the editor saves one at most every 10 minutes; status is derived (draft, scheduled, published, published_changed, withdrawn).
- The repository is public; reels, covers and slides are in Git LFS.
- Our files today: reels 1080x1920 H.264 30 fps with AAC, 28 to 32 s, 10 to 13 MB; covers 1080x1920 JPEG; carousels 6 or 7 slides, Instagram 1080x1350 and TikTok 1080x1920 JPEG.
- Determinism and files as the source of truth (D-005): what Redo decided is mirrored into `post.json` and committed.

## Approaches

Earlier rounds (D-053): Instagram on its own API with a runner of ours (GitHub Actions, a PC's Task Scheduler, or by hand) and TikTok and LinkedIn on Buffer; Edoardo chose everything on Buffer and no runner of ours. Then three ways to split the work with Redo:

- **A. Redo for the review only**: reelkit sends drafts to Redo; a command run by hand reads the approved posts and queues them on Buffer with their date. Small Redo work, but Buffer Free holds 10 posts per channel, so a long batch needs the command run again later, by hand.
- **B. Redo does the review, the calendar and the hand-off** (chosen by Edoardo, 2026-11-30, "B, Redo fa tutto"): reelkit sends drafts; Redo previews them, a person schedules them, and at the time Redo's own sweep publishes the document and hands it to Buffer, which posts at once. No runner of ours (Redo's sweep already runs every minute), no 10-post limit (the calendar is in Redo), one Buffer connector that Redergo's blog can use too (LinkedIn posts via Buffer were planned for redergo.com and never built).
- **C. Redo later**: approval by hand in `post.json`, a command that queues on Buffer. No Redo work, the same 10-post limit, no shared preview.

## Design

### The published reel: cover on frame 0

`pipeline cover <id>` keeps writing `out/cover.jpg` and `out/cover.json`, and now also writes `out/publish.mp4`: `out/reel.mp4` with the first `COVER_FRAMES` frames replaced by the cover. `COVER_FRAMES` is 1 (33 ms), one constant in `@reelkit/brand`; it becomes 3 if a platform does not show the cover on the first real post (D-053). Nothing shifts: same frame count, same audio, same timings.

How (from the spike of 2026-11-30): ffmpeg overlays the cover on the frames below `COVER_FRAMES`, converting the JPEG's full range to the video's limited range so the cover frame matches the reel's colors, re-encodes H.264 `yuv420p` at a quality close to the source (CRF 18 gave 10 to 12 MB), copies the audio, `+faststart`. `out/reel.mp4` is never changed: it stays the reel as rendered, the one `check` and the fingerprints know.

`out/cover.json` gains the fingerprint of `publish.mp4` (the reel's and the cover's hashes and `COVER_FRAMES`). `pipeline check` errors `publish-missing` or `publish-stale` on a reel, and `pipeline ready` asks for `pipeline cover` as it does for a stale cover. `--scale 0.5` never writes `publish.mp4`. `publish.mp4` is in Git LFS like every `.mp4`.

The TikTok frame of D-051 (`tiktokCoverMs`, "drag the cover to 1.5 s") is no longer needed: `pipeline cover` stops printing it; the value stays in `cover.json` for a paid plan or a native API later. `guidelines/generation.md` drops "The video is never changed for the cover" for: the reel is never changed; the published copy carries the cover on its first frame.

### The LinkedIn document of a carousel

`pipeline carousel <id>` also writes `out/linkedin.pdf`: the Instagram slides (1080x1350) as pages, in order, with the post's `title` as the document title. LinkedIn shows a document post as a swipeable carousel, the native form of a carousel there. The PDF is in Git LFS (a new `content/**/*.pdf` rule). Its staleness follows the Instagram slides (already fingerprinted against `carousel.json`). If the Buffer connector cannot post a document, Redo falls back to the Instagram slides as a multi-image post (at most 9 images on LinkedIn through Buffer; our carousels have 6 or 7).

TikTok gets the TikTok slides (1080x1920) as a photo post; Instagram the Instagram slides as a carousel.

### The Redo space and its two types

One space, slug `refattura-social`, name "Refattura social", locale `it`, house rule no em dash, created on the Redo side. Two types, `reel` and `carousel`, created on the Redo side from presets, with these fields (the contract between the two repositories; Redo may add fields, for example a caption per channel, and reelkit ignores what it does not write):

| apiName         | Kind                     | reel     | carousel | Written by reelkit from                                                    |
| --------------- | ------------------------ | -------- | -------- | -------------------------------------------------------------------------- |
| `reelkitId`     | text                     | required | required | the post id (folder name), never changed                                   |
| `title`         | text                     | required | required | `post.title` (internal title, and the LinkedIn document title)             |
| `caption`       | text, multi-line         | required | required | `post.caption`                                                             |
| `hashtags`      | list of text             | required | required | `post.hashtags` (3 to 5, with `#`)                                         |
| `video`         | media, video             | required | -        | `out/publish.mp4`                                                          |
| `cover`         | media, image             | required | -        | `out/cover.jpg` (for the preview and the grid; Buffer does not use it)     |
| `slides`        | gallery, image           | -        | required | `out/ig/*.jpg` in order (Instagram; LinkedIn fallback)                     |
| `slidesTiktok`  | gallery, image           | -        | required | `out/tiktok/*.jpg` in order                                                |
| `document`      | media, file              | -        | required | `out/linkedin.pdf`                                                         |
| `rubric`        | text                     | required | required | `post.rubric`                                                              |
| `goal`          | choice `signup`,`inform` | required | required | `post.goal`                                                                |
| `sourceLine`    | text                     | optional | optional | `post.sourceLine` (published after the caption, see "Sources")             |
| `sources`       | richText                 | optional | optional | `post.sources` as a list of links with their check date                    |
| `suggestedDate` | datetime                 | optional | optional | `post.date` at 00:00 Europe/Rome (a placeholder, shown as a hint)          |
| `reviewNotes`   | richText                 | optional | optional | the warnings of `out/check.json`, one line each, so the reviewer sees them |

`sources` and `reviewNotes` are for the reviewer and are never published. The channels a post goes to, the per-channel captions, the review state and Buffer's outcome are Redo's fields, written by Redo and only read by reelkit.

### `pipeline redo-push <id>`

Sends one post to Redo as a draft. Refused unless the post is `ready-for-review` (so after `pipeline ready`, which already needs fresh renders, covers and no check errors). Steps:

1. Reads the Redo token (`REDO_API_TOKEN`, Edoardo's personal token with write scope) and the Redo API origin through `secret()` (D-046); checks that the space and both types exist with the fields above, and stops with what is missing otherwise.
2. Finds the document by `post.redo.documentId`, or creates a draft of the post's type.
3. If a person edited the draft since reelkit's last write, stops and says which fields, unless `--force`. How (Claude's call, after the builder check): Redo cannot tell reelkit's writes from a person's by the revision source (a personal token writes as `token`, and the editor saves a revision at most every 10 minutes), so `post.redo.fields` keeps the SHA-256 of the value reelkit last wrote in each field, and the push compares it with the draft's current value. A person's edits come back to the repository with `redo-pull`, then a push can follow.
4. Uploads each media file whose SHA-256 is not already in `post.redo.assets` (presigned upload, up to 50 MB), waits until Redo reports the asset `ready`, and keeps `sha256 -> assetId` in `post.redo.assets`. Unchanged files are never uploaded twice.
5. Writes the fields, then records `post.redo = { documentId, pushedAt, fields, assets }` with `writeJson`.
6. If the document has a request for changes, calls Redo's explicit "changes made" action (see the prompt), which clears it: the post is back in review.
7. Never calls publish, schedule, unschedule or withdraw. A push to a document that is scheduled or published is refused.

`--dry-run` prints what would be created, uploaded and written.

### `pipeline redo-pull [<id>]`

Reads the documents of the space (one post, or every post with `post.redo.documentId`) and mirrors them into `post.json`:

| In Redo                                          | `post.json`                                                                                                                                                                                                       |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| draft, no request for changes                    | `ready-for-review` (unchanged, or back from `approved` when a person unscheduled it)                                                                                                                              |
| draft with a request for changes not seen before | `rejected`, `note` = the note, `post.redo.reviewSeen` = the request's time                                                                                                                                        |
| draft with a request for changes already seen    | unchanged (the post is being redone in the repository; the next push clears the request)                                                                                                                          |
| scheduled at T                                   | `approved`, `publishAt` = T (ISO 8601), `date` = T's day in Europe/Rome                                                                                                                                           |
| published                                        | `published`, `publishAt` = the time it went out, `channels` = Buffer's outcome per channel                                                                                                                        |
| published, then edited (`published_changed`)     | as published, with the values of the published version, never the draft's                                                                                                                                         |
| withdrawn, no channel sent                       | `ready-for-review` again                                                                                                                                                                                          |
| withdrawn after a channel was sent               | stays `published` with its `channels`; the pull warns that the post is still live there and must be removed by hand on the channel (withdrawing in Redo cannot remove it, and a new schedule would post it twice) |

When a post is a draft, scheduled or published, the pull copies back `title`, `caption` and `hashtags` that a person changed in Redo (the field differs from the hash in `post.redo.fields`; for a published post, the published values), printed one by one, so the repository holds what is published; when the repository also changed the same field since the push, it stops on that post and prints both. It prints every change and the channels that failed. `date` is updated from the schedule so `pipeline grid` previews the real order (run `redo-pull` then `pipeline grid` after scheduling a batch); the folder name never changes (it seeds the choreography).

`post.json` gains, in `@reelkit/schema`: `publishAt` (optional ISO instant), `redo` (optional: `documentId`, `pushedAt`, `fields`, `assets`, `reviewSeen`), `channels` (optional, per channel `instagram`, `tiktok`, `linkedin`: `status` pending, sent or failed, `at`, `url` when Buffer gives one, `error`). A post never reaches `approved`, `rejected` or `published` through reelkit except by mirroring Redo, where a person decided it.

### Statuses in the repository

- **A rejected post back to review** (approved by Edoardo, 2026-11-30): `pipeline ready` moves a `rejected` post to `ready-for-review` when its check passes and its renders are fresh, keeping `note` until the next `redo-push` (Redo keeps the history). Today `ready` refuses `rejected`, and a post whose fix touches only the caption has no way back.
- **A scheduled or published post is frozen** (Claude's call): `render`, `cover`, `carousel`, `ready` and `redo-push` refuse `approved` and `published` posts. To change one, a person unschedules it in Redo, `redo-pull` brings it back to `ready-for-review`, then it is regenerated. Today `render` and `carousel` set `rendered` whatever the status, which would leave the repository's media different from what is scheduled.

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
- `CLAUDE.md`: commands `redo-push` and `redo-pull`, the post's way from `ready-for-review` to the channels, Phase 5 and 6 rows (the planner is Redo; publishing is Redo and Buffer), and the rule that Claude never schedules, publishes, unschedules or withdraws a Redo document, from the pipeline or from the Redo connector.
- `docs/decisions.md`: a new decision when this is built.
- Envergo, project `reelkit`, env `dev`: `REDO_API_TOKEN` (created by Edoardo in Redo, write scope) and `REDO_API_URL`; `SecretName` grows by these two.

### Two milestones

The Redo half is not designed yet, so the work comes in two parts (Claude's call, after the builder check):

1. **Now**: `publish.mp4` and `COVER_FRAMES`, `linkedin.pdf`, the schema fields, `sourceLine` (renamed on the nine posts, with its checks), the frozen statuses and `ready` on rejected posts, `check` and `ready` on the new files, the guideline and `CLAUDE.md` changes that do not depend on Redo.
2. **When Redo has shipped its half**: `redo-push` and `redo-pull`, built on the shapes the Redo session reports (the review state, the per-channel outcome, the channel selection, the published values); this spec is updated first if they differ from the contract above.

### Verification

No unit tests beyond what the schema needs. Checked by running it: `publish.mp4` of the five reels (frame 0 is the cover, frame 1 is frame 1 of the reel, same frame count and duration, audio bit-identical); the four PDFs (page count and size); `redo-push --dry-run` then a real push of one reel and one carousel into the space, read back with Redo's API; a second push with nothing changed uploads nothing; an edit made in Redo stops the next push and comes back with `redo-pull`; the state mapping on one post scheduled and unscheduled in Redo. The first real publication on each channel checks the cover frame (1 frame, or 3).

## Left to the builder

- The exact ffmpeg arguments (encoder preset, range conversion), checked by extracting frames 0 and 1 and comparing colors with `out/cover.jpg` and the reel.
- The PDF library (a small dependency of `packages/pipeline`, pure JavaScript, MIT or similar) and its page size in points.
- Names of the TypeScript modules, the Redo HTTP client (plain `fetch`), retries and timeouts, the shape of the printed output.
- How `sources` is formatted in Redo's rich text.
- Whether `redo-push` waits for `ready` assets with polling or a single check with a clear retry message.

- Redo's API origin (asked to Edoardo when he creates the token, milestone 2).

## Answered by Edoardo (2026-11-30)

- The sources are published, as the caption's last line before the hashtags (`sourceLine`).
- `ready` brings a rejected post back to `ready-for-review` (the proposal under "Statuses in the repository").
