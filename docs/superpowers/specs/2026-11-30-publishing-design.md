# Publishing through Redo and Buffer: design

Date: 2026-11-30. Status (updated 2026-12-14: Redo's half is shipped, the types and `redo-push` below follow it; the 14 posts reached Redo through the connector and go out since 2026-12-03): approved by Edoardo on 2026-11-30 ("approvo con fonti in didascalia"), then narrowed the same day: reelkit only generates ("su reelkit SOLO e unicamente generazione"), and the media live in Redo ("anche i vari pdf, mp4, jpg ecc staranno su redo"). Part of Phase 6 (publishing); it also replaces Phase 5 (the planner), whose review and calendar move to Redo. Decisions behind it: D-053 (Buffer Free for the three channels, the cover as the first frame) and the choices of 2026-11-30 below.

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

Superseded by D-060 (2026-12-14): no content is in git; inputs and outputs live in `<content>` and as revisions in the private bucket.

- **Kept** (what generation needs): `post.json`, `script.json`, `carousel.json`, `words.json`, `mascot.json`, `mouth.json`, `sound.json`, and the voices `voice.raw.wav` and `voice.wav` in Git LFS (Claude's call: a new TTS changes a voice Edoardo approved by ear and spends the Gemini free quota, so the voice is an input, not an output).
- **Not kept** (build output, in Redo): everything in a post's `out/` folder: `reel.mp4`, `publish.mp4`, `cover.jpg`, the slides, `linkedin.pdf`, and the records (`render.json`, `cover.json`, `check.json`). A fresh clone regenerates them with `render`, `cover` and `carousel`.
- **When**: `publish.mp4` and `linkedin.pdf` are ignored from the start. The outputs already in Git LFS leave git (`git rm --cached`, the `out/` folders in `.gitignore`, the LFS rules for `content/**` outputs dropped) only in milestone 2, after `redo-push` has put every post in Redo (anti-goal: no media on one PC only).

### Statuses

`PostStatus` becomes `idea`, `scripted`, `rendered`, `ready-for-review`, `sent` (Claude's call, from "SOLO generazione"). `approved`, `rejected` and `published` leave the schema: they are Redo's states. `post.note` leaves too: a request for changes and its note live in Redo, and `redo-push` prints the note when it updates a document that has one.

- `render`, `cover` and `carousel` set `rendered` as today; `ready` sets `ready-for-review`; `redo-push` sets `sent`. Any status can go back to `rendered` with a new render: the only guard on a scheduled or published post is in `redo-push`, which reads the document's state in Redo before writing.
- The nine existing posts were `ready-for-review`. The 14 posts loaded into Redo through its connector were set `sent` on 2026-12-14.

### The Redo space and its three types

Updated on 2026-12-14 to what Redo shipped (its phase 39, 2026-12-01 and 12-02, `modules/content.md` of `redergo-hub`), read back from its API. It differs from the contract first proposed here: three types instead of two, channels and a caption per channel on Instagram and TikTok, an `audience` on LinkedIn, hashtags as a list of objects.

The space `refattura-social` ("Refattura social", `it`, no em dash, no site) was made by Redo's `deploy/content-setup.cjs` with `MODE=social`, on production (`https://redo.redergo.net/api`). Every type has `settings.social.format` (`reel`, `carousel`, `linkedin`); reelkit's own fields are internal fields in the Review tab, never published.

| apiName                             | Kind                                    | reel               | carousel           | linkedin                          | Written by reelkit from                                                                     |
| ----------------------------------- | --------------------------------------- | ------------------ | ------------------ | --------------------------------- | ------------------------------------------------------------------------------------------- |
| `title`                             | text, at most 120                       | required           | required           | required                          | `post.title` (internal title)                                                               |
| `caption`                           | text, multi-line                        | required           | required           | required                          | `post.caption`                                                                              |
| `hashtags`                          | list of `{ tag }`                       | at most 5          | at most 5          | at most 3                         | `post.hashtags`, each with `#`                                                              |
| `sourceLine`                        | text                                    | optional           | optional           | optional                          | `post.sourceLine` (published after the caption, see "Sources")                              |
| `video`                             | media, video                            | required           | -                  | optional                          | `out/publish.mp4` (a LinkedIn post: the reused reel's)                                      |
| `cover`                             | media, image                            | required           | -                  | -                                 | `out/cover.jpg` (for the preview and the grid; Buffer does not use it)                      |
| `slides`                            | gallery, image, at most 20              | -                  | required           | -                                 | `out/ig/*.jpg` in order                                                                     |
| `slidesTiktok`                      | gallery, image, at most 10              | -                  | required           | -                                 | `out/tiktok/*.jpg` in order                                                                 |
| `images`                            | gallery, image, at most 9               | -                  | -                  | optional                          | `out/linkedin/*.jpg` in order (`as: "images"`)                                              |
| `document`                          | media, file (a PDF of at most 10 pages) | -                  | -                  | optional                          | `out/linkedin.pdf` (`as: "document"`, or the reused carousel's)                             |
| `thumbnail`                         | media, image                            | -                  | -                  | optional                          | the document's first page (`out/linkedin/01.jpg`, or the reused carousel's `out/ig/01.jpg`) |
| `channels`                          | choice, several: `instagram`, `tiktok`  | required           | required           | -                                 | both, only when reelkit creates the document; Redo's after                                  |
| `captionInstagram`, `captionTiktok` | text, multi-line                        | optional           | optional           | -                                 | never: Redo's (empty means the main caption)                                                |
| `sources`                           | richText, internal                      | optional           | optional           | optional                          | `post.sources` as a list of links with their check date                                     |
| `reviewNotes`                       | richText, internal                      | optional           | optional           | optional                          | the warnings of `out/check.json`, one line each, so the reviewer sees them                  |
| `suggestedDate`                     | datetime, internal                      | optional           | optional           | optional                          | `post.date` at 00:00 Europe/Rome (a placeholder, shown as a hint)                           |
| `reelkitId`                         | text, internal                          | required           | required           | required                          | the post id (folder name), never changed                                                    |
| `rubric`                            | text, internal                          | required           | required           | -                                 | `post.rubric`                                                                               |
| `goal`                              | choice, internal                        | `signup`, `inform` | `signup`, `inform` | `signup`, `inform`, `recommend`   | `post.goal`                                                                                 |
| `audience`                          | choice, internal                        | -                  | -                  | required: `commercialisti`, `pmi` | `post.audience` (Redo's list shows it as a badge)                                           |

A LinkedIn post holds one of `images`, `document` or `video`, or none for text only. Media fields hold Redo asset ids. The review state, the schedule, the channels' outcome (`social`, per channel: status, time, link) and the per-channel captions are Redo's, written and shown by Redo.

### `pipeline redo-push <id>` (milestone 2)

Sends one post to Redo as a draft, through the space's ingest key. Refused unless the post is `ready-for-review` or `sent` (so after `pipeline ready`, which already needs fresh renders, covers and no check errors). Steps:

1. Reads `REDO_INGEST_KEY` and `REDO_API_URL` through `secret()` (D-046). The key (`rdc_ing_...`) is made by Edoardo in Redo (Settings, API keys, "Ingest", with an expiry); it reaches twelve routes only: the types and documents of its own space (read, create, write a field), the media (read, `presign`, `complete`) and `changes-made`. Publishing, scheduling, withdrawing, deleting and translating answer 403; 120 requests a minute, then 429 without `Retry-After`. Checks that the post's type has the fields above and stops with what is missing.
2. Finds the document by `post.redo.documentId`, or among the documents of the type by `reelkitId` (the 14 posts loaded through the connector have no `post.redo`), or creates a draft: `POST documents { type, locale: "it", data }`. A scheduled or published document refuses writes (409): the push stops and says so (a withdrawn one takes them). A draft stays under 256 KB.
3. Writes each field with `ifHash`: the hash Redo returned as `written.hash` when reelkit last wrote that field, kept in `post.redo.fields` (never the `hashes` of a re-read, which may already hold an editor's save). A 409 `field_changed` means a person changed the field since: the push stops and prints, field by field, Redo's value (in the error's `details`) next to the repository's, unless `--force`; Claude then carries the person's edits into `post.json` and pushes again. A field reelkit never wrote (the 14 loaded by hand) is compared by value with the document's current value before its first write.
4. Uploads each media file whose SHA-256 is not already in `post.redo.assets`: `presign` (up to 50 MB), the upload, `complete`, one file at a time (an ingest key may confirm at most two at once, the same file twice is 409); keeps `sha256 -> assetId` in `post.redo.assets`. Unchanged files are never uploaded twice.
5. Records `post.redo = { documentId, pushedAt, fields, assets }` with `writeJson` (the schema grows this field with the command), sets the status `sent`, and pushes the post to the content bucket (D-060).
6. If the document has an open request for changes (`review.open`, with `review.note`), prints the note and, once the fields are written, calls `POST documents/:id/changes-made`, which closes it: the post is back in review.
7. Never calls publish, schedule, unschedule or withdraw: the key cannot, and the rule stays.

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
- Envergo, project `reelkit`, env `dev`: `REDO_INGEST_KEY` (an ingest key of `refattura-social`, made by Edoardo in Redo) and `REDO_API_URL`; `SecretName` grows by these two (milestone 2). Updated on 2026-12-14: the first version named Edoardo's personal token, but Redo shipped a key made for this, which can write only drafts of its own space.

### Two milestones

The work comes in two parts (state on 2026-12-14):

1. **Done on 2026-11-30**: `publish.mp4` and `COVER_FRAMES`, `linkedin.pdf` (both ignored by git), `sourceLine` (renamed on the nine posts, with its checks), the statuses (`sent`, no editorial states, no `note`), the `redo` field of `post.json`, `check` and `ready` on the new files, the guideline and `CLAUDE.md` changes that do not depend on Redo.
2. **Next**: Redo shipped its half on 2026-12-01 and 12-02 and this spec carries its shapes; `redo-push` is built on them, then every post is pushed (the 14 already in Redo, published or scheduled, are found by `reelkitId`; the scheduled and published ones refuse writes until withdrawn, which is a person's choice in Redo). `out/` already left git with D-060.

### Verification

No unit tests beyond what the schema needs. Checked by running it: `publish.mp4` of the five reels (frame 0 is the cover, frame 1 is frame 1 of the reel, same frame count and duration, audio bit-identical); the four PDFs (page count and size, the same bytes twice); `git status` shows neither file; `redo-push --dry-run` then a real push of one reel and one carousel into the space, read back with Redo's API; a second push with nothing changed uploads nothing; an edit made in Redo stops the next push. The first real publication on each channel checks the cover frame (1 frame, or 3).

## Left to the builder

- The exact ffmpeg arguments (encoder preset, range conversion), checked by extracting frames 0 and 1 and comparing colors with `out/cover.jpg` and the reel.
- The PDF library (a small dependency of `packages/pipeline`, pure JavaScript, MIT or similar) and its page size in points.
- Names of the TypeScript modules, the Redo HTTP client (plain `fetch`), retries and timeouts, the shape of the printed output.
- How `sources` is formatted in Redo's rich text.
- Whether `redo-push` waits for `ready` assets with polling or a single check with a clear retry message.
- Redo's API origin: production, `https://redo.redergo.net/api`, where `refattura-social` lives.

## Answered by the builder (2026-12-15, D-061)

- Modules: `packages/pipeline/src/redo/` (`hash.ts` Redo's canonical JSON and field hash, `fields.ts` the mapping, `client.ts` the HTTP client, `push.ts` the engine, `command.ts` the command) and `post/ready.ts` (the gate shared with `ready`).
- The client is plain `fetch`; a 429 is retried after 15, 30 and 60 s; 60 s per call and 10 minutes per upload.
- `sources` is a markdown list in Redo's rich text, one `- [title](url), checked date` per source.
- `redo-push` waits for `ready` assets by polling every 2 s, at most 120 s, then stops with a message to push again (the upload is kept).
- `post.redo.fields` keeps two hashes per field (Redo's after reelkit's write, and the SHA-256 of what reelkit sent), not one: the second tells an unchanged rich text from a changed one.

## Answered by Edoardo (2026-11-30)

- The sources are published, as the caption's last line before the hashtags (`sourceLine`).
- reelkit only generates; the media live in Redo. This replaced `redo-pull`, the mirrored editorial states and the rejected post brought back by `ready` of the first version.
