# January reel batch (design)

Date 2026-12-15. Status: approved by Edoardo in chat on 2026-12-15 ("Sì, parti"). Content is private (D-060): this file names the posts by id and their topics in English, never their text.

## Intent

The calendar in Redo ends on 2026-12-24. Edoardo wants new posts from 2027-01-07, and more reels than carousels: on Instagram and TikTok the reels did better than the carousels of the first weeks (five and five), so `guidelines/strategy.md` now says 3 reels a week and a carousel at most every two weeks (2026-12-15). The holidays stay empty: the audience thinks little about invoices then, and the 15 January deadline for December's foreign invoices falls inside the batch, a true hook.

## Goals, non-goals, anti-goals

- **Goals**: six reels on topics no published post has covered, two for sign-ups and four to inform, `ready-for-review` and handed to Redo as drafts with `pnpm pipeline redo-push`; the profile grid rules of `strategy.md` hold over the sequence.
- **Non-goals**: carousels, LinkedIn posts and ads; new scene kinds or pipeline code; scheduling (Edoardo does it in Redo: the folder dates are placeholders).
- **Anti-goals**: a regulatory statement not checked on its primary source; a product claim the Refattura code does not back; hype or plan numbers; a reel that repeats a published post (AWS and Google Workspace without autofattura, the code of a software bought abroad, the end-of-month batch, the dollar exchange rate are taken).

## Constraints

- `guidelines/generation.md`, `brand.md` and `strategy.md` as they are, re-read before every script.
- One Gemini request per voice (free tier, D-029).
- Every product claim checked in `../refattura` (read-only), every rule on Normattiva or the Agenzia delle Entrate, with source and date in `post.json`.

## Approaches

- **A. One reel at a time with the current pipeline (chosen).** Script, voice, timing, mascot, sound, render, cover, check, as the first batch was made; the scene kit covers every topic below.
- **B. Fixed formats per rubric** (approach C of D-038): faster per reel, but it waits for retention numbers that do not exist yet.
- **C. Reels cut from the published carousels**: cheap, but they repeat topics the profile already has.

## The batch

| Id                                              | Rubric               | Goal   | Topic                                                                                                                                                                            |
| ----------------------------------------------- | -------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `2027-01-07-merce-dall-estero`                  | TD in 30 secondi     | inform | Goods bought outside Italy: from an EU supplier an autofattura is due; imported from outside the EU through customs it is not; goods of a non-EU supplier already in Italy: TD19 |
| `2027-01-09-lo-risolve-codice-td`               | Lo risolve Refattura | signup | Replaces "Accorpa fatture" (no primary source lets one autofattura cover several invoices): the TD code chosen by a rule, a closed question when in doubt, the customs warning   |
| `2027-01-12-autofattura-scartata`               | Errori da evitare    | inform | Replaces the late autofattura (the penalty of a few days late is not settled on the sources): an autofattura rejected by the SdI is not issued, five days to send it again       |
| `2027-01-14-a-o-b-iva-straniera`                | A o B?               | inform | An EU supplier charges its own VAT: an autofattura, or a corrected invoice from the supplier?                                                                                    |
| `2027-01-16-storie-amazon-inversione-contabile` | Storie di fatture    | inform | An order on Amazon from an EU seller, with an invoice that says reverse charge                                                                                                   |
| `2027-01-19-lo-risolve-promemoria`              | Lo risolve Refattura | signup | The reminder before the 15th: Refattura writes only when last month's invoices are still waiting                                                                                 |

The dominant palettes follow the rubrics (Blu, Azzurro, Notte, Lavanda, Viola, Azzurro): no palette twice in three posts, light and dark alternated. `pnpm pipeline grid` checks the sequence before `ready`.

## Left to the builder

Hooks, scripts, scenes, mascot actions, covers, captions, hashtags and sources, under the guidelines. A topic whose facts do not hold on the primary source, or whose product feature does not work as described, is replaced by one of the next batch (the autofattura rejected by the SdI, the wrong TD code), and Edoardo is told. The order may change to keep the grid rules.
