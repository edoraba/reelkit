# Brand for social

> **DRAFT, to be approved** (written 2026-11-17, brought in line with the reels on 2026-11-25). Until Edoardo approves it, no generation uses it as a definitive rule. Every recurring feedback becomes a rule written here.

Style reference: the visual grammar of match.creativelab (rhythm, text that follows the voice, a mascot that reacts, mockups that illustrate the sentence, SFX), never its identity. Palette, mascot, fonts and texts belong to Refattura.

## Distance from the reference (Edoardo's feedback, 2026-11-17)

The first test render looked too much like match.creativelab. Rule: take the **mechanisms** (what happens and when) from the reference, never the **signs** (how it looks). Do not use:

- the rotated lime box with black shadow as highlight;
- the dot grid in the background;
- the light cone under the mascot;
- tube limbs with white glove-like hands;
- the chapter label in the `01 / 03 · TITOLO` format under a segmented bar;
- in general, any element that is recognizable as "theirs" at a glance.

Every visual sign must come from the world of Refattura (paper, ledger, ink blue, stamps).

## Visual direction: cut paper (D-020 to D-038)

Every reel is made of cut-paper scenes after Matisse's papiers découpés (the `Reel` composition, D-031). The first visual system, squared paper and receipts on six flat backgrounds (D-015), is history: it lives only in the labs (`pnpm render:lab`, `pnpm render:test-reels`) and in the legacy `Demo`, never in a reel.

- **Scenes**: consecutive beats on the same palette share one paper scene: the paper color, organic motifs and an office object at the top, side motifs along the bottom lane (D-031, D-032).
- **Motifs** mix organic cut-outs (fronds, stars, blobs, coral, waves, kelp) with office objects (calculator, scissors, stapler, binders, stamp, pencil, envelope, coins, calendar, coffee, magnifier, pinned note), each animated by what it does. They move by changing shape (growing, opening, branching, flapping), not only by moving or rotating; motion runs on twos and edges boil every four frames, with gouache grain.
- **Transitions** are paper actions, alternated: **bloom** (layered organic shapes growing out of a motif) and **cut** (a dashed scissor line, then the two pieces fall away). No sliding between scenes. Collage and star exist in the labs but are not used.
- **Mascot-triggered transitions** decorate bloom and cut (scissors, blow) or add the pulled sheet, at most 2 per reel (D-032). The pulled sheet is paper with a torn, boiling edge held by the mascot, never a rigid slide.
- **Explainer cards** (D-038): cut-paper sheets with crisp text under the compact headline (invoice, counter, notification, choice, calendar, stamp, strike), placed by `cardBoxFor` in `@reelkit/brand`.
- **Product scene** (D-038): the Refattura app redrawn as vertical cards with the app's own tokens, components and labels (`packages/video/src/app-ui/`), each state sliding over the previous one. It is the only place where the app's look (Inter, app greys) appears.
- **Mascot lane**: the mascot lives at the bottom (feet on y 1634, standing between x 160 and 860 so the face stays clear of the platform buttons). It walks sideways like a flat cartoon, never mirrored; side motifs marked `front` can cover it as it walks behind them, which gives the scene depth. It holds props (scissors, stamp, calculator, magnifier, letter, watering can, sheet, PDF) kept upright in the hand (D-032).

## Colors

Colors come only from the six cut-paper palettes of `@reelkit/brand` (`cutoutPalettes`, D-027, palettes to approve), all in Refattura tones: blues, light blues, violets, whites. No warm colors: coral, lemon, pink and emerald made it look like a primary school (Edoardo, 2026-11-18). In code, colors always come from `@reelkit/brand`, never written by hand. Token source: `refattura/DESIGN.md`, copied to `packages/brand/src/tokens.ts`.

| Palette (`key`)       | Paper              | Text              | Key word label             | Tone  |
| --------------------- | ------------------ | ----------------- | -------------------------- | ----- |
| Blu Refattura (`blu`) | blue `#0052ff`     | white, 5.75:1     | sky strip, graphite text   | dark  |
| Notte (`notte`)       | navy `#0b1c58`     | white, 15.89:1    | sky strip, graphite text   | dark  |
| Viola (`viola`)       | violet `#6c38d2`   | white, 6.70:1     | lavender strip, graphite   | dark  |
| Azzurro (`azzurro`)   | sky `#84acff`      | graphite, 7.88:1  | white strip, graphite text | light |
| Ghiaccio (`ghiaccio`) | ice `#d9eaff`      | graphite, 14.50:1 | blue strip, white text     | light |
| Lavanda (`lavanda`)   | lavender `#cbc2fb` | graphite, 10.69:1 | violet strip, white text   | light |

| Paper and token                        | OKLCH                | Hex       | Role                                                            |
| -------------------------------------- | -------------------- | --------- | --------------------------------------------------------------- |
| `blue` (`inkBlue` of the app)          | 52.82% 0.2628 262.87 | `#0052ff` | Blu Refattura paper, the brand color                            |
| `navy`                                 | 26% 0.11 266         | `#0b1c58` | Notte paper, motifs, mascot limbs                               |
| `sky`                                  | 75% 0.13 264         | `#84acff` | Azzurro paper, key word strip on dark palettes                  |
| `ice`                                  | 93% 0.035 255        | `#d9eaff` | Ghiaccio paper                                                  |
| `violet`                               | 50% 0.22 292         | `#6c38d2` | Viola paper, key word strip on Lavanda                          |
| `lavender`                             | 84% 0.08 292         | `#cbc2fb` | Lavanda paper, key word strip on Viola                          |
| `white` (`sheetWhite`)                 | 100% 0.001 262.87    | `#ffffff` | Text on dark palettes, the mascot sheet, cards and small pieces |
| `ink` (`graphite`)                     | 21.03% 0.002 262.87  | `#181819` | Text on light palettes, outlines                                |
| `stampGreen`, `stampAmber`, `stampRed` | see `tokens.ts`      |           | Only on stamps, with their meaning (ok, decision needed, error) |

Rules:

- Never a pure white background: white is only for small cut pieces, cards and the mascot sheet.
- Consecutive scenes never share a palette; a reel alternates dark (Blu Refattura, Notte, Viola) and light (Azzurro, Ghiaccio, Lavanda) palettes.
- The palette changes when the concept changes, not at every beat.
- **Visibility** (D-026): every cut piece needs at least 2:1 luminance contrast with what it sits on (the background or another piece), text 4.5:1. With only blues and violets, luminance is the only separation: never blue with violet (1.16:1), sky with lavender (1.36:1), white on ice (1.22:1). Office objects choose the color of each piece with `pickerFor(palette)`, bloom transitions take their layers from `bloomLayers(from, to)`, and `pnpm brand:contrast` fails on a palette that breaks the rule.
- A side motif that can cover the mascot (depth `front`) must stand out from its white sheet and border by 2:1 too, or stay behind it (Edoardo, 2026-11-18: the mascot vanished behind the white frond).
- No gradients and no drop shadows: flat paper with gouache grain.
- **Retired**: `lime` (too bright for Refattura, Edoardo 2026-11-17), `markerYellow` and the pen underline (the D-015 highlights, replaced by the label of D-028), the six flat backgrounds of Phase 0 (`blue`, `ink`, `paper`, `sky`, `green`, `red`). They stay in `@reelkit/brand` for the labs and the `Demo` only.

## Typography

- **Headlines**: **Sour Gummy 800** (D-024) with the digits of **Shantell Sans** (D-037: Sour Gummy's 7 reads as a 1), through `headlineFamily`. 112 px from y 480, between x 96 and 930; 76 px (`compactHeadline`, at most 3 lines) when a scene card sits under it. Each headline appears word by word, every word 0.6 s before the voice says it (`headlineReadAheadMs`, D-045), and stays until the next beat or transition.
- **Key word** (D-028): a cut-paper **label**, a strip behind the whole word (ascenders and descenders included), in the label colors of the palette table. The word never sits half on the band and half on the background, and it turns to the band text color only where the strip has already arrived. The half-height highlighter (`marker`) is allowed only if its text color also reads on the background (3:1).
- **No rubric label on screen** (Edoardo, 2026-11-27, D-047): the rubric name is not drawn in reels, covers or carousels; it lives in `post.json` and in the caption.
- **Cards**: titles in the headline font, numbers, amounts, dates and codes in DM Mono.
- **Product scene**: the app's own fonts inside the app cards; the karaoke line above them (2 to 4 spoken words, up to 72 px) in the headline font.
- **Closing**: the tagline in the headline font (76 px), "refattura.it" in DM Mono (44 px).
- Bricolage Grotesque, Caveat and the playful font sets on trial in D-002 belong to Phase 0 (`pnpm render:fontlab`, the labs): not used in reels. Every font lives in `assets/fonts/` with its `OFL.txt`.
- **Giant words of the carousels** (D-048): Sour Gummy 800 cut two or three times from paper and stacked with an offset of 3.5% of the size, with the boiling edge; the colors come from `layerColors` in `@reelkit/brand` (every layer 2:1 on the paper and on the layer behind, the front 3:1 on the paper, D-026), printed by `pnpm brand:contrast`. Light papers take a dark front (Azzurro navy, Ghiaccio and Lavanda blue). The size fits the word to its slot (`fitBig`); titles break where `wrapTitle` breaks them, so the slide and the check agree.
- The cover type scale is designed in Phase 4.

## Safe zone and formats

- Reel and cover: 1080×1920, 30 fps. Carousel: 1080×1350.
- No text or sticker within 250 px from the top, 480 px from the bottom, 64 px from the left, 150 px from the right (Instagram and TikTok interface, `safeZone` in `@reelkit/brand`). Values to be verified on real screenshots of the app.
- The mascot's feet can go down into the bottom band; the face cannot.
- Scene cards live on the stage between the headline and the mascot (`stage`, `cardBoxFor`): never over the mascot's roll (y 1172) and never outside the safe zone; `pipeline check` refuses them otherwise.
- Carousel (D-048): Instagram 1080x1350 (the largest ratio of the publishing API), content inside x 96 to 984 and y 110 to 1260 (the 3:4 profile tile cuts 34 px at each side); TikTok 1080x1920, content inside the reel safe zone (x 64 to 930, y 250 to 1440), paper and motifs filling the rest. Page number "n/N" in DM Mono at the bottom right on Instagram only (Instagram draws its own counter at the top right; TikTok shows its own progress). The mascot appears only on the last slide.
- Cover: title and subjects in the central 1080×1440 band (from y 240 to y 1680, `gridCrop`), the one that stays visible in the profile grid.

## Logo

- Files: `assets/brand/logo.svg` (symbol) and `assets/brand/logotype.svg` (symbol and wordmark). Copied from `refattura/public/img/`, all rights reserved.
- The logotype sits only on white paper. On a saturated paper only the symbol, inside a white circle (not drawn yet: draw it when a cover or a carousel needs it).
- **Closing of every reel** (D-033): after the last word a bloom leads into a dark palette (Blu Refattura, or Notte when the last scene is already blue) with a white paper card, boiling sticker edge, holding the logotype, then the tagline and "refattura.it". 2.4 s, no voice; the mascot walks to the middle and waves.
- **Provisional** tagline: "autofatture, senza pensieri" (self-issued invoices, no worries). To be confirmed.

## Mascot

The mascot is the **invoice roll, A4 variant** (D-016), code in `packages/video/src/mascot/InvoiceRoll.tsx`:

- an A4 invoice sheet (1:1.41) with straight edges, a faint "REFATTURA" header with the faint logo mark on the right (both at 40% opacity, the face leads), table rows (description left, amount right) and a pill bottom right with no text;
- a roll of paper on top, with a spiral at the left end: it squashes for a moment at every pose change and sways with the idle;
- dot eyes (blink squashes them, happy turns them into arcs) and a small mouth that follows the voice (Rhubarb shapes, D-035);
- arms, loop hands and legs are pen doodles in the `pen` color of the palette, never white (they would disappear on the sticker border);
- **finish**: graphite outline under a white sticker border (D-019, D-023); outline, border and limbs boil with the scissor-cut edge. Roll and pill take the colors of the current palette.

The old provisional `Mascot` (sheet with folded corner and round eyes) stays only in the Phase 0 `Demo`.

Personality (proposal):

- a bit cynical about bureaucracy, never about the user: always on the user's side;
- practical: when there is a problem, it already has the solution in its pocket;
- expressive but not hysterical: it reacts, it does not shout.

What it never does: mock people who make mistakes, cry, appear sad at the end, touch or cover the text, make vulgar gestures.

Name: to be decided.

### Poses and expressions

- **Poses** (15, `packages/video/src/mascot/poses.ts`, D-032): `neutral`, `arms-up`, `wave`, `point`, `shrug`, `think`, `hold`, `lean`, `lean-r`, `hide`, `type`, `stamp`, `walk`, `push`, `pull`. Never mirrored: `lean` and `lean-r` are separate poses.
- **Expressions**: with dot eyes and no eyebrows, they come from the eyes (`open`, `happy` arcs, `wide`, `closed`, `half`), the mouth, the roll (tilt, lift, squash), the body lean and the arm pose.
- **Alternative scenes** (rare, at most one per reel): `reading` (glasses, a sheet, eyes running along the lines); desk and card terminal later.

### SVG layer naming

Every animated part is a `<g>` group with this `id`. An SVG exported from Figma with the same layer names attaches to the rig without code changes. ViewBox 400×600, feet at y 566. `rig.ts` (`RIG_LAYERS`) and `InvoiceRoll.tsx` follow this table (D-032).

| id                           | Content                                                | Pivot (rotation)              |
| ---------------------------- | ------------------------------------------------------ | ----------------------------- |
| `mascot`                     | the whole character                                    | 200, 566 (feet)               |
| `leg-l`, `leg-r`             | pen thigh, contains the shin                           | hip                           |
| `shin-l`, `shin-r`           | pen shin and foot (pointing outward)                   | knee                          |
| `body`                       | sheet, roll, arms and face (breathes)                  | 200, 470 (bottom edge)        |
| `roll`                       | rolled paper on top (squash on pose change, idle sway) | roll center                   |
| `arm-l-upper`, `arm-r-upper` | pen upper arm, contains the forearm                    | shoulders at mid sheet height |
| `arm-l-lower`, `arm-r-lower` | pen forearm, contains the hand                         | elbow                         |
| `hand-l`, `hand-r`           | loop hand                                              | wrist                         |
| `prop-l`, `prop-r`           | held prop, kept upright (scissors, stamp, calculator)  | hand                          |
| `sheet`                      | A4 sheet: REFATTURA header, table rows, pill           |                               |
| `head`                       | the face area                                          |                               |
| `eye-l`, `eye-r`             | dot eye (blink, happy arcs, gaze offset)               | eye center                    |
| `mouth`                      | mouth (Rhubarb shapes A to H and X, D-035)             | under the eyes                |

## Illustration style

Applies to mascot, motifs, office objects and cards:

- cut paper: flat paper colors with gouache grain, scissor-cut edges that boil every four frames, motion on twos;
- 2 or 3 colors per object, picked for visibility (`pickerFor`);
- no gradients, no realistic or offset shadows;
- everything vector (SVG) drawn in code, no generated raster images.

## Tone of voice

- Italian, using "tu" (informal you).
- Direct and ironic about tax bureaucracy, never about the reader.
- No useless jargon: every technical term (TD17, reverse charge, integrazione) explained in one sentence the first time it appears.
- Never the em dash in texts.

## LinkedIn: the sober system (D-056)

LinkedIn is not Instagram or TikTok: its images are "serie, pulite, curate" (Edoardo, 2026-11-30), like the creatives of the B2B brands there (Pennylane, Qonto). Nothing of the reels' cut-paper world appears on LinkedIn: no paper, grain, motifs, mascot, stacked giant words or the comic headline font. Reference: the LinkedIn lab (`pnpm render:linkedin`, `packages/video/src/lab/linkedin/`).

- **Format**: 1080x1350 (4:5, the tallest image the feed shows), alone, as a sequence of images, or as the pages of a PDF document. Margins 96 px.
- **Grounds**: flat, from the app tokens: light (`paperCool`), grey (`sheetGrey`), ink blue (`inkBlue`), navy (`paper.navy`). Never a gradient in the background (Edoardo: "gradient nel titolo ok, ma nel bg no").
- **Texture**: a fine ledger grid (54 px, 6 to 7% opacity) fading from the top right, and the logo mark as a large, faint supergraphic (5 to 6% opacity) cut by the bottom right corner. Nothing else behind the content.
- **Type**: the Refattura site's fonts: Bricolage Grotesque for titles (650, tight tracking), Inter for text, DM Mono for codes, invoices and data. No italic, no handwriting font. Titles and short texts with balanced lines (`text-wrap: balance`).
- **Key words**: on a flat pill of the brand color (ink blue with white text on light grounds; white or sky with ink text on dark ones), always on one line.
- **Gradient**: only inside the big numbers (ink blue to violet on light grounds, white to sky on dark ones).
- **Logo**: the real logotype bottom left on light grounds; on dark grounds the mark all white, every part of it, and "Refattura" in Bricolage. A thin rule above the footer; on the right "refattura.it" or the page number, in DM Mono.
- **Pictures**: the product drawn with the app's own components (`app-ui`) on a white panel with some depth (a window behind, a state chip floating out); invoices as clean documents, with the month's other invoices stacked under them and the line that matters framed, green when the invoice is fine as it is, red when it needs an autofattura; small charts and timelines, from sourced facts only; suppliers' logos from Simple Icons (CC0) in their own colors on a white tile, or the name or its initial on a plain tile when Simple Icons has none (AWS, OpenAI, Microsoft asked to be removed). Never a redrawn or altered logo, never a layout that suggests a partnership.
- **Leaders**: a leader starts exactly on what it points from (the edge of the framed line, with a dot) and ends on the dot of its note; no loose curves.
- **Templates** (lab): Il numero (a big number with a timeline or a bar), La regola (a table of codes, or logos), Il caso (an invoice and the line that matters), Il confronto (two columns of logos or cases), Il prodotto (a state of the app), La checklist (a sequence of images, or one card).
