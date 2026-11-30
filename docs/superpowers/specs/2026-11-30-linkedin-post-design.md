# The LinkedIn post: design

Date: 2026-11-30. Status: approved by Edoardo on 2026-11-30 ("Approvo"), with `recommend` as a third goal and images as the default format; built on 2026-11-30 (D-057) from the plan `docs/superpowers/plans/2026-11-30-linkedin-post.md`, decisions taken along the way in its log. Builds on D-055 (reelkit only generates, posts are handed to Redo, Buffer publishes) and D-056 (LinkedIn: two audiences, unique posts, the sober creative system approved from the LinkedIn lab).

## Intent

The Refattura LinkedIn page will post about three times a week, to two audiences: commercialisti (the studios that do their clients' autofatture in monthly batches) and PMI e partite IVA. Edoardo chose to make LinkedIn posts posts of their own (approach A of D-056), not variants of the reels and carousels, each written for one audience with a goal of its own, most of them with a creative in the sober LinkedIn system (`guidelines/brand.md`, "LinkedIn"). The rule he set on the lab is absolute: never two near-identical posts for the two audiences ("Questo NO MAI! Sempre solo post unici pensati").

Today the creatives exist only in the lab (`packages/video/src/lab/linkedin/`, `pnpm render:linkedin`), driven by a hand-written `content.json`. This design makes the LinkedIn post a real post of reelkit: written as files, checked, rendered by the pipeline, made `ready-for-review` and handed to Redo like reels and carousels.

## Goals

1. A LinkedIn post is a folder under `content/posts/` like the others, with `post.json` (`format: "linkedin"`, an audience, a goal, the text) and, when it has a creative, `linkedin.json` (its images, in the templates of the lab).
2. `pnpm pipeline linkedin <id>` renders the creative: the images at 1080x1350, and the PDF when the post is published as a document.
3. A LinkedIn post can publish another post's media instead of its own creative (a reel's `publish.mp4`, a carousel's `linkedin.pdf`), always with its own LinkedIn text.
4. `pipeline check` applies the LinkedIn rules: the copy rules by audience, the hook, the hashtags, the length, the sources, and above all a check that refuses a post too similar to another LinkedIn post.
5. `pipeline ready` and, in milestone 2, `redo-push` handle LinkedIn posts like the others; Redo gets a `linkedin` type, described in the Redo prompt.
6. The lab keeps working, now as samples of the production templates.

## Non-goals

- Versions of the posts for Edoardo's personal profile (proposed in `strategy.md`, to decide later).
- LinkedIn articles and polls (Buffer does not publish polls).
- The calendar and the analytics.
- Publishing from reelkit (D-055).

## Anti-goals (failure even if it works)

- Two LinkedIn posts that say nearly the same thing for the two audiences, or a LinkedIn post that is an Instagram caption pasted over.
- A creative that drifts back toward the reels' look (paper, mascot, motifs, comic type) or breaks the rules of `brand.md`, "LinkedIn" (gradient backgrounds, italic, redrawn logos).
- A number, chart or logo in a creative that is not backed by a source in the post.
- Text cut or overflowing an image without anyone noticing before the review.
- A LinkedIn image or PDF in git (D-055: generated media go to Redo).

## Constraints

- LinkedIn (checked 2026-11-30, `strategy.md`, "LinkedIn"): images up to 4:5, so 1080x1350; up to 20 images in a multi-image post; documents as PDF (Buffer: one per post, with a title); post text up to 3000 characters; the mobile feed shows about 140 characters before "...altro".
- Buffer Free publishes LinkedIn text, images, documents and video; no polls, no first comment.
- The sober system and the six templates are fixed by D-056; the lab's code is the reference implementation.
- Fonts already loaded by the video package: Bricolage Grotesque, Inter, DM Mono. Logos: Simple Icons (CC0, a dev dependency of `packages/video` since the lab).
- Files as the source of truth for generation (D-005), media never in git (D-055), every JSON written in Prettier's format.

## Approaches

The way to split LinkedIn from the other channels was decided in D-056 (posts of their own). For where the creative lives, three ways were weighed (Claude's call, since it follows the existing carousels):

- **A. `linkedin.json` next to `post.json`** (chosen): the creative as a list of slides with a template each, like `carousel.json` for carousels. Text in `post.json`, images in `linkedin.json`, fingerprinted the same way.
- B. The slides inside `post.json`: one file, but every caption edit would make the images stale, and `post.json` is the file Redo's texts come back to.
- C. A free-form creative (any layout per post): flexible, but no checks and no consistency; the templates are what Edoardo approved.

## Design

### `post.json`

For `format: "linkedin"`:

- `audience`: `"commercialisti"` or `"pmi"`, required for LinkedIn posts and refused on the others.
- `goal`: `"signup"`, `"inform"`, or the new `"recommend"` (a commercialista who recommends Refattura to the clients), the last one only for LinkedIn (Claude's call, from the goals named in the study).
- `title`, `caption`, `sourceLine`, `sources`, `hashtags` as for the other posts, with the LinkedIn limits: 0 to 3 hashtags (the schema caps at 5 for every format; `check` enforces 3 to 5 on reels and carousels, 0 to 3 on LinkedIn), and the published text (caption, sources line, hashtags) up to 3000 characters.
- `rubric` is optional for LinkedIn posts (the rubrics are Instagram and TikTok formats).
- No `cover` block: the first image is the post's image.

### `linkedin.json`

Written by hand, like `carousel.json`, run through Prettier before rendering (its bytes are fingerprinted). Three shapes:

- **Images**: `{ "as": "images" | "document", "slides": [ ... ] }`, 1 to 10 slides. `"images"` publishes them as a multi-image post (more reach for pages); `"document"` also packs them as a PDF and publishes the PDF (higher engagement, a swipeable carousel on LinkedIn). Default `"images"` (Claude's call, from the reach data).
- **Reuse**: `{ "reuse": { "post": "<id>", "media": "video" | "document" } }`: the post publishes that post's `out/publish.mp4` (a reel) or `out/linkedin.pdf` (a carousel), which must be fresh; no slides of its own.
- No `linkedin.json`: a text-only post.

Each slide has a `bg` (`light`, `grey`, `ink`, `navy`) and a `template`, with the fields of the lab, as Zod types in `@reelkit/schema` (`LinkedInSlide`, a union on `template`, and on `kind` for the checklist):

| `template`  | Fields                                                                                                                                                          |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `numero`    | `title`, `highlight?`, `big` (at most 4 characters), `unit`, one of `timeline` (two dates and labels) or `split` (two amounts and a share), `caption?`          |
| `regola`    | `title`, `highlight?`, either `rows` (2 to 4 code and text pairs) or `body` and `brands` (1 to 4)                                                               |
| `caso`      | `title`, `highlight?`, `invoice` (supplier, `icon?` or `badge?`, branch, number, date, amount, VAT), `note`, `tone` (`ok`, `no`)                                |
| `confronto` | `title`, `highlight?`, two `columns` (label, `tone` `ok` `no` or `code`, verdict, 1 to 4 `brands` or `items`)                                                   |
| `prodotto`  | `title`, `highlight?`, `screen` (a state of the app: `review`, `xml`, and the other `AppState`s once drawn for 4:5), `body`                                     |
| `checklist` | `kind` `cover` (`title`, `highlight?`), `point` (`n`, `title`, `body`), `cta` (`title`, `highlight?`, `body`) or `card` (`title`, `highlight?`, 2 to 4 `items`) |

A brand is `{ name, icon? }`, where `icon` is one of the keys the composition maps to Simple Icons (today `meta`, `figma`, `google`; `stripe` and `notion` exist there too); without `icon` the tile shows the name or its initial. The `highlight` must be a part of the `title`. The caps on text lengths in the schema stop what can never fit; the builder sets them from the lab's longest texts with some margin.

### The composition and the command

- The lab's templates move to `packages/video/src/compositions/linkedin/` as the `LinkedInPost` composition (1080x1350, one frame per slide, props `{ slides }`); the lab renders its `content.json` through it, so the lab and the posts can never drift apart.
- `pnpm pipeline linkedin <id>` renders the slides to `out/linkedin/01.jpg`..., and with `as: "document"` packs them into `out/linkedin.pdf` (the pdf-lib code of the carousels, the post's `title` as the document title). It records the fingerprint of `linkedin.json` in `out/render.json`, sets `rendered` when the outputs are fresh, and supports `--scale 0.5` for a quick look in `packages/pipeline/out/render/<id>/`, as the carousel command does. A post with `reuse` or without `linkedin.json` has nothing to render.
- `out/linkedin/` and the PDF are never in git (`.gitignore`), like the other published media (D-055).
- Text overflow: the templates lay text out in the browser, so no glyph measurement as for the carousels. The command renders, then checks in the page that no text element of a slide overflows its box (each template marks its text boxes; a box whose scroll size exceeds its client size is an error naming the slide and the field), so an overflow stops the render with a message instead of reaching the review (Claude's call; the builder chooses how the page reports it to the CLI).

### Checks (`pipeline check` on a LinkedIn post)

- The shared copy checks on every published text (caption, sources line, title, every slide's text): em dash, the style rules, suppliers, sources and their age.
- `jargon` and `td-code-alone` only for `audience: "pmi"`; for commercialisti the words of the forms are allowed (D-056).
- Errors: `audience-missing`, `hashtags-linkedin` (more than 3), `caption-long` (over 3000 with the sources line and hashtags), `goal-linkedin` (`recommend` outside LinkedIn), `reuse-stale` (the reused media missing or stale), `render-stale` (as for carousels).
- Warnings: `linkedin-hook` (the first sentence of the caption longer than 140 characters), `source-line-missing`.
- **`example-unmarked` (warning)**: a creative with amounts, dates or an invoice (`numero`, `caso`, `prodotto`) shows examples, never statistics without a source, so the post must say so somewhere a reader sees it: in a slide's text ("Esempio..."), or in the sources line or the caption ("L'importo è un esempio", as the reels already do). The templates draw no extra mark, so the approved look stays (Claude's call, after the builder check: an invoice from a real supplier with invented numbers is the case closest to the anti-goal on unsourced numbers).
- **`linkedin-duplicate` (error)**: every LinkedIn post is compared with every other LinkedIn post in `content/posts/` on two texts, separately, as word 3-grams with the Jaccard similarity: the **creative** (every slide's text and the brands' names) and the **caption** (caption and title). Either above its threshold fails the check, naming the other post, the part and the similarity: "nearly the same text or image" (`generation.md`), so a different caption does not save an identical image. Two LinkedIn posts that reuse the same media also fail (the same image, twice). A post that reuses another post's media is also compared, on the caption, with that post's own caption: a LinkedIn post is never an Instagram caption pasted over. Thresholds set on the lab (measured by the builder check: on the creative, the old comparison pair of commit `df8f570` scores 0.53 and every current pair at most 0.07): the old pair must fail on the creative even with two long, different captions added; every pair of the current lab must pass both. Same template and same audience are not a fault by themselves; nearly the same words are.

### Statuses, review and hand-off

- The same statuses as every post: `rendered` by `pipeline linkedin`, `ready-for-review` by `pipeline ready` (needs no check error and fresh outputs), `sent` by `redo-push`.
- `pipeline grid` ignores LinkedIn posts (LinkedIn has no profile grid).
- Redo gets a third type, `linkedin`, with the fields of the contract below; the addendum in `docs/superpowers/specs/2026-11-30-publishing-redo-prompt.md` asks the Redo session for it. `redo-push` (milestone 2 of D-055) writes it: `images` from `out/linkedin/*.jpg`, `document` from `out/linkedin.pdf`, `video` from a reused reel's `publish.mp4`, `document` from a reused carousel's `linkedin.pdf`.

| apiName         | Kind                                   | Written from                                                                                 |
| --------------- | -------------------------------------- | -------------------------------------------------------------------------------------------- |
| `reelkitId`     | text                                   | the post id                                                                                  |
| `title`         | text                                   | `post.title` (and the document title)                                                        |
| `caption`       | text, multi-line                       | `post.caption`                                                                               |
| `sourceLine`    | text                                   | `post.sourceLine`                                                                            |
| `hashtags`      | list of text                           | `post.hashtags` (0 to 3)                                                                     |
| `audience`      | choice `commercialisti`, `pmi`         | `post.audience`                                                                              |
| `goal`          | choice `signup`, `inform`, `recommend` | `post.goal`                                                                                  |
| `images`        | gallery, image                         | `out/linkedin/*.jpg` in order                                                                |
| `document`      | media, file (PDF)                      | `out/linkedin.pdf`, own or reused                                                            |
| `thumbnail`     | media, image                           | the document's first page: own `out/linkedin/01.jpg`, or a reused carousel's `out/ig/01.jpg` |
| `video`         | media, video                           | a reused reel's `out/publish.mp4`                                                            |
| `sources`       | richText                               | `post.sources`                                                                               |
| `suggestedDate` | datetime                               | `post.date`                                                                                  |
| `reviewNotes`   | richText                               | the warnings of `out/check.json`                                                             |

At most one of `images`, `document`, `video` is set; none for a text-only post. `thumbnail` goes with `document`, because Buffer's document asset needs a thumbnail URL and a title besides the file. Buffer publishes on the LinkedIn page only: text, then the images as a multi-image post, the document as a PDF post with its title and thumbnail, or the video.

**Reels and carousels stop going to LinkedIn on their own** (Claude's call, after the builder check, from D-056's choice of LinkedIn posts of their own): the `reel` and `carousel` types of Redo publish on Instagram and TikTok only, and a reel or carousel reaches LinkedIn only through a LinkedIn post that reuses its media, with its own text. Otherwise LinkedIn would get the Instagram caption and the same media could go out twice. This changes the contract of the publishing spec (the channels of `reel` and `carousel`, the carousel's `document` field), the Redo prompt and `generation.md` ("Channels" of the carousels); the addendum of the Redo prompt says it, for a Redo session that already has the first part.

### Guidelines

- `generation.md`, "LinkedIn posts": how a LinkedIn post is made (files, command, checks), the shapes of `linkedin.json`, the duplicate check and what to do when it fires (a new angle, never a rewording).
- `CLAUDE.md`: the command, the files of a LinkedIn post in "Structure", "How a LinkedIn post is made".

### Verification

No unit tests beyond the schema's. By running it: two real LinkedIn posts written from the lab (one per audience, one as images, one as a document), rendered and checked, frames looked at; a post with `reuse` of a carousel; the duplicate check failing on the old comparison pair and passing on the lab's pairs; an overflowing title stopping the render with its slide and field named; `ready` on all of them; `git status` showing no LinkedIn media.

## Left to the builder

- The text caps of the schema and the two thresholds of `linkedin-duplicate` (from the lab, as above).
- How the overflow check reports from the page to the CLI.
- Module names, the move of the lab's code into the composition, the shape of the printed output.
- Which more app states get drawn for 4:5 when a post needs them.

## Answered by Edoardo (2026-11-30)

- `recommend` is kept as a third goal, for LinkedIn posts only.
- Images by default; the PDF document when chosen for a post.
