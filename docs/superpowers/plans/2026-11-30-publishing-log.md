# Publishing, milestone 1: execution log

Plan `docs/superpowers/plans/2026-11-30-publishing.md`, spec `docs/superpowers/specs/2026-11-30-publishing-design.md`. Decisions taken on Edoardo's behalf, one line each.

- Setup: Ruling: no worktree, the work is on the branch `feat/publishing` in place - CLAUDE.md asks for no git worktrees - cost if wrong: none.
- Setup: Ruling: no unit tests; every step is verified by running the real command - CLAUDE.md "Minimal tests" - cost if wrong: a regression a unit test would have caught slips through.
- Task 1: Ruling: the sources lines now go through the published-text checks; five were shortened to the new rule (short, name and edition): the guide of the Agenzia delle Entrate is cited as "guida alle fatture elettroniche v1.10" (its full title has "esterometro", a jargon warning), the A o B line drops the code definitions ("integrazione", "beni"), Lo risolve drops "passo per passo" (a style error) - cost if wrong: Edoardo prefers the full official titles; the old texts are in git.
- Task 1: Ruling: the warning `style-punch` on "L'importo è un esempio." (TD17) stays: a short factual disclaimer, not a punchline - cost if wrong: one rewrite.
- Task 2: Ruling: `pipeline cover` draws the still again only when `cover.jpg` is stale, so a run that only adds `publish.mp4` leaves the committed cover bytes as they were - cost if wrong: none, a stale cover is still redrawn.
- Task 2: Ruling: the `out/check.json` of the nine posts, rewritten by the checks of Task 1, are committed with this task (they are still tracked until milestone 2 takes `out/` out of git) - cost if wrong: none.
- Task 3: Ruling: `--only linkedin` with `--scale` is refused (it makes no slides, so a scaled check has nothing to scale) - cost if wrong: none.
- Task 3: Ruling: the PDF's page is 1080 x 1350 points, one point per slide pixel, the slide drawn full page; title the post's `title`, author and creator "Refattura", producer "reelkit", dates fixed to the post's folder date - cost if wrong: LinkedIn shows a different title for the document; changed in one place.
