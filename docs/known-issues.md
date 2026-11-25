# Known issues

Small problems found and deferred on purpose: none of them is visible in the reels rendered so far. Fix them when they show up in a reel or when the code around them changes. Remove an entry once it is fixed (the commit is the record).

## Outside this repository

- **Question rule and lowercase, in Redo.** The style rule `question` of Redo's `ai-style.ts` (`redergo-hub`, `apps/api/src/modules/content/checks/ai-style.ts`) uses `\p{Lu}` with the `i` flag, which also matches lowercase letters, so "...va bene? forse" counts as a question answered at once. Fixed in reelkit's port (`packages/pipeline/src/check/style.ts`, 2026-11-25); `redergo-hub` is read-only from here, fix it there in its own session.
