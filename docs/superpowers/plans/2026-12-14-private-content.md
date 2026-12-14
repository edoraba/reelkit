# Private content storage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move every post's texts, voices and outputs out of the public git repository into a private B2 bucket used as a revision store, with a committed config file and the keys in Envergo.

**Architecture:** A committed `reelkit.config.json` names the content folder (a sibling of the repo) and the storage. A small sync engine in `packages/pipeline/src/content/` stores files as content-addressed blobs and every push of a post as an append-only revision record, behind a `ContentStore` interface (an S3 implementation for B2, a folder implementation for tests). `pnpm pipeline content status|push|pull|log|restore` drives it; `ready` pushes the post it marks ready.

**Tech Stack:** TypeScript (tsx, no build step), Zod 4 (`@reelkit/schema`), `@aws-sdk/client-s3` (the client Redo uses against the same B2 account), `node:test` through `tsx --test` for the engine only.

**Spec:** `docs/superpowers/specs/2026-12-14-private-content-design.md`

## Global Constraints

- Everything in the repository in English; never the em dash (U+2014), the pre-commit guard blocks it.
- Commits small and descriptive, on `feat/private-content`; no reference to Claude or Anthropic and no `Co-Authored-By` in any commit.
- `pnpm` only. New dependencies pinned to an exact version checked against the current docs.
- Keys only in Envergo (`CONTENT_S3_KEY_ID`, `CONTENT_S3_SECRET_KEY`, project `reelkit`, env `dev`), read through `secret()`; never a `.env`, never a key in a file or a log line. Claude never types or reads a credential: Edoardo runs `envergo set` himself.
- Minimal tests (CLAUDE.md): unit tests only for the config schema and the sync engine, with `node:test`; everything else verified by running it.
- Commands other than `content` and `ready` never touch the network or Envergo.
- The bucket key has `listFiles`, `readFiles`, `writeFiles`, never `deleteFiles`; the code never deletes, hides or overwrites an object, and never relies on conditional writes.
- Bytes are copied exactly: no text decoding, no line-ending change, on push or pull.
- Revision paths use forward slashes on every OS.
- The content folder of our config is `../reelkit-content` with `posts/` and `ads/` inside; until the migration task the config keeps `content` so the current workflow does not break.
- Every decision taken on Edoardo's behalf during execution goes in `docs/superpowers/plans/2026-12-14-private-content-log.md`.

## Review Focus

1. Windows paths: a file at `out/ig/01.jpg` scanned on Windows must be recorded as `out/ig/01.jpg`, never with a backslash (test in Task 2).
2. A post that was never pushed (no revision in the bucket): `push` creates revision `000001` with no parents and `status` calls it new (test in Task 3).
3. A push interrupted after some blobs: running it again uploads only the missing blobs and writes one revision (test in Task 3).
4. A whole post folder deleted locally, or a missing `.sync.json`: `push` must not record "every file removed" (the removal guard refuses), and a missing record is read as a first pull (tests in Task 3).
5. `pull` on a PC whose content folder does not exist yet creates it with every post and ad (test in Task 3).

---

### Task 1: The config file and the content folder from it

**Files:**

- Create: `packages/schema/src/config.ts`, `packages/schema/src/config.test.ts`, `reelkit.config.json`
- Modify: `packages/schema/src/index.ts` (export), `packages/pipeline/src/paths.ts:19`, `packages/video/src/lab/covers/collect.mjs:14`, `package.json` (script `test`)

**Interfaces:**

- Produces (from `@reelkit/schema`):
  - `ReelkitConfig` (Zod schema and type): `{ content: { dir: string; storage: StorageConfig } }`
  - `StorageConfig = { kind: 'none' } | { kind: 's3'; endpoint: string; region: string; bucket: string; prefix: string }` (`prefix` defaults to `''`)
  - `DEFAULT_CONFIG: ReelkitConfig` = `{ content: { dir: '../reelkit-content', storage: { kind: 'none' } } }`
  - `parseReelkitConfig(raw: unknown): ReelkitConfig` (throws a Zod error naming the field)
- Produces (from `packages/pipeline/src/paths.ts`): `config: ReelkitConfig` (read once from `<repoRoot>/reelkit.config.json`, `DEFAULT_CONFIG` when the file is missing) and `contentDir: string` (`path.resolve(repoRoot, config.content.dir)`).

- [ ] **Step 1: Write the failing tests** in `packages/schema/src/config.test.ts` (`node:test`, `node:assert/strict`):
  - `parseReelkitConfig({})` deep-equals `DEFAULT_CONFIG`;
  - `{ content: { dir: 'x', storage: { kind: 's3', endpoint: 'https://s3.eu-central-003.backblazeb2.com', region: 'eu-central-003', bucket: 'b' } } }` parses with `prefix === ''`;
  - `kind: 's3'` without `bucket` throws, and the message contains `bucket`;
  - an unknown `kind: 'ftp'` throws;
  - unknown keys at any level throw (strict objects, so a typo is never ignored).
- [ ] **Step 2: Add the root script** `"test": "tsx --test packages/schema/src/*.test.ts packages/pipeline/src/content/*.test.ts"` and run `pnpm test`. Expected: FAIL, `parseReelkitConfig` not exported.
- [ ] **Step 3: Implement `config.ts`** with strict Zod objects and the defaults above; export from `index.ts`.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Wire `paths.ts`**: read the file with `JSON.parse` and `parseReelkitConfig`; a parse error stops with `reelkit.config.json: <message>`. `paths.ts` must not import anything that imports `paths.ts`.
- [ ] **Step 6: `collect.mjs`** reads `../../reelkit.config.json` (plain `JSON.parse`, default `../reelkit-content`) and resolves `posts` from `content.dir` against the repo root.
- [ ] **Step 7: Create `reelkit.config.json`** with `{ "content": { "dir": "content", "storage": { "kind": "none" } } }` (the migration task switches it), Prettier-formatted.
- [ ] **Step 8: Verify**: `pnpm typecheck` passes; `pnpm pipeline check 2026-12-07-errori-iva-due-volte` gives the same findings as on `main`.
- [ ] **Step 9: Commit** `feat: reelkit.config.json names the content folder and its storage`.

### Task 2: Revisions, blobs, scanning and the sync record

**Files:**

- Create: `packages/pipeline/src/content/store.ts`, `packages/pipeline/src/content/fs-store.ts`, `packages/pipeline/src/content/revision.ts`, `packages/pipeline/src/content/scan.ts`, `packages/pipeline/src/content/record.ts`, `packages/pipeline/src/content/model.test.ts`

**Interfaces:**

- Produces (`store.ts`): `interface ContentStore { list(prefix: string): Promise<string[]>; has(key: string): Promise<boolean>; get(key: string): Promise<Buffer>; put(key: string, body: Buffer): Promise<void> }`. Keys are relative to the configured prefix; `list` returns full keys under `prefix`, every page.
- Produces (`fs-store.ts`): `createFsStore(root: string): ContentStore` (a folder as a bucket, for tests; `put` on an existing key throws, as a reminder that nothing is overwritten).
- Produces (`revision.ts`):
  - `type FileEntry = { sha256: string; size: number }`, `type FileMap = Record<string, FileEntry>` (keys are post-relative paths with `/`)
  - `type PostRef = \`posts/${string}\` | \`ads/${string}\``
  - `Revision` (Zod, strict): `{ post: PostRef; number: number; parents: string[]; createdAt: string; machine: string; author: string; message: string; files: FileMap }`
  - `blobKey(sha256: string): string` = `blobs/<first 2>/<sha256>`
  - `revisionName(number: number): string` = zero-padded 6 digits, `-`, 6 random base-36 chars (`crypto.randomBytes`)
  - `revisionKey(post: PostRef, name: string): string` = `revisions/<post>/<name>.json`
  - `listRevisions(store: ContentStore, post: PostRef): Promise<Map<string, Revision>>` (name to revision)
  - `listRemotePosts(store: ContentStore): Promise<PostRef[]>`
  - `headsOf(revisions: Map<string, Revision>): string[]` (names no revision lists as a parent, sorted)
- Produces (`scan.ts`): `scanPost(dir: string): Promise<FileMap>`: every file under `dir` except any `review/` folder and names matching `*.tmp.*`, hashed with SHA-256 from the bytes; `localPosts(contentDir: string): PostRef[]` (folders of `posts/` and `ads/` holding a `post.json`).
- Produces (`record.ts`): `type SyncRecord = { version: 1; posts: Record<string, { base: string; files: FileMap }> }`; `readRecord(contentDir: string): SyncRecord` (missing or unreadable file: `{ version: 1, posts: {} }`); `writeRecord(contentDir: string, record: SyncRecord): void` (to `.sync.json`, written to a temp file and renamed).

- [ ] **Step 1: Write the failing tests** in `model.test.ts`:
  - `headsOf` on `a <- b <- c` returns `['c']`; on `a <- b`, `a <- c` returns `['b', 'c']`; on `{}` returns `[]`;
  - `revisionName(7)` matches `/^000007-[0-9a-z]{6}$/`;
  - `scanPost` on a temp folder with `post.json`, `out/ig/01.jpg`, `review/f.png`, `out/x.tmp.mp4` returns exactly the keys `post.json` and `out/ig/01.jpg`, with the SHA-256 of their bytes;
  - `Revision.parse` refuses an unknown key and a `post` not starting with `posts/` or `ads/`;
  - `readRecord` on a folder without `.sync.json` returns `{ version: 1, posts: {} }`;
  - the fs store lists, gets and puts, and `put` on an existing key throws.
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, modules missing.
- [ ] **Step 3: Implement the five modules** to the interfaces above.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(pipeline): the content revision model, blobs and the sync record`.

### Task 3: Status, push, pull, log, restore

**Files:**

- Create: `packages/pipeline/src/content/sync.ts`, `packages/pipeline/src/content/sync.test.ts`

**Interfaces:**

- Consumes: everything Task 2 produces.
- Produces (`sync.ts`), all taking `ctx: SyncContext = { store: ContentStore; contentDir: string; machine: string; author: string; now: () => Date }`:
  - `INPUT_FILES = ['post.json', 'script.json', 'carousel.json', 'linkedin.json', 'voice.raw.wav', 'voice.wav']`
  - `postStatus(ctx, post: PostRef): Promise<PostStatus>`, `PostStatus = { post: PostRef; base: string | null; heads: string[]; added: string[]; changed: string[]; removed: string[]; behind: boolean; forked: boolean; isNew: boolean }`
  - `pushPost(ctx, post, opts: { message?: string; allowRemovals?: boolean; merge?: boolean }): Promise<{ revision: string | null; uploaded: number; forkedAfter: boolean }>` (`revision: null` when nothing changed)
  - `pullPost(ctx, post, opts: { theirs?: boolean; ours?: boolean; from?: number }): Promise<{ written: string[]; deleted: string[]; conflicts: string[]; base: string | null }>`
  - `logPost(ctx, post): Promise<Array<{ name: string; revision: Revision; changed: string[] }>>` (newest first, `changed` against the first parent)
  - `restorePost(ctx, post, number: number, files?: string[]): Promise<string[]>` (paths written)
  - `class ContentConflictError extends Error` with `post` and `files`, thrown by push and pull when they stop for a post.

Rules the tests pin (from the spec):

- push: refuse when the bucket has heads and the base is not the only head ("pull first"), or when forked unless `merge` (then `parents` = all heads); refuse without `allowRemovals` when the new file map drops any of `INPUT_FILES` present at the base or more than half of the base's files; upload missing blobs (`has` first), then write the revision, numbered `max(parent numbers) + 1`, then list again and report `forkedAfter` if another head with the same parent appeared; update the record. Default message: `changed: <first 5 paths>` plus `and N more`.
- pull: with no record entry and files on disk (first pull): equal files adopted, different files are conflicts, local-only files kept, head-only files written; with a record: files changed only remotely written, files removed remotely deleted if unchanged here, files changed on both sides are conflicts. Any conflict stops that post with nothing written unless `theirs` (head wins) or `ours` (local kept, base moves to head so the next push records them). `from` pulls a named head of a fork. Every downloaded blob is hashed and must equal its key, else throw.
- restore: writes the named revision's files (or the listed ones) into the folder; the record is unchanged, so they show as local changes.

- [ ] **Step 1: Write the failing tests** in `sync.test.ts`, each with two temp content folders (`A`, `B`) on one fs store, fixed `machine`, `author`, `now`:
  - first push of a new post writes `000001-*` with `parents: []`, and `postStatus` before it says `isNew: true` (Review Focus 2);
  - a second push with nothing changed returns `revision: null` and uploads 0;
  - an interrupted push (blobs put by hand, no revision) then `pushPost` uploads 0 blobs and writes one revision (Review Focus 3);
  - `A` and `B` both based on revision 1 and both edit `script.json`: `A` pushes; `B`'s push throws `ContentConflictError` ("pull first"); `B`'s pull reports `script.json` as a conflict and leaves `B`'s bytes; `pull --theirs` takes `A`'s bytes;
  - a fork made by writing a second revision with the same parent by hand: `postStatus` says `forked: true`; push without `merge` throws; push with `merge` writes a revision with two parents and `heads` becomes one;
  - `restorePost` of revision 1 brings back the old `script.json` bytes exactly;
  - a file deleted in `A` and pushed disappears from `B` after pull;
  - push from a folder that lost `post.json`, and from a folder emptied entirely, throws without `allowRemovals` (Review Focus 4);
  - first pull into `B` holding copies of the files with one text edited and one `out/reel.mp4` different: the rest adopted, those two listed as conflicts, nothing overwritten;
  - pull into a content folder that does not exist creates it with the post (Review Focus 5);
  - a corrupted blob (bytes changed in the fs store) makes pull throw and write nothing.
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, `sync.ts` missing.
- [ ] **Step 3: Implement `sync.ts`** to the interfaces and rules above.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Commit** `feat(pipeline): content status, push, pull, log and restore`.

### Task 4: The S3 store, the keys and the commands

**Files:**

- Create: `packages/pipeline/src/content/s3-store.ts`, `packages/pipeline/src/content/command.ts`, `scripts/content-format.ts`
- Modify: `packages/pipeline/package.json` (`@aws-sdk/client-s3`), `packages/pipeline/src/secrets.ts:13-18`, `packages/pipeline/src/cli.ts` (options, `content` case, `ready`, usage text, the unknown-command list), `packages/pipeline/src/bootstrap.ts:156-180` (one row), `package.json` (`content:format`)

**Interfaces:**

- Consumes: `config`, `contentDir` (Task 1); `ContentStore` (Task 2); `postStatus`, `pushPost`, `pullPost`, `logPost`, `restorePost`, `ContentConflictError` (Task 3).
- Produces:
  - `createS3Store(storage: Extract<StorageConfig, { kind: 's3' }>, keys: { keyId: string; secretKey: string }): ContentStore` (path-style requests, `region` from the config, keys joined to `prefix` without double slashes, `ListObjectsV2` paginated)
  - `openContentStore(): ContentStore` (throws "content storage is `none` in reelkit.config.json" for `none`; reads both keys with `secret()`)
  - `runContent(sub: string, id: string | undefined, opts: { message?: string; allowRemovals: boolean; merge: boolean; theirs: boolean; ours: boolean; from?: string }): Promise<number>` (exit code)
  - `SecretName` gains `CONTENT_S3_KEY_ID` and `CONTENT_S3_SECRET_KEY`, with `ABOUT` lines naming the restricted B2 application key.

- [ ] **Step 1: Add `@aws-sdk/client-s3`** at the exact current version (check its changelog and B2's S3-compatible docs for any checksum setting B2 needs; Redo uses `^3.1149.0` against the same account with defaults). Record the version and anything found in the log.
- [ ] **Step 2: Implement `s3-store.ts`, the secrets and `command.ts`.** `runContent` maps `status|push|pull|log|restore` to the engine, over one id (`postDir` resolves posts or ads) or every local and remote post; `machine` from `os.hostname()`, `author` from `git config user.name` (fallback `unknown`). Output per post, one line each: `status` as `<id>: new | up to date | 2 changed, 1 added | behind | forked`, `push` as `<id>: revision 000004 (3 files uploaded)`, conflicts as the file list with what to run. `status` returns 1 when anything is unpushed, behind or forked.
- [ ] **Step 3: Wire `cli.ts`**: options `message` (short `m`, string), `allow-removals`, `merge`, `theirs`, `ours` (booleans; `from` already exists); `case 'content'` calls `runContent(positionals[1], positionals[2], ...)`; usage lines for the five subcommands. `ready`: after `setStatus`, when `config.content.storage.kind === 's3'`, `pushPost` with message `ready-for-review`; on any error print `not pushed: <message>, run \`pipeline content push <id>\`` and set exit code 1 (the status stays changed).
- [ ] **Step 4: `scripts/content-format.ts`** runs Prettier with `--config .prettierrc.json --ignore-path .prettierignore --write` on `<contentDir>/**/*.json` except `words.json` and `mouth.json`; root script `"content:format": "tsx scripts/content-format.ts"`.
- [ ] **Step 5: `tools:check`** prints a row `content  <contentDir> (storage <kind>[, bucket <bucket>])`, OK when the folder exists, without any network call.
- [ ] **Step 6: Verify offline**: `pnpm typecheck`, `pnpm test`; `pnpm pipeline content status` with storage `none` prints the `none` message and exits 1; `pnpm pipeline ready <a ready post>` with storage `none` behaves as on `main`; `pnpm content:format` leaves every hand-written JSON unchanged (no fingerprint goes stale: `pipeline check` on one reel shows no `*-stale`).
- [ ] **Step 7: Commit** `feat(pipeline): pipeline content commands on an S3 bucket, ready pushes the post`.

### Task 5: The bucket and revision 1 (with Edoardo)

**Files:**

- Modify: `reelkit.config.json`; `.claude/settings.json` (create)
- Outside the repository: `../reelkit-content/`

**Interfaces:**

- Consumes: Task 4's commands, the real bucket.

- [ ] **Step 1: Edoardo**, on Redergo's B2 account: creates an `allPrivate` bucket in an EU region and an application key restricted to it with `listFiles`, `readFiles`, `writeFiles` only; runs `envergo set --project reelkit --env dev CONTENT_S3_KEY_ID=<id>` and `... CONTENT_S3_SECRET_KEY=<key>` in his own terminal; tells Claude the bucket name and region. Claude gives these steps, never sees the key.
- [ ] **Step 2: Make the two missing outputs**: `pnpm pipeline carousel 2026-12-03-presentazione-refattura --only linkedin`, `pnpm pipeline render 2026-12-03-meta-autofatture-in-azienda --only feed`; then `pnpm pipeline check <id>` on every post and the ad. Expected: no error with a `-missing` or `-stale` code.
- [ ] **Step 3: Copy** `content/` to `../reelkit-content/` (a copy, `content/` untouched), set `reelkit.config.json` to `dir: "../reelkit-content"` and the `s3` block (endpoint `https://s3.<region>.backblazeb2.com`), and create `.claude/settings.json` with `permissions.additionalDirectories: ["../reelkit-content"]` (checked against the current Claude Code settings docs).
- [ ] **Step 4: Test the key**: a throwaway script lists, writes and reads `probe/<random>`, then tries `DeleteObject` on it and expects a refusal (AccessDenied). If the delete succeeds, stop and tell Edoardo the key has `deleteFiles`.
- [ ] **Step 5: Push** `pnpm pipeline content push -m "import from git <short sha of HEAD>"`. Expected: every post and the ad at `000001`.
- [ ] **Step 6: Check**: with a temporary config `dir` pointing to an empty scratch folder, `pnpm pipeline content pull`; every file's SHA-256 equals the one in `../reelkit-content`; `pnpm pipeline check` on `2026-12-07-errori-iva-due-volte`, `2026-12-09-autofattura-si-o-no`, `2026-12-01-linkedin-tre-controlli-lotto` and `2026-12-03-meta-autofatture-in-azienda` from that folder shows no `*-stale` or `*-missing`. Put the config back to `../reelkit-content`; a second `content push` writes nothing; `content status` exits 0.
- [ ] **Step 7: Commit** `chore: the content lives in ../reelkit-content and the private bucket`.

### Task 6: Content out of git, the guard, the docs

**Files:**

- Modify: `.gitignore`, `.gitattributes`, `.prettierignore`, `scripts/guard.ts`, `CLAUDE.md`, `README.md`, `docs/decisions.md` (D-060, notes on D-005 and D-055), `guidelines/generation.md`, `docs/superpowers/specs/2026-11-30-publishing-redo-prompt.md`, `packages/pipeline/src/cli.ts`, `packages/pipeline/src/post/post.ts`, `packages/pipeline/src/grid.ts`, `packages/pipeline/src/check/duplicate.ts`, `packages/pipeline/src/check/linkedin.ts`, `packages/schema/src/post.ts` (messages and comments naming `content/posts` or `content/ads`)
- Delete from the index: `content/`

- [ ] **Step 1: Guard**: refuse any staged path (added, copied, modified, renamed) starting with `content/`, or inside `config.content.dir` when that resolves inside the repo, with `<file>: content never goes to git (it lives in the private bucket, D-060)`. Verify: `git add -f content/posts/2026-12-07-errori-iva-due-volte/post.json && pnpm guard` fails with that line; unstage it.
- [ ] **Step 2: Untrack**: `git rm -r --cached content`; `.gitignore` gets `/content/` and loses the content-specific lines (`content/posts/*/review/`, `content/ads/*/review/`, `/content/posts/*/out/...`, `/content/ads/*/out/...`); `.gitattributes` loses `content/**/*.wav|png|jpg`; `.prettierignore` loses the two `content/**` lines. Verify: `git status` lists only deletions under `content/` and the edited files.
- [ ] **Step 3: Paths in messages and docs**: every `content/posts/<id>` and `content/ads/<id>` in the files listed above becomes `<content>/posts/<id>` and `<content>/ads/<id>`; written decisions and older specs keep their wording.
- [ ] **Step 4: `CLAUDE.md`**: the always-valid rule on files as the source of truth (files on disk in `<content>`, kept as revisions in the private bucket, D-060); the commands table (`content status|push|pull|log|restore`, `content:format`, `pnpm test`); structure (`<content>` outside the repo, not in git); conventions (LFS only for history; Prettier on content JSON through `content:format`); setting up another PC (`envergo login`, `envergo unlock`, `pnpm pipeline content pull`, and drop the "run `pipeline cover` and `carousel --only linkedin` on a new PC" line); the rule "no public file quotes a post's text, name posts by id"; the rule "push with a commit-like message where you would have committed content, `content status` before ending a session". `README.md`: the config file, `storage: none`, the two keys.
- [ ] **Step 5: `docs/decisions.md`**: D-060 (why, the approaches with the database weighed, the revision store, the sibling folder, the migration as run, what stays public); one line on D-005 and on D-055's "Kept in git" pointing to D-060.
- [ ] **Step 6: Verify**: `pnpm typecheck`, `pnpm test`, `pnpm format:check`, `pnpm guard` on the staged change pass; `git ls-files content | wc -l` prints 0 after the commit.
- [ ] **Step 7: Commit** `chore: content leaves git, the guard refuses it (D-060)`.

### Task 7: The other folder test and the final review

- [ ] **Step 1: Two-folder check on the real bucket**: a scratch content folder pulled from the bucket and `../reelkit-content`, both at `000001` for one post; edit `post.json` caption in the scratch one and push (revision `000002`); push an edit of the same field from `../reelkit-content`: refused with "pull first"; `pull` lists the conflict; `pull --theirs` takes `000002`. Then `content log <id>` shows both revisions with machine and message. Restore the post's bytes to the original with `restore <id> 1` and push. Delete the scratch folder.
- [ ] **Step 2: Merge into `main` here**: after the merge, git deletes the old `content/` files on this PC; `../reelkit-content` is untouched; `content status` exits 0; `pipeline check` on one post of each format passes.
- [ ] **Step 3: Fresh review** of the branch by a new reviewer against the spec; fixes in their own commits; the log updated.
- [ ] **Step 4: Push** the branch and `main` to origin only with Edoardo's yes.
