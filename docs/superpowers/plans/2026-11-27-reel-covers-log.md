# Reel covers: execution log

The record of how `docs/superpowers/plans/2026-11-27-reel-covers.md` was executed on 2026-11-27 (inline, one session, "Native, qui"). Every **Ruling** is a decision taken on Edoardo's behalf where the plan or the spec left a gap, with what it costs if wrong; **Final** lines are the whole-branch review (a fresh reviewer) and what was fixed or deferred. The design is in the spec and in `docs/decisions.md` D-051.

- Branch: feat/covers-and-carousels (the carousel batch and the cover lab came first on it, D-050). No worktree (CLAUDE.md).
- Spec: docs/superpowers/specs/2026-11-27-reel-covers-design.md (approved by Edoardo 2026-11-27).
- Setup: Ruling: testing follows CLAUDE.md (no test framework, no TDD scaffolding; verify with typecheck, tsx probes, CLI runs and renders), as in the carousel run - cost if wrong: regressions caught only by renders, checks and the final review.
- Pre-flight:
- T1 -> T2: coverLayout, coverTitleLines(title, highlight). Consistent.
- T1 -> T3: PostCover on Post, cardSettleFrames. Consistent.
- T3 -> T4: coverCard, staleCover. Ruling: headlineTimes moves from check/check.ts to post/timing.ts (re-exported by check.ts), because post/cover.ts needs it and check.ts will import check/cover.ts, which imports post/cover.ts: a module cycle otherwise - cost if wrong: none, callers unchanged.
- T1 -> T6: gridFindings(GridPost[]). Consistent.
- Task 1: Ruling: cardSettleFrames gets a `choice-pick` key (26) besides `choice` (12, the second card enters 4 frames late), since a picked choice settles later - cost if wrong: none.
- Task 1: probes: Post.parse with a cover passes, a highlight outside the title throws; coverTitleLines('Meta Ads senza IVA?') = ['Meta Ads', 'senza IVA?']; gridFindings [blu, notte, notte, viola] reports the notte pair (and the three dark in a row), [blu, ghiaccio, viola, azzurro] nothing.
  Task 1: complete (f7c95ac, tests: pnpm typecheck -> ok)
- Task 2: Ruling: `SceneCard` takes an optional `at` (the card's frame) instead of being wrapped in `<Freeze frame={60}>` as the plan says: inside a Still the Freeze did not move the frame the card reads, so it stayed at frame 0, fully transparent (found on the first render: no card; a direct Invoice with local 60 showed it) - cost if wrong: none, the reel passes no `at` and reads its Sequence frame as before.
- Task 2: ScenesLab frame 60 rendered before and after the SceneCard change: PSNR inf (identical). Cover still of the TD17 sample matches the lab's B cover (title, card, mascot, stamp inside y 240 to 1680).
