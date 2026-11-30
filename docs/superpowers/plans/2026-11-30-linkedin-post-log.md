# The LinkedIn post: execution log

Decisions taken on Edoardo's behalf while writing and executing `2026-11-30-linkedin-post.md`. Format: "Task N: Ruling: ... Cost if wrong: ...".

## Plan

- Plan: Ruling: native execution in this session (Edoardo asked for the plan and then the build in one go), with one fresh reviewer on the whole branch at the end, as for the publishing milestone. Cost if wrong: mistakes inside a task surface only at the final review.
- Plan: Ruling: the branch is `feat/linkedin-post` again (the spec's branch of the same name was merged and deleted). Cost if wrong: none, a name.
- Plan: Ruling: `linkedin.json` carries `postId`, like `carousel.json` and `script.json`, so a file copied into the wrong folder fails on load (the spec's shapes leave it out). Cost if wrong: one line per file.
- Plan: Ruling: the PDF writer of the carousels moves to `post/pdf.ts`, parameterized, and `post/linkedin.ts` becomes the LinkedIn post module (the name now fits the post format, not the carousel's document). Cost if wrong: an import path.
- Plan: Ruling: the PDF of a LinkedIn post is fingerprinted on `linkedin.json`, the post's `title` and `date` (its title and dates are in the PDF's metadata); the carousels' PDF stays on `carousel.json` alone. Cost if wrong: a PDF repacked after a title edit, a second.
- Plan: Ruling: `render-stale` is an error on a LinkedIn post, as the spec lists it, while it stays a warning on carousels (where `ready` gates it). Cost if wrong: `check` fails until the slides are rendered, which is the order anyway.
- Plan: Ruling: the Instagram caption warnings (`caption-first-line` at 125, `caption-question`, `source-line-url`) do not apply to LinkedIn posts: LinkedIn has its own hook rule (`linkedin-hook` at 140), does not ask for a closing question (`generation.md`: "a sincere question is fine"), and shows links. Cost if wrong: a LinkedIn caption without a question, or with a link, goes to review without a warning.
- Plan: Ruling: with `rubric` optional in the schema, `check` errors `rubric-missing` on reels and carousels, and errors `hashtags` outside 3 to 5 on them (the schema's old minimum). Cost if wrong: none for the nine posts, which all have both.
- Plan: Ruling: `regola.rows` are objects `{ code, text }` instead of the lab's pairs. Cost if wrong: a rename in `linkedin.json` files.

## Task 1

- Task 1: Ruling: the schema went in its own commit without the lab's `content.json`, which moved with the composition in Task 2, so every commit typechecks (the old lab read the old shape). Cost if wrong: none.
- Task 1: Ruling: every slide shape is a strict object, and `linkedin.json` is read by its key (`reuse` or `slides`) rather than through the union, so a misspelled field or a file with both shapes fails with the field's name instead of Zod's "no union member matched". Cost if wrong: none.

## Task 2

- Task 2: Ruling: `brand/fonts.ts` exports `fontsReady`, the promise of every face loaded and added: `@remotion/fonts` adds a face to `document.fonts` only after loading it, so `document.fonts.ready` can resolve while the type is still the fallback and the check would measure the wrong text. Cost if wrong: none, the other compositions keep their render delays.
- Task 2: Ruling: the overflow check measures only across (`scrollWidth` against `clientWidth`, the right margin) and the bottom against the footer rule; not `scrollHeight`, because a title at line-height 1.1 has glyphs reaching past its line boxes (73 px of scroll in 70 px on the first lab image), which is no overflow. Cost if wrong: a text that overflows only inside a fixed-height box would pass; no template has one.
- Task 2: Ruling: Remotion mounts a composition in an off-screen portal of no size and moves it into the page later, so the check waits (every 20 ms, up to 5 s) for the image to have a size before measuring; in a render, an image never laid out fails the render, in Studio the check gives up silently. Cost if wrong: a five-second wait before an error that should never happen.
- Task 2: Ruling: the app panel of Il prodotto is not measured: its window behind and its chip overhang on purpose, and its size is fixed. Cost if wrong: none, its only text (`body`) is measured.
- Task 2: Result: `pnpm render:linkedin` through the new composition gives 14 of 16 images identical to the baseline and two at PSNR 82 and 84 dB (JPEG noise).

## Task 3

- Task 3: Ruling: `pipeline linkedin` captures Remotion's output instead of showing its progress, to print only the page's `linkedin-overflow` lines when the render is cancelled (Remotion also prints the source line that threw, which is filtered out); other failures print the output's last 15 lines. Cost if wrong: no progress bar during a render of a few seconds.
- Task 3: Ruling: images up to 5 MB each (LinkedIn's limits through Buffer are higher; ours are about 100 KB). Cost if wrong: none in practice.
- Task 3: Result: on a throwaway post with the lab's checklist (deleted before the commit): 5 images and a 5-page PDF, both ignored by git, record with both fingerprints, status `rendered`; `--scale 0.5` wrote only to `packages/pipeline/out/render/` and left the PDF's bytes; switched to `images`, the render removed the PDF and its fingerprint; a highlight too long for one line stopped the render with "slide 1, title: runs past the right margin (right edge at 1267 px, at most 986)", a confronto with four long items per column, at `--scale 0.5`, with "slide 3, columns: runs into the footer (bottom at 1229 px, at most 1184)". The carousel PDF through the moved writer kept its bytes.
- Task 3: Found: a JSON file written by Windows PowerShell 5.1 `Set-Content -Encoding utf8` starts with a byte order mark, which `JSON.parse` refuses ("is not valid JSON"); the pipeline reads every JSON that way. Not fixed: hand-written files come from editors and Prettier, which write no BOM; noted in `docs/known-issues.md` at the end.

## Task 4

- Task 4: Ruling: `slideTexts` (every published text of a slide) lives in `post/linkedin.ts`, not in `check/linkedin.ts` as the plan said: the duplicate check needs it too, and `check/linkedin.ts` imports the duplicate check. Cost if wrong: none.
- Task 4: Ruling: the 3-grams of a creative or a caption are taken over its texts read in order as one text, not per text and united as the plan said: a supplier's name alone ("AWS") has no 3-gram of its own, and the spec counts the brands' names in the creative. Cost if wrong: two lists of the same suppliers in another order score lower; the old pair still scores 0.78.
- Task 4: Ruling: thresholds `DUPLICATE.creative = 0.3` and `DUPLICATE.caption = 0.3`. Measured on the lab: the old comparison pair (the `confronto-commercialisti` of commit `df8f570` against today's `confronto-pmi`) scores 0.78 on the creative and 0.00 on the caption; the highest pair of the current lab 0.06 on the creative and 0.04 on the caption (both `regola-pmi` and `confronto-pmi`). The spec's 0.53 came from another tokenization in the design check; the margin is wide on both sides. A caption reworded in a few words keeps well over half of its 3-grams. Cost if wrong: two posts that share a long sentence but differ otherwise could fail; the message says which pair and how much.
- Task 4: Ruling: a reel's or carousel's caption pasted on a LinkedIn post that reuses its media is compared on the caption and the title together (as between LinkedIn posts), so a pasted caption under another title scores 0.88, not 1. Cost if wrong: none, still far above 0.3.
- Task 4: Ruling: `pipeline ready` relies on the check's errors for LinkedIn posts (`render-stale` and `reuse-stale` are errors there), so it looks at no render of its own for them. Cost if wrong: none.
- Task 4: Result, with throwaway posts (deleted before the commit): the lab's twelve creatives as LinkedIn posts give no `linkedin-duplicate`; the old pair, with a long caption of its own, fails on the image at 0.78, both ways; two posts reusing the same carousel's document fail; a reused carousel with its PDF missing gives `reuse-stale` with `pipeline carousel ... --only linkedin`, a missing post, a reel as `document` and a LinkedIn post as `document` give their causes; a carousel's caption pasted over gives 0.88; the published text of a text-only post with no hashtags ends with the caption (or the sources line); `audience-missing`, `hashtags-linkedin` (4) and `linkedin-hook` (170 characters) fire; `jargon` fires on the PMI posts ("reverse charge" in caso-pmi) and never on the commercialisti's TD codes. `example-unmarked` fires on the lab's two caso and two prodotto posts, whose texts do not say "esempio": the real posts must. `pipeline check` on the nine existing posts gives the same `check.json` as before (no diff).

## Task 5

- Task 5: Ruling: the three posts, each from the lab's approved images and a caption written for LinkedIn (never the Instagram one):
  - `2026-12-01-linkedin-tre-controlli-lotto`: commercialisti, `inform`, the lab's checklist of five images as a PDF document.
  - `2026-12-02-linkedin-chi-ti-fattura-con-iva`: PMI, `signup` (the free trial of 3 autofatture, refattura.it/pricing as checked for `strategy.md` on 2026-11-30), the lab's confronto as one image. Folder date Wednesday 2 December instead of the plan's 3 (`strategy.md`: Tuesday and Wednesday).
  - `2026-12-08-linkedin-codici-da-girare-ai-clienti`: commercialisti, `recommend` (a document to pass on to the clients), reusing the PDF of the carousel `2026-12-16-td17-td18-o-td19`.
    Folder dates are placeholders, as for the other posts. Cost if wrong: Edoardo rewrites a caption or picks other images; the files are the whole post.
- Task 5: Ruling: the sources are copied from the posts that state the same facts (the TD codes carousel, the deadline reel, the suppliers carousel), with their `checked` dates. Cost if wrong: a source checked on 25 or 27 November instead of today; all within the 120 days.
- Task 5: Result: the two creatives rendered (5 images and a 5-page PDF, 1 image), looked at on a contact sheet: the approved look, nothing cut, the folio on the document's pages, `refattura.it` on the single image. `check`: no errors; warnings on the two posts with creatives are the lists of suppliers (`style-triad`, `style-uniform` from the short labels counted as sentences) and the suppliers that invoice with Italian VAT (`supplier`), which is what the posts say; the reuse post has none. All three `ready-for-review`; `pipeline grid` does not show them; `git status` lists no JPEG or PDF of theirs.

## Task 6: fresh review

A reviewer that had not seen the execution read the branch against the spec and the plan: no blocking bug, seven findings, all fixed.

- Review 1: Ruling: `as: "images"` takes at most 9 slides (`MAX_LINKEDIN_IMAGES`): the publishing spec records Buffer's limit of 9 LinkedIn images, while the LinkedIn spec's "1 to 10" came from LinkedIn's own 20; a document keeps 10. Cost if wrong: a tenth image needs `as: "document"`.
- Review 2: Ruling: a post switched to `reuse` or text only gets `render-stale` while its earlier creative's images, PDF or `render.json` are in `out/`, and `pipeline linkedin` removes them, so `redo-push` can never hand over a stale PDF of its own. Cost if wrong: none.
- Review 3: the cover lab (`collect.mjs`) counted the LinkedIn posts as reels and shifted the covers: it skips them now.
- Review 4: the overflow check re-ran only on a new slide index, so in the lab most images (index 0 one after the other in the same tab) were never measured: the slide is in the effect's dependencies now. Proved with a lab title made too long on the third frame in a row of a single tab, which now stops the render.
- Review 5: a reused post that does not load (an invalid `post.json` or `carousel.json` mid-edit) made `check` crash: it is `reuse-stale` with the schema's message now.
- Review 6: Ruling: the split bar's VAT label was fixed text ("IVA 22% che aggiungi") outside the checks: the slide takes an optional `rate` (4, 5, 10, 22 by default) and both labels (`SPLIT_LABELS`) go through `slideTexts`. The colors and shadows written in the composition moved to `@reelkit/brand` (`linkedinTones`, `linkedinShadows`; CLAUDE.md, "never a hand-written color in a component"); the tints of the framed line and the verdicts mix with a pure white token (`tintBase`), because the app's `sheetWhite` has a hue and turned them toward blue (PSNR 46 to 53 dB on three lab images until then). The lab is byte-identical to the baseline again (two images at 84 dB, JPEG noise as before). Cost if wrong: none.
- Review 7: Ruling: the checklist's last slide said "Una guida per ogni fornitore estero", but Refattura has guides for the common suppliers: it says "Una guida per i fornitori più comuni" now (the first try, "Le guide fornitore per fornitore", was stopped by the overflow check: its pill passed the margin by less than a pixel, so the message rounds up now), and both commercialisti posts carry the source of the supplier guides. The lab keeps its sample text. Cost if wrong: Edoardo's words on a published slide.
- Result: typecheck and Prettier pass; the three posts are `ready-for-review` again with the same warnings; a carousel and a reel give the same `check.json`; the throwaway posts of the tests were deleted.
