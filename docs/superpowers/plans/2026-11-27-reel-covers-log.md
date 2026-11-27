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
  Task 3: complete (19a0b82, tests: pnpm typecheck; pipeline cover on TD17 and on a carousel -> as expected)
- Task 4: Ruling: the `highlight in title` refine leaves the PostCover schema (Task 1 had it): with it, a wrong highlight made every command fail on parsing post.json instead of giving the readable `cover-highlight` finding; `pipeline cover` refuses such a cover itself - cost if wrong: none, both paths stop it.
- Task 4: probes on a copy of the Lo risolve reel (2026-12-18-probe-cover, deleted): 7 words -> cover-title-words; "Autofatturazionecomunitaria facile" -> cover-title-wide; beat b99 -> cover-scene "not a beat"; b04 (app) -> cover-scene "product scene"; b02 (no scene) -> cover-scene "no scene"; highlight "IVA" not in title -> cover-highlight; 7 words on 4 lines -> cover-title-words and cover-title-lines; every long title -> cover-title-long. No cover (Errori reel) -> cover-missing.
- Task 4: staleness on TD17: title edited after the cover render -> check warns cover-stale, ready prints "cover: out/cover.jpg is missing or older than its inputs, run `pipeline cover ...`" and exits 1, status unchanged; title restored -> ready passes.
  Task 4: complete (ceb489a, tests: pnpm typecheck; check probes and the stale probe -> as expected)
- Task 5: covers of the five reels rendered with the plan's titles; TikTok frames 1.5, 1.87, 1.8, 3.53, 2.13 s. All five `ready-for-review`; their other findings are the same codes as before the covers. Looked at full size and as 3:4 tiles 360 px wide: title, card and stamp read; no correction round needed.
  Task 5: complete (5b9cff1, tests: pipeline cover and ready on the five reels -> ready-for-review)
- Task 6: `pipeline grid` on the nine posts: nine tiles newest first (reel mark one square, carousel two), findings: Storie/autofattura/Errori a palette twice and three dark in a row, autofattura/Errori/Scadenzario a palette twice (the notte pair of 12-07 and 12-09, as expected). With the TD17 cover moved aside (`--count 3 --from 2026-11-01`): a gray tile and "no cover image"; cover put back.
  Task 6: complete (9ef60e1, tests: pnpm typecheck; pipeline grid full and with a missing cover -> as expected)
- Task 7: generation.md Cover section turned into rules, strategy.md points to pipeline grid, CLAUDE.md commands and status, D-051, spec status. format:check green, typecheck green, pipeline check on all nine posts: 0 errors.
  Task 7: complete (a41e4fb, tests: format:check, typecheck, check on nine posts -> 0 errors)
- Final: review by a fresh reviewer (opus): no critical; 2 important, 8 minor. Review Focus 1, 2, 3 and 5 held; 4 held only literally (I1).
- Final: fixed I1, the TikTok frame inside the card's fade on a short hook - probe (a 1.4 s counter hook before a bloom) RED frame 32 in a fade from frame 28, GREEN frame 27; the frame is now capped one frame before the card starts to fade (`cardLeaveFrame` in post/timing.ts, `cardExitFrames` and `counterThumpFrames` shared by brand and the scene kit); the five reels' frames unchanged (1.5, 1.87, 1.8, 3.53, 2.13 s); ScenesLab frame 60 identical (PSNR inf).
- Final: fixed I2, the cover card narrower than in the reel - probe (a notification with three lines of about 40 characters) RED lines wrapped and overlapping, GREEN one line each; the card is drawn in the reel's own box (866 px), scaled 1.3 for invoice and calendar (about 700 px inside it) and 1.1 for the wider kinds; the five covers re-rendered (invoice and calendar as before, the choice card in the reel's proportions).
- Final: Ruling: D-051 corrected: the TikTok frame is "never once the headline or the card starts leaving", and a hook too short for its card to settle shows the card fully drawn, still rolling - cost if wrong: such a TikTok cover shows a counter mid-roll.
- Final: minor (deferred): grid shows the oldest posts without --from.
- Final: minor (deferred): a draft reel or carousel without its JSON stops the grid.
- Final: minor (deferred): the calendar year of a cover is not in its fingerprint.
- Final: minor (deferred): ready names a stale render and a stale cover in two runs.
- Final: minor (deferred): gridFindings reports a neighbor pair twice.
- Final: minor (deferred): orphaned comment above cardSettleFrames in stage.ts.
- Final: minor (deferred): headlineTimes import apart from the other imports in check.ts.
- Final: minor (deferred): cardSettleFrames copied by hand from the scene kit.
- Final: Ruling: the reviewer's "declined to judge" lines stand as it set them (lab page colors, the later-beat card on the hook palette, taste, code changes outside fingerprints as for render and carousel, a cover block on a carousel ignored, spawnSync on win32 as for the carousels, the carousels' content, Freeze in a Still outside the card checked by eye) - cost if wrong: none found on the renders.
