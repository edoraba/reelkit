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
