# Private content storage: execution log

The record of how `docs/superpowers/plans/2026-12-14-private-content.md` was executed from 2026-12-14 (inline, one session, "Nativo"). Every **Ruling** is a decision taken on Edoardo's behalf where the plan or the spec left a gap, with what it costs if wrong; **Final** lines are the whole-branch review (a fresh reviewer) and what was fixed or deferred. The design is in the spec and in `docs/decisions.md` D-060.

- Branch: feat/private-content. No worktree (CLAUDE.md).
- Spec: docs/superpowers/specs/2026-12-14-private-content-design.md (approved by Edoardo 2026-12-14).
- Tests: `node:test` through `tsx --test` (`pnpm test`) for the config schema and the sync engine only, as the spec says; everything else is verified with CLI runs.
- Pre-flight:
  - T1 -> T4: `config`, `contentDir` consumed by `openContentStore` and `runContent`: consistent.
  - T2 -> T3: `ContentStore`, `FileMap`, `PostRef`, `Revision`, `SyncRecord` consumed by `sync.ts`: consistent.
  - T3 -> T4: `--from` is shared with `grid` (a date there). Superseded by the Task 3 ruling below: the engine takes it as a string.
- Task 1: `reelkit.config.json` with a strict Zod schema in `@reelkit/schema`; `paths.ts` reads it once, `contentDir` comes from `content.dir` (still `content` until the migration). `pipeline check` on one reel prints the same before and after. Complete (25228f4).
- Task 2: blobs, revisions, heads, the folder scan and `.sync.json`. Ruling: the scan sorts paths by code unit, not `localeCompare`, so the order never depends on the PC's locale - cost if wrong: none. Complete (770e634).
- Task 3: Ruling: `pullPost`'s `from` and `restorePost`'s revision are a string (the full revision name, or a number when only one revision has it), not a number: the two heads of a fork share their number, so a number alone cannot pick one - cost if wrong: none, a number still works when unique.
- Task 3: Ruling: the removal refusal reuses `ContentConflictError` (its files are the removed ones, the message names `--allow-removals`): one error type for "push stopped for this post" - cost if wrong: none.
- Task 3: Ruling: a sync record whose base revision is not in the bucket reads as a first pull on pull (adopt what matches) and as an error on push: pull never deletes on a guess, push never builds on a base it cannot see - cost if wrong: a push after switching buckets needs a pull first.
- Task 3: mutation check: removing the removal guard or the blob hash check fails their tests; the clause `heads[0] !== base` was redundant (covered by `!heads.includes(base)` and the fork check) and was removed. Complete (34a43e4).
- Task 3, after the commit: an automated security review flagged path traversal: a tampered revision with `../` in a file path, or a post id like `posts/..`, could make a pull write outside the content folder. Fixed with `isSafeRelPath` in the `Revision` schema, in `PostRef` and in the list of remote posts, and a containment check in every write; two tests RED then GREEN (10720c7).
- Task 4: `@aws-sdk/client-s3` 3.1189.0, exact. Ruling: the S3 client asks for checksums only when a call requires them (`requestChecksumCalculation` and `responseChecksumValidation` set to `WHEN_REQUIRED`): SDK releases since early 2025 add CRC32 checksum headers by default, which some S3-compatible services refuse; Redo uses the defaults on the same B2 account, so either should work, and the Task 5 probe checks it on the real bucket - cost if wrong: none, the engine checks every blob's SHA-256 itself.
- Task 4: Ruling: `runContent` takes a fourth argument, the files of `content restore <id> --from <n> [file...]`, missing from the plan's signature; restoring named files is in the spec - cost if wrong: none.
- Task 4: Ruling: the `content` row of `tools:check` counts in its exit status but not in the "run `pnpm bootstrap`" hint; a missing folder prints its own hint (pull from the bucket, or set `content.dir`) - cost if wrong: none.
- Task 4: Ruling: `content:format` also skips `.sync.json`, and calls Prettier in batches of 40 files (the Windows command line limit) - cost if wrong: none.
- Task 4: offline checks: `content status` with storage `none` prints the `none` message, exit 1; `tools:check` shows the content row; `ready` on a ready reel behaves as before and changes no file; `content:format` formats 75 JSON files and changes none; `pipeline check` on another reel shows no `*-stale`.
