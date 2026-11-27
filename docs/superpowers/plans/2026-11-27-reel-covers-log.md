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
  Task 2: complete (da86b4f, tests: pnpm typecheck, remotion still Cover -> card, title, mascot, stamp as the lab)
- Task 3: headlineTimes moved to post/timing.ts with `completeMs` and `endMs` (the pre-flight ruling); check.ts re-exports it.
- Task 3: Ruling: the TikTok frame is late in the hook, max(ready + 200 ms, headline end - 400 ms), capped 2 frames before the headline leaves, not ready + 200 ms as the plan says: at the first complete moment (TD17 at 1.1 s) the label on "IVA" and the motifs were still growing; at end - 400 ms all five hooks show label, card and motifs settled (frames checked). Times: TD17 1.5 s, Errori 1.87, Storie 1.8, A o B 3.53, Lo risolve 2.13 (hook ends 1.9 to 3.93) - cost if wrong: a later frame could catch the start of a mascot gesture; checked on the five.
- Task 3: `pipeline cover` on TD17: out/cover.jpg 1080x1920, 229 KB; out/cover.json with inputs and tiktokCoverMs; status still ready-for-review. On the carousel 2026-12-09-autofattura-si-o-no: "is a carousel: its first slide is its cover", exit 1.
