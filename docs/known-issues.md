# Known issues

Small problems found and deferred on purpose: none of them is visible in the reels rendered so far. Fix them when they show up in a reel or when the code around them changes. Remove an entry once it is fixed (the commit is the record).

## Outside this repository

- **Question rule and lowercase, in Redo.** The style rule `question` of Redo's `ai-style.ts` (`redergo-hub`, `apps/api/src/modules/content/checks/ai-style.ts`) uses `\p{Lu}` with the `i` flag, which also matches lowercase letters, so "...va bene? forse" counts as a question answered at once. Fixed in reelkit's port (`packages/pipeline/src/check/style.ts`, 2026-11-25); `redergo-hub` is read-only from here, fix it there in its own session.

## Carousels (D-049 review, deferred)

- **No stale render in `check.json`.** `pipeline check` gives no `render-stale` finding for a carousel; `pipeline ready` refuses a stale format anyway. Reels warn in `check.json`.
- **Raw schema error in `ready`.** `ready` computes the stale formats before testing the errors, so an invalid `carousel.json` ends with Zod's raw error after the clean `carousel-schema` finding. It fails safe.
- **Unknown characters measured as "o".** A character missing from `packages/brand/src/glyph-widths.json` is measured with the width of "o"; a wider glyph (an ellipsis, an arrow) would be measured too narrow. Add it to `scripts/glyph-widths.ts` and run `pnpm brand:glyphs`.
- **Fingerprint after the render.** `renderCarouselPost` fingerprints `carousel.json` after rendering instead of the file it loaded; an edit during the render would be recorded as rendered.
