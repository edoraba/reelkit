# Carousels in the Manifesto direction: design

Date: 2026-11-27. Status: approved by Edoardo on 2026-11-27; built the same day (D-049, execution log `docs/superpowers/plans/2026-11-27-carousels-log.md`). Built differently from this text: three paper layers on every palette, a dark front on light papers (section 3 expected two on Azzurro and Lavanda); text blocks measured and checked like the titles (`text-lines`, `title-wide`). Part of Phase 4 (covers and carousels); reel covers and the grid preview stay for later.

## Intent

Edoardo wants to post a carousel now and then, as a different way to post between reels, on Instagram and TikTok: "è semplicemente una modalità diversa di postare, da fare un carosello ogni tanto". The carousels must be "bellissimi e di design".

Four directions were rendered on the same six slides in the cut-paper system of the reels (D-048, `pnpm render:carousels`, page `packages/video/out/lab/carousels/index.html`). Edoardo chose **B Manifesto**: every slide is a poster built around one giant word or number cut from stacked paper in tones of the same family, with very little text around it, palettes alternating dark and light. He also asked to drop the rubric label at the top, in carousels and reels (D-047, done), and noticed that slide 5 had no page number (fixed in the lab).

What the lab shows today: six hand-placed slides in `packages/video/src/lab/carousels/Manifesto.tsx`, shared pieces in `kit.tsx` (paper slide with grain, boiling cut-paper layer, sticker sheet, invoice card, ink stamp, static mascot, label headline, logotype). Every coordinate is written by hand for this one carousel, nothing is checked, and only the Instagram 4:5 format exists.

## Goals

1. A carousel is made like a reel: Claude Code writes a file in the post folder (`carousel.json`), one command renders it, `pipeline check` and `pipeline ready` gate it before Edoardo's review.
2. The look of the Manifesto lab, from a small set of slide templates that lay themselves out from the text (giant word fitted to its box, colors chosen by the visibility rule), so every carousel looks designed without hand placement.
3. Two exports from the same file: Instagram 1080x1350 and TikTok 1080x1920, JPEG.
4. Carousel rules in `guidelines/` (writing, slide kinds, limits, layered type, frequency).
5. The lab carousel ("Autofattura: sì o no?") as the first real carousel post, with sources, `ready-for-review`.

## Non-goals

- Reel covers and `GridPreview` (the rest of Phase 4). The Manifesto cover may later become the reel cover style; not decided here.
- Publishing through the Instagram and TikTok APIs (Phase 6), music on carousels, video slides.
- The other three lab directions: they stay in the lab as history.
- The planner (Phase 5) and a calendar of carousels.

## Anti-goals (failure even if it works)

- A crowded slide: more than one giant element, or so much text that the poster turns into a page.
- Text too small to read on a phone, or a giant word so long that it shrinks into an ordinary headline.
- Two neighboring slides on the same palette, or a layer of the giant word that disappears on the one under it (D-026).
- A slide that only makes sense after the one before: Instagram may show the carousel again starting from slide 2, so slide 2 must also stop the scroll.
- Hype, invented numbers, a tax statement without a source (the copy rules of `guidelines/generation.md` stay in force).
- Signs of match.creativelab (`guidelines/brand.md`): no segmented bar with a chapter label.
- A rubric label on screen (D-047).

## Constraints

- Instagram publishing API: JPEG only, sRGB, at most 8 MB, width 320 to 1440, ratio 4:5 to 1.91:1, up to 20 slides; the first slide sets the ratio and is the only one in the 3:4 profile grid, which cuts about 34 px on each side of a 4:5 slide. Instagram draws its own "1/6" counter at the top right of the media for a moment.
- TikTok photo posts: up to 35 images, JPEG or WebP, at most 1080p and 20 MB each; a slide that is not 9:16 shows with black bars; TikTok draws its interface over the right column and the bottom (the reel `safeZone`: top 250, bottom 480, left 64, right 150).
- Colors only from `@reelkit/brand` (`cutoutPalettes`, `paper`); every cut piece 2:1 on what it sits on, text 4.5:1 (D-026, D-028); `pnpm brand:contrast` checks palettes.
- Fonts as in the reels: Sour Gummy 800 with Shantell Sans digits (`headlineFamily`), DM Mono for numbers, codes and small labels.
- Determinism: every random choice through `seededRandom(postId, ...)`.
- Files as the source of truth; Git LFS already tracks `content/**/*.jpg`.
- Remotion 4.0.544, GPU render (ANGLE); the four lab carousels render in about 40 s together.

## Approaches considered

- **A. Data-driven slide templates (chosen, Claude Code's call: Edoardo picked the look and left the building to Claude Code).** `carousel.json` lists slides of a few kinds (cover, word, points, tags, cta) with their text and palette; a `Carousel` composition lays each kind out from the text, for both formats. Same pattern as `script.json` for the reels: Claude Code writes data, the code keeps the design consistent, the check can measure it.
- **B. A hand-written TSX file per carousel**, as in the lab. Total freedom per carousel, but every carousel is new code, nothing can be checked, and the planner and batch generation (Phases 5 and 6) cannot drive it. Dropped.
- **C. A free layout file** (elements with positions and sizes). Flexible, but every carousel would be laid out pixel by pixel again, with the inconsistencies and overlaps the templates exist to prevent. Dropped.

## Design

### 1. Files of a carousel post

```
content/posts/<yyyy-mm-dd>-<slug>/
  post.json        format "carousel", goal, rubric, title, caption, hashtags, first comment, sources
  carousel.json    the slides (written by hand, schema `Carousel` in @reelkit/schema)
  out/ig/01.jpg ... 1080x1350, one per slide
  out/tiktok/01.jpg ... 1080x1920, one per slide
  out/render.json  fingerprint of the inputs of the last full render
  out/check.json   findings of `pipeline check`
```

`post.json` is unchanged (`format: "carousel"` already exists in `PostFormat`). The rubric stays in `post.json` and in the caption, never on a slide.

### 2. `carousel.json`

```json
{
  "postId": "2026-12-02-autofattura-si-o-no",
  "slides": [
    {
      "kind": "cover",
      "palette": "notte",
      "lead": "Autofattura:",
      "big": ["SÌ", "NO?"],
      "sub": "6 fornitori che paghi ogni mese"
    },
    {
      "kind": "points",
      "palette": "ghiaccio",
      "title": "Prima guarda la fattura",
      "highlight": "fattura",
      "points": ["Chi te la manda", "Se c'è l'IVA italiana"],
      "object": { "kind": "magnifier", "text": "IVA?" }
    },
    {
      "kind": "word",
      "palette": "blu",
      "overline": "Meta Platforms Ireland",
      "title": "Meta Ads",
      "big": "TD17",
      "body": "Arriva senza IVA: la integri tu con il TD17.",
      "stamp": { "word": "SÌ", "tone": "ok" }
    },
    {
      "kind": "tags",
      "palette": "lavanda",
      "title": "Anche loro",
      "tags": ["OpenAI", "Figma"],
      "body": "Niente IVA italiana in fattura: TD17.",
      "stamp": { "word": "SÌ · TD17", "tone": "ok" }
    },
    {
      "kind": "word",
      "palette": "viola",
      "overline": "AWS · Google Workspace · Microsoft 365",
      "title": "L'IVA italiana c'è già",
      "highlight": "c'è già",
      "big": "22%",
      "body": "Niente autofattura: con il TD17 la conteresti due volte.",
      "stamp": { "word": "NO", "tone": "no" }
    },
    {
      "kind": "cta",
      "palette": "azzurro",
      "title": "Una guida per ogni fornitore",
      "highlight": "ogni",
      "save": "Salvalo per la prossima fattura"
    }
  ]
}
```

Slide kinds, each a template drawn from the lab:

| `kind`   | Fields                                                                                             | Layout (from the lab)                                                                                                      |
| -------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `cover`  | `lead`, `big` (one word, or two set against each other), `sub`                                     | lead line on top, the giant word or the pair (first top left, second bottom right, a small "o" between), sub at the bottom |
| `word`   | `overline?`, `title`, `highlight?`, `big`, `body?`, `stamp?`                                       | overline in DM Mono, title, the giant word or number in the middle, body under it, the stamp on paper beside the title     |
| `points` | `title`, `highlight?`, `points` (2 or 3), `object?` (an office object with an optional word in it) | title top left, a giant office object top right bleeding off the edge, numbered points with layered giant numerals         |
| `tags`   | `title`, `highlight?`, `tags` (2 or 3 names), `body?`, `stamp?`                                    | the names on big cut-paper tags, stacked and turned, stamp and body under them                                             |
| `cta`    | `title`, `highlight?`, `save?`                                                                     | logotype card, title, "refattura.it" in DM Mono, the save line, the mascot waving at the bottom right                      |

Schema rules (Zod, in `@reelkit/schema`): 4 to 10 slides; the first is a `cover`, the last a `cta`, and only there; `highlight` is a part of its `title`; `palette` is a cut-paper palette key; `stamp.tone` is `ok` (green) or `no` (red); hard caps on text lengths, set above the warning thresholds of section 6 (Claude Code's call: the schema stops what can never fit, the check warns on what reads badly).

### 3. The giant word

- Drawn as the lab's `Layered`: the same SVG text cut two or three times from paper, each copy offset down and right by the same step, front first, with the boiling cut edge.
- **Colors by rule, not by hand**: `layerColors(palette, layers)` in `@reelkit/brand` picks the front, middle and back paper so that the back layer is visible on the paper, every layer on the one behind it (2:1, D-026) and the front at least 3:1 on the paper (large text). It prefers the lab's choices (Notte: white, sky, blue; Blu: white, sky, navy; Viola: white, navy, lavender; Ghiaccio numerals: blue, navy) and `pnpm brand:contrast` checks every palette. On the light palettes Azzurro and Lavanda no third paper reaches the rule, so the giant word has two layers there (Claude Code's call); a cover pair needs two color sets, and the check refuses a cover pair on a palette that cannot give them.
- **Fitted to its box**: the font size is the largest that fits the box of the template, up to a cap per kind; a word that would fall under a floor size is refused by the check (`big-too-long`), so the writer picks a shorter word. The video and the check must agree on the width of a word, and the check runs in Node, where Remotion's `fitText` (browser only) is not available: the width comes from the font file's metrics through one function both sides use, kept with `carouselLayout` (Claude Code's call).
- A cover pair (`big: ["SÌ", "NO?"]`) uses two different color sets of the same palette.

### 4. Paper, motifs and page number

- Each slide is a paper of its palette with the gouache grain (as `Slide` in the lab).
- One or two organic motifs per slide (star, blob, frond, wave band), from a small set per kind and palette, in corners the template keeps free; which ones and where comes from `seededRandom(postId, 'carousel', slideIndex)`. Motif colors from the palette, visible on the paper.
- Page number "n/N" in DM Mono on every slide in the palette's text color. Instagram's own counter appears at the top right, so ours sits at the bottom right of the 4:5 slide; TikTok shows its own progress, so the 9:16 slides have none.
- No rubric label (D-047). The mascot appears only on the `cta` slide.

### 5. The two formats

- **Instagram 4:5 (1080x1350)**: margins 96 px left and right (the 3:4 grid crop takes 34 px), text and the giant word inside x 96 to 984; the cover must read as a 3:4 grid tile.
- **TikTok 9:16 (1080x1920)**: the same slide content, laid out by the same template in the TikTok safe area (x 64 to 930, y 250 to 1440, about as big as the Instagram content area), with the paper, the wave band and the motifs filling the whole frame above and below it. No page number. The waving mascot of the `cta` slide stands inside the safe area, its feet may reach into the bottom band as in the reels.
- Both rendered by one `Carousel` composition per format (`Carousel-ig`, `Carousel-tiktok`), one frame per slide, each frame frozen as in the lab so the motifs are grown, written directly as JPEG (quality about 92, sRGB, checked under 8 MB).

### 6. Commands and checks

- `pnpm pipeline carousel <id>`: validates `carousel.json`, renders both formats into `out/ig/` and `out/tiktok/` (`--only ig|tiktok`), writes `out/render.json` with a content fingerprint of `carousel.json` per format (as reels do, D-038 review) and moves the post to `rendered` once both formats are fresh. `--scale 0.5` for a quick look, written to `packages/pipeline/out/render/<id>/`, never over the post's files (as for reels).
- `pnpm pipeline check <id>` branches on `post.format`. For a carousel:
  - errors: the em dash; formula contrasts, stock framing, intensifiers and hype words in any slide text (`style.ts`); sources missing or checked more than 120 days before publication; slide count, first and last kind; two neighboring slides on the same palette; a giant word under its floor size; the last slide without "refattura.it"; a stale render;
  - warnings: dark and light palettes not alternating; a title over 40 characters, a body over 90, more than about 30 words on a slide; the caption rules of reels (first line, closing question); a supplier the Refattura guides do not list as needing an autofattura.
- `pnpm pipeline ready <id>`: as for reels, only without errors and with a fresh full render of both formats.

### 7. Code layout

- `@reelkit/schema`: `Carousel`, `CarouselSlide` (discriminated union on `kind`).
- `@reelkit/brand`: `layerColors`, the 4:5 and 9:16 boxes of each template (`carouselLayout`), so the check and the video share one rule, as `cardBoxFor` does for reels.
- `packages/video/src/compositions/carousel/`: `Carousel.tsx` and one file per kind; the pieces the templates need move out of the lab kit (`Layered`, `Sheet`, `VerdictStamp`, `Logotype`, the label `Title`), the lab imports them back so it keeps rendering.
- `packages/pipeline`: the `carousel` command, the carousel branch of `check`, post paths for `out/ig` and `out/tiktok`.

### 8. Guidelines

- `generation.md`, new "Carousels" section: the arc (cover with a question or a stake from the viewer's week; slide 2 that also stops the scroll; one idea per slide; examples or verdicts; the CTA slide with "refattura.it" and a save or send line), 6 to 10 slides, the slide kinds and their limits, every statement with its source as for reels, no rubric label.
- `brand.md`: the layered giant type and `layerColors`, the page number, the two formats and their safe areas.
- `strategy.md`: reels stay the main format; a carousel now and then, alternating with reels (about one every week or two, Edoardo's call), on any rubric; "Scadenzario" fits it best.

### 9. The first carousel

`content/posts/<date>-autofattura-si-o-no/` (placeholder date in the folder name, as for the reels): the six slides of the lab, rubric "Errori da evitare", goal `inform`, caption and hashtags in Italian. Sources: Meta's help page on ads taxes, AWS Tax Help, Google Workspace Help (D-039, D-040), Refattura's supplier guides for OpenAI, Figma and Microsoft 365, the Agenzia delle Entrate guide v1.10 (TD17). Rendered in both formats, checked, `ready-for-review`.

## Left to the builder

- Exact boxes, caps and floor sizes of each template in both formats, and the motif sets per kind and palette, as long as the result looks like the lab slides; the page number and the `cta` mascot kept apart.
- The library that reads the font metrics for the fitting (check its current documentation; Remotion packages, if any, at the exact version 4.0.544).
- JPEG quality and the render path (`--sequence --image-format=jpeg` or `renderStill` per slide), as long as files stay under the platform limits.
- The exact text limits of section 6, tuned on the first carousel.

## Testing

As for reels: no e2e or TDD scaffolding. Real renders of the first carousel in both formats, looked at slide by slide and as a 3:4 grid tile; `pipeline check` run on it and on a copy with deliberate errors (same palette twice, a long giant word, an em dash); `pnpm typecheck` and `pnpm brand:contrast`.
