# Editorial strategy

> **DRAFT of 2026-11-17, to be approved.** Pillars, rubrics and frequency are proposals: `/plan-quarter` uses them only after Edoardo's approval.

## Audience

People who receive invoices from foreign suppliers and must issue autofatture (self-issued invoices):

- **freelancers and small businesses** that buy software, advertising, hosting and services from EU and non-EU suppliers;
- **accountants and firms** that manage these autofatture for many clients, in monthly batches.

What they have in common: little time, fear of making mistakes and getting penalties, no desire to study the regulations.

## Content pillars

1. **Common mistakes and penalties**: what happens if you get it wrong or forget, how to avoid it.
2. **Deadlines and tax calendar**: the dates that matter for autofatture.
3. **Documents explained simply**: TD17, TD18, TD19, integrazione (integration), reverse charge, in 30 seconds.
4. **Stories and typical situations**: the invoice for a foreign service, the supplier who does not reply, the end-of-month batch.
5. **How Refattura solves a concrete problem**: from the supplier's PDF to the autofattura, without exaggerated promises.

## Rubrics

The rubric names are published content and stay in Italian (English gloss in parentheses).

| Rubric                                       | Pillar | Format            | Dominant palette | Frequency                                          |
| -------------------------------------------- | ------ | ----------------- | ---------------- | -------------------------------------------------- |
| "Errori da evitare" (mistakes to avoid)      | 1      | reel              | Notte (dark)     | 1 per week                                         |
| "TD in 30 secondi" (TD in 30 seconds)        | 3      | reel              | Blu (dark)       | 1 per week                                         |
| "Storie di fatture" (invoice stories)        | 4      | reel              | Viola (dark)     | 1 every 2 weeks                                    |
| "Lo risolve Refattura" (Refattura solves it) | 5      | reel              | Azzurro (light)  | 1 every 2 weeks                                    |
| "Scadenzario" (deadline calendar)            | 2      | carousel          | Ghiaccio (light) | 1 every 2 weeks at most                            |
| "A o B?" (A or B?)                           | 1, 3   | short reel (30 s) | Lavanda (light)  | wildcard, replaces a rubric when variety is needed |

The dominant palette is the palette of the hook scene and of the cover; the rest of the reel follows brand.md (palettes alternated). Proposal of 2026-11-25, to approve: the first draft used the flat backgrounds of Phase 0 (`red`, `green`, `ink`...), retired with the cut-paper direction. Red, green and amber stay on stamps (an error, a right answer), never as a paper.

## Frequency

Reels are the main format, and they do better than carousels on Instagram and TikTok (Edoardo, 2026-12-15, after the first posts went out, five reels and five carousels: "funzionano meglio i reel dei caroselli"), so their share grows: 3 reels per week, a carousel at most once every two weeks in place of one of them, on any rubric; "Scadenzario" fits it best (D-048). Before that (2026-11-27, "un carosello ogni tanto") a carousel came every week or two. Check the share again when Redo shows the numbers of more posts.

Proposed typical week:

- Monday: "Errori da evitare" reel;
- Wednesday: "TD in 30 secondi" reel;
- Thursday, every two weeks at most: a carousel ("Scadenzario" or any rubric) in place of a reel;
- Friday: "Storie di fatture" or "Lo risolve Refattura" reel, in alternate weeks.

## Profile grid

- Every block of 3 consecutive posts has three different dominant palettes.
- Every grid row has at least one light cover (Azzurro, Ghiaccio, Lavanda) and one dark cover (Blu, Notte, Viola).
- Two neighboring covers (also vertically in the 3-column grid) do not share the same dominant palette.
- Check with `pnpm pipeline grid` (D-051) before approving: the posts newest first in the 3:4 tiles of the grid, with the rules above checked on the sequence of posts (every new post shifts the rows by one): a palette twice in three consecutive posts, three light or three dark in a row, the same palette three posts apart.

## Profiles

The Instagram and TikTok accounts of Refattura (D-054, Edoardo, 2026-11-30). The texts are published content, in Italian.

- **Profile picture**: the two-tone logo mark of the site icon on sheet white paper, the same on both. From `packages/video`: `pnpm exec remotion still ProfilePicture out/lab/profile/icona.png --props='{"variant":"icona"}'` (1080x1080, cropped to a circle by the apps).
- **Account type**: Instagram professional account, business; TikTok business account. Buffer publishes automatically only to these (D-053).
- **Username**: `refattura` on both (fallback `refattura.it`).
- **Name**: "Refattura | Autofatture estere" (30 characters, the limit). Instagram searches the name field, so it holds the word people look for.
- **Category**: Software, or the nearest one the app offers.
- **Instagram bio** (129 of 150 characters):

  ```text
  Le autofatture delle fatture estere, dal PDF al tuo gestionale.
  Per partite IVA e commercialisti.
  Prova gratis con 3 autofatture.
  ```

- **TikTok bio** (63 of 80 characters): "Le autofatture delle fatture estere, dal PDF al tuo gestionale." When the website field is missing, a second line "refattura.it".
- **Links**: `https://refattura.it/?utm_source=instagram&utm_medium=social&utm_campaign=bio` and the same with `utm_source=tiktok`, so visits from the bio show in Analytics.
- **Contact**: info@refattura.it, no phone number.
- **Facts**: the free trial with 3 autofatture is the one of refattura.it/pricing (checked 2026-11-30): change the bio when the pricing changes. "Dal PDF al tuo gestionale" is the tagline of the LinkedIn banner.

## LinkedIn (D-056, draft to approve)

- About 3 page posts a week, alternating the two audiences (commercialisti; PMI e partite IVA) and the formats: a PDF document or a sequence of images for steps, one image for a number, a case or the product, text alone now and then. Every post unique (`generation.md`, "LinkedIn posts").
- Goals vary from post to post (sign-ups, informing, being recommended by a commercialista to the clients); after a few weeks the numbers say which work.
- Best slots in the European data: Tuesday and Wednesday afternoon (no Italian data exists).
- Reels: under 30 seconds they reach less on LinkedIn (0.86 times the average): only some, chosen.
- The strongest lever is people: the same text posted by a person reaches 2.7 times the page, and an employee's post in their own words 7.7 times a plain reshare. Proposal to decide: a personal version of some posts for Edoardo's profile.
- Facts from the study of 2026-11-30 (Socialinsider, Metricool and Buffer 2026 benchmarks, van der Blom's November 2026 update, LinkedIn Help): on company pages document posts have the highest engagement but lost 15% of reach in 2026; posts with 5 or more images reach 1.75 times a single image; LinkedIn shows images up to 4:5.
