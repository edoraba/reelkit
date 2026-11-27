# Reel covers in the Scena direction: design

Date: 2026-11-27. Status: approved by Edoardo on 2026-11-27 ("Approvo"); built the same day (D-051, plan `docs/superpowers/plans/2026-11-27-reel-covers.md`, log `docs/superpowers/plans/2026-11-27-reel-covers-log.md`). Built differently from this text: the TikTok frame is late in the hook (400 ms before its headline leaves), not its first complete moment, where the label was still growing; the highlight is checked by `pipeline check`, not by the schema; the card is drawn in the reel's own box for its kind (866 px, scaled 1.3 for invoice and calendar, 1.1 for the others), not in a 700 px box. Part of Phase 4 (covers and carousels): the reel covers and the profile grid preview, the two pieces still open after the carousels (D-049, D-050).

## Intent

Before anything is published, every reel needs a cover: the image people see in the profile grid and in the Reels tab, and the reason someone taps a reel instead of a carousel next to it. Edoardo asked for reel covers together with more carousels ("Altri caroselli e anche copertine reels"), so the profile can alternate the two formats and still read as one brand.

Three directions were rendered on the five reels of the first batch, with a profile page that mixes them with the four carousels (cover lab, `pnpm render:covers`, page `packages/video/out/lab/covers/index.html`, launch config `cover-lab`): A Manifesto (a giant cut-paper word, as the carousels), B Scena (the hook's own scene card, big, with the mascot pointing at it), C Mascotte (the mascot large, acting the topic). Edoardo chose **B Scena**.

Then the platforms: Instagram takes a separate cover image for a reel (`cover_url` in the Graph API), TikTok's API only takes a frame of the video (`video_cover_timestamp_ms`). Three ways were weighed (below); Edoardo chose **1, a designed cover for Instagram and the hook frame for TikTok**.

## Goals

1. Every reel gets `out/cover.jpg`, 1080x1920, in the Scena direction, from a short `cover` block in its `post.json` and the reel's own first scene card, with one command and no hand placement.
2. Every reel gets the time of its TikTok cover frame: the moment of the hook when the whole hook headline and its card are on screen, recorded next to the cover.
3. `pipeline check` and `ready` gate the cover as they gate the video: a reel without a fresh cover, or with a cover that breaks the rules, does not reach `ready-for-review`.
4. A profile grid preview (`GridPreview` in the brief): the next posts by date, reel covers and carousel first slides together, in the 3:4 tiles of the Instagram grid, with the grid rules of `guidelines/strategy.md` checked.
5. The five existing reels get their covers and stay `ready-for-review`; the cover rules go into `guidelines/generation.md`.

## Non-goals

- Changing the reel video: no frame added, the hook stays in motion on frame 0 (D-038).
- Publishing (Phase 6): the cover and the TikTok time are produced for it, not sent.
- The planner app (Phase 5) and the publication calendar: the grid preview orders posts by the folder date as it is, placeholders included.
- One template per rubric: the rubric shows through the palette of the hook, as in the reels.
- Covers for carousels: their first slide is their cover (D-048).

## Anti-goals (failure even if it works)

- A cover that cannot be read as a grid thumbnail (about 130 px wide on a phone): long titles, small text on the card as the only message.
- A cover that shows something the reel does not: a different supplier, amount or code on the card.
- Any small label: no rubric name (D-047), no small line above the title (D-050).
- Hype or a verdict closer in the title; an em dash anywhere.
- Signs of match.creativelab (`guidelines/brand.md`).
- A cover that silently goes stale: a script or cover edit that leaves the old `cover.jpg` in place without the check saying so.

## Constraints

- Instagram Graph API, Reels `cover_url` (checked 2026-11-27): JPEG, sRGB, at most 8 MB, 9:16 recommended (other ratios are cropped to the middle 9:16). The profile grid shows a 3:4 tile, the centered 1080x1440 of a 9:16 cover (y 240 to 1680, `gridCrop` in `@reelkit/brand`); the 3:4 grid is from third-party guides, not official docs, so the core of the cover also stays readable in a centered square (y 420 to 1500).
- TikTok Content Posting API (checked 2026-11-27): the cover is a frame of the video, `video_cover_timestamp_ms`, first frame by default; no custom image upload. Unaudited apps post privately only. In the TikTok app the creator drags the cover to a frame by hand.
- The cut-paper system and its rules: palettes and the visibility rule (D-026), the sticker finish, the headline font with its width table (`pnpm brand:glyphs`), the cut-paper label for the highlighted word (D-028).
- `script.json` bytes are fingerprinted by `align`: the cover text must not live there, or editing a cover would force a new align.
- Files as the source of truth, no database (D-005); JSON kept in git written with `writeJson` (Prettier's format).
- Renders on the GPU through ANGLE (D-034), JPEG output as the carousels.

## Approaches

**Direction** (cover lab, three rendered on the five reels): A Manifesto (coherent with the carousels, but reels and carousels look alike in the grid), B Scena (the reel's own world: hook card, mascot, palette), C Mascotte (the mascot as signature). Chosen: **B Scena** (Edoardo).

**Cover and platforms**:

1. A designed cover for Instagram (`out/cover.jpg`), and the hook frame of the video for TikTok. Short title, big card, readable in the grid; TikTok gets a frame of the same family (same card, palette, mascot) without touching the video. **Chosen** (Edoardo).
2. The hook frame for both platforms. No new graphics and identical everywhere, but the title is the whole hook sentence (up to 12 words), smaller and harder to read in the grid, and no stamp.
3. The designed cover appended as the last frame of the video. Identical everywhere, but a one-frame flash every time the reel loops, and a second video file for TikTok. Dropped for the flash.

**Where the cover text lives** (Claude's call): a `cover` block in `post.json`, next to the other published text (title, caption), so that writing or changing a cover never makes the voice and timings stale. The card comes from the reel's script by default, so the cover cannot drift from the reel.

**Grid preview** (Claude's call): composed by `pnpm pipeline grid` with ffmpeg (crop to 3:4, tile), not the `GridPreview` Remotion composition the brief names: the images it shows are rendered files in the post folders, outside Remotion's public folder, and nothing in it needs the cut-paper system. The planner view of the brief (Phase 5) reuses the rule function and the same images.

## Design

### The `cover` block in post.json

```json
"cover": {
  "title": "Meta Ads senza IVA?",
  "highlight": "senza IVA",
  "stamp": { "word": "TD17", "tone": "ok" }
}
```

- `title` (required for a reel): at most 6 words and about 30 characters, published Italian, the same copy rules as every text (no em dash, no hype, no verdict closer, no colon punchline). It may be the hook shortened, or the stake of the reel in other words; it must be true for the reel.
- `highlight` (required): a part of the title, on the cut-paper label (D-028).
- `stamp` (optional): a rubber stamp, `word` up to 8 characters, `tone` `ok` (green) or `no` (red), as on the carousels.
- `beat` (optional): the id of the beat whose scene becomes the card (`b03`), for when the hook's card does not read as a cover. Default: the scene of the first beat. Only a reel's own scenes can be the card, so the cover cannot show a supplier, amount or code the reel does not (Claude's call after the builder check: a free card would need a fuzzy check against the script). The product scene (`app`) is never a cover card. A card from a later beat sits on the hook palette and differs from the TikTok frame, which always shows the hook: accepted, it is the exception.
- `mascot` (optional): `pose` and `eyes` of the mascot, default `point` and `open`.

`Post` in `@reelkit/schema` gets the optional `cover` field (a carousel never has one). The check makes it required for reels.

### The cover image

One template, 1080x1920, `Cover` composition rendered by `pnpm pipeline cover <id>` to `content/posts/<id>/out/cover.jpg` (sRGB JPEG, well under 8 MB), as the lab's B:

- Paper: the palette of the reel's first beat (the hook palette, `strategy.md`), with grain and motifs (star, blob, the wave band under the grid band), seeded by the post id.
- Title: headline font, about 104 px, from x 80, top at about y 310, at most 3 lines (measured with `wrapTitle`), highlighted part on the label.
- Card: the scene of the cover beat (default the first beat), drawn with the reel's scene kit fully entered, scaled up (about 1.3) and slightly tilted, centered under the title. Its data are the reel's.
- Mascot: bottom left, pointing at the card, inside the grid band.
- Stamp: bottom right, if any.
- Everything that carries meaning inside y 240 to 1680; title and card inside the centered square (y 420 to 1500) as far as the title allows.

### The TikTok frame

`pipeline cover` also computes `tiktokCoverMs`: the first moment of the first beat when every hook word is on screen (as the Reel draws the hook) and its card has finished entering, plus about 0.2 s, and never after the first beat ends. It is written with the cover's fingerprint to `out/cover.json`:

```json
{ "inputs": "3f9a0c1e7b2d4a55", "tiktokCoverMs": 1800 }
```

The command prints it, for posting by hand ("TikTok: drag the cover to 1.8 s"); Phase 6 passes it as `video_cover_timestamp_ms`. If the first beat has no scene, the frame is the moment the hook is all on screen.

### Staleness, check and ready

- The cover's inputs are the `cover` block of `post.json` and the bytes of `script.json` (the hook palette, the card, the hook timing) and `words.json`. `out/cover.json` records their fingerprint as the carousels do; `pipeline render` does not touch the cover.
- `pipeline check <id>` for a reel adds: errors `cover-missing` (no `cover` block), `cover-title-words` (over 6 words), `cover-title-lines` (over 3 lines at the cover size), `cover-title-wide` (a word wider than the line), `cover-highlight` (not in the title), `cover-scene` (no usable card: the first beat has no scene and no `beat` is given, the named beat does not exist or has no scene, or the scene is `app`); the shared copy checks on the title and the stamp; warnings `cover-stale` (no `cover.jpg`, or older than its inputs), `cover-title-long` (over about 30 characters).
- `pipeline ready <id>` for a reel also needs a fresh `cover.jpg`, as it needs a fresh render.
- `pipeline cover` does not change the post status.

### Grid preview

`pnpm pipeline grid [--from yyyy-mm-dd] [--count 12]`: the posts from that date on (default all), newest first as Instagram shows them, each as a 3:4 tile (reel: the middle of `cover.jpg`; carousel: the middle of `out/ig/01.jpg`), three columns, with a small reel or carousel mark; written to `packages/pipeline/out/grid/grid.png` (not in git). It prints the grid rules of `strategy.md` that fail, using each post's dominant palette (reel: first beat; carousel: first slide). Instagram fills rows from the newest post, so every new post shifts the rows by one: the rules are checked on sequences, never on the rows as drawn (Claude's call after the builder check): any three consecutive posts with a palette twice; any three consecutive posts all light or all dark (the row rule, true whatever the row alignment); two posts three apart (vertical neighbors) with the same palette. A post without its cover image is a gray tile and a warning. Warnings only: the calendar is Edoardo's (Phase 5). The rules live in one pure function over the list of posts and palettes, so the planner (Phase 5) can show the same findings. The preview shows only the posts in `content/posts`; posts already on the profile from before would sit under them and are not drawn.

### The five reels and the rules

- `cover` blocks for the five reels (titles from the lab, checked against each reel), covers rendered, the reels `ready` again (their video and status do not change).
- `guidelines/generation.md`, section "Cover": turned from a draft into the rules above (title, highlight, stamp, card from the reel, no labels, grid band, the TikTok frame).
- `CLAUDE.md` (commands, how a reel is made: `pipeline cover` after `render`), `docs/decisions.md` (D-051), `docs/brief.md` stays as is.

## Left to the builder

- Exact sizes and positions (title size, card scale and tilt, mascot size and gaze, stamp placement) within the rules above, judged on the five real covers and in the grid.
- How the hook timing is computed, as long as it matches what the Reel draws (shared helpers, as `headlineTimes` for the check).
- The look of the grid image (phone frame or plain grid) and the marks for reels and carousels.
- Whether the lab stays as history or is trimmed once the production template exists.
