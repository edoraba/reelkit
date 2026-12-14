# Private content storage: design

Date: 2026-12-14. Status: approved by Edoardo on 2026-12-14 ("Approvo"). Decisions behind it: D-005 (Git LFS as the provisional storage, an object storage later), D-046 (keys in Envergo, never a `.env`), D-055 (reelkit only generates, the published media live in Redo).

## Intent

The repository is public (`edoraba/reelkit`, MIT for the code) and everything a post is made of lives in it: the hand-written texts (`post.json`, `script.json` with the voice text word for word, `carousel.json` with every slide's text, `linkedin.json`), the voices and every render, cover, slide and PDF in Git LFS. Anyone with the link can read and watch a post before it is published, the ads included.

Edoardo (2026-12-14): the code stays public, but from now on the content we create is no longer public: "Il repo e quindi il codice pubblico, i contenuti vanno su un db o uno storage privato", texts included ("Sì, anche i testi"). What is already in the public history may stay there ("anche repo pubblico va bene, basta che da ora in avanti i contenuti creati non siano più pubblici"). He asked for a config file that says how the repository works, with the storage keys in Envergo, on Redergo's Backblaze B2 account ("usa l'account B2 di Redergo"), and for the best option rather than the fastest ("scegli l'opzione migliore, non la più veloce").

## Goals

1. The whole content folder (`content/posts/`, `content/ads/`: texts, voices, renders, covers, slides, PDFs, records) leaves git and lives in a private bucket on Redergo's B2 account.
2. A committed config file, `reelkit.config.json`, says where the content lives on disk and in which storage; it holds no secret. The storage keys live in Envergo.
3. The pipeline keeps working on local files as today (D-005: files are the source of truth for generation); a few commands move a post between the disk and the bucket as whole revisions.
4. Every saved state of a post is kept: its history can be read and any earlier file restored.
5. Two PCs never silently overwrite each other's work, and nothing in the bucket is ever overwritten or deleted by reelkit.
6. A new PC gets every post back, renders included, with one command, without rendering again.
7. The public repository can still be cloned and run by someone without our bucket (`storage: none`).

## Non-goals

- Removing what is already public: the git and Git LFS history keeps the posts up to today (accepted by Edoardo). No history rewrite, no new repository.
- Making the repository private.
- A database or a server of our own; real-time or background sync.
- Client-side encryption: a private bucket with a key restricted to it is enough.
- Changing Redo or the hand-off to it (`redo-push` reads the local files as before).
- Moving the guidelines, the brand, the labs or the docs: they are the rules and the tools, not the content.
- Cleaning old outputs out of the bucket (a later `content gc`, if the space ever matters).

## Anti-goals (failure even if it works)

- A content file staged in the public repository again, by mistake or with `git add -f`.
- A post that exists only on one PC after the work on it is done: a `ready-for-review` post is always in the bucket.
- Work lost or silently overwritten because two PCs pushed the same post.
- A post in the bucket in a half-written state (some files of the new state, some of the old).
- A file whose bytes change on the way (line endings, re-encoding): fingerprints (`render.json`, `cover.json`) hash the bytes, so a pulled post must be as fresh as the pushed one.
- A secret on disk or in the repository, or a bucket readable without a key.
- reelkit able to delete content in the bucket: its key has no delete capability.
- A command that needs the network or Envergo when it did not before (render, check, align and the others stay offline).

## Constraints

- Sizes today: texts about 0.5 MB, voices 16 MB (about 1.5 MB per voice, two per reel), `out/` 142 MB (a reel about 12 MB, its `publish.mp4` as much again). Fifteen posts and one ad.
- Backblaze B2, read 2026-12-14: buckets are `allPrivate` or `allPublic`; application keys can be restricted to one bucket and a name prefix, with `listFiles`, `readFiles`, `writeFiles` and without `deleteFiles` (with `writeFiles` a key can still hide a file by name on the S3 API: the design never does, and the migration tests what the key can do); the S3-compatible API takes the key id and key as access key and secret; list, read and write calls (Class A, B, C) are free, storage costs $6.95 per TB a month beyond the account's free 10 GB. B2's S3 API did not accept `If-None-Match` on PutObject in 2025 (a Proxmox Backup Server patch skips it for B2), and B2's docs say nothing about `If-Match`: the design must not rely on conditional writes.
- Redergo's B2 account already holds Redo's private storage (`STORAGE_S3_*` in Redo's Envergo, with `prod` and `dev` prefixes in one bucket). reelkit gets a bucket of its own in that account, so its key can never reach Redo's files.
- Envergo, project `reelkit`, env `dev` (D-046): `secret()` in `packages/pipeline/src/secrets.ts` pulls keys only when a command needs one.
- Every path to a post goes through `contentDir` (`packages/pipeline/src/paths.ts`) and `postDir`/`postPaths` (`packages/pipeline/src/post/post.ts`); one lab script reads the posts by a relative path (`packages/video/src/lab/covers/collect.mjs`).
- Prettier 3 skips files matched by `.gitignore`: once `content/` is ignored, `pnpm format` no longer reaches the hand-written JSON, and the rule "run Prettier on `script.json` and `carousel.json` before `tts`/`align` or `carousel`" still has to work.

## Approaches

- **0. Make the whole repository private.** No code, and the history disappears from view too. Refused: Edoardo wants the code public.
- **A. A private git repository for `content/`**, cloned inside the public one and ignored by it. Refused by Edoardo: the content goes to a database or a private storage, not to a repository.
- **B. A database for the texts, the bucket for the media.** Asked by Edoardo as possibly cleaner; weighed and dropped (Claude's call, on his "scegli l'opzione migliore"). What a database does better is real: a check and a write in one transaction, so two PCs can never race, and an ordered history with author and message. What it does not remove: the media still need the bucket, so there are two stores to keep consistent; the tools (Remotion, ffmpeg, whisper, Rhubarb) and Claude still work on files, and fingerprints hash file bytes, so the texts would be exported to files to be worked on and imported back, the same sync plus a translation; and it needs a server: Redo's Postgres must not be exposed to the internet and is not reelkit's, a hosted one is another account for fifteen rows. A database becomes the right choice if several people write content at once or a screen edits it; the editorial database already exists, and it is Redo.
- **C1. The bucket as a mirror of the folder**, file by file, with B2's file versions as history (the first draft of this spec). Dropped: no atomic state of a post (a failed push leaves it half old, half new), conflicts detected per file by a read before each write, which B2 cannot make atomic, history as loose file versions without a message or a post-wide state.
- **C2. The bucket as a revision store** (chosen): every file stored once under its own hash and never overwritten; every push of a post writes one small revision record, append-only, listing the post's files, its parent revision, who, where, when and why. This gives what B gives here (a post saved whole, history with messages, no silent overwrite, conflicts detected) with one store, no server, bytes unchanged, and a key that cannot delete.

## Design

### The config file

`reelkit.config.json` at the repository root, committed, read and validated (Zod) by the pipeline when it starts, no secrets:

```json
{
  "content": {
    "dir": "content",
    "storage": {
      "kind": "s3",
      "endpoint": "https://s3.<region>.backblazeb2.com",
      "region": "<region>",
      "bucket": "<bucket>",
      "prefix": ""
    }
  }
}
```

- `content.dir`: the content folder, relative to the repository root or absolute; default and our value `../reelkit-content`, a sibling of the repository (see "Where the content folder lives"). `contentDir` in `paths.ts` comes from here, and `collect.mjs` reads the same value.
- `content.storage.kind`: `s3` (any S3-compatible service: B2 today, another later by changing this block) or `none` (the content stays on disk only; the `content` commands say so and stop). A missing file means `{ "content": { "dir": "../reelkit-content", "storage": { "kind": "none" } } }`, so a fresh clone of the public repository runs without our bucket.
- The keys: `CONTENT_S3_KEY_ID` and `CONTENT_S3_SECRET_KEY` in Envergo, project `reelkit`, env `dev`, added to `SecretName`; read only by the `content` commands and by `ready` (below).
- The README says how to run the repository with your own bucket or with `none`.

### Where the content folder lives

Outside the repository, in a folder git has never tracked: `../reelkit-content/` with `posts/` and `ads/` inside, as `content/` has today (Claude's call, from the builder check). Keeping `content/` would leave three traps, all from the public history tracking that path for ever: the commit that untracks it deletes every content file from disk on each PC it lands on (merge here, `git pull` there); checking out any older commit or branch silently overwrites the ignored local files with old versions, and switching back deletes them, losing unpushed work; `git clean -fdx` wipes the folder. Outside the work tree none of this can happen, and git cannot stage a file there even by mistake, which is the main goal made structural. Costs: the docs, guidelines, error messages and the Redo prompt spell paths as `<content>/posts/<id>/...` instead of `content/posts/<id>/...` (`CLAUDE.md` says what `<content>` is); Claude Code needs the folder as an additional working directory, set in a committed `.claude/settings.json` (`permissions.additionalDirectories`, checked against the current Claude Code docs).

### What leaves git

- `/content/` in `.gitignore`, anchored to the root, so an old checkout that brings back the tracked folder never gets it staged again. The Git LFS rules for `content/**` leave `.gitattributes` (the history keeps its LFS objects).
- `scripts/guard.ts` refuses any staged path under `content/`, and under `content.dir` if a config ever points inside the repository, so `git add -f` cannot bring content back.
- The migration (below) removes the current content from the index with `git rm -r --cached content`, after the bucket holds it and the sibling folder has it.
- What a revision holds: every file of the post folder except `review/` folders (auto-review frames) and temporary files (`*.tmp.*`).

### The bucket

One `allPrivate` bucket of reelkit's own on Redergo's B2 account, its name and region in the config. Two kinds of objects, under the config's `prefix`:

- **Blobs**: `blobs/<sha256 first 2 chars>/<sha256>`, the bytes of one file, named by their SHA-256. Written once if missing, never changed: the same text or render pushed twice is stored once, and a blob's name proves its bytes (checked on every download).
- **Revisions**: `revisions/<posts|ads>/<id>/<number>-<random>.json`, `number` zero-padded (`000001`), `random` a short random suffix so two PCs never write the same name. A revision is a small JSON:

```json
{
  "post": "posts/2026-12-07-errori-iva-due-volte",
  "number": 7,
  "parents": ["000006-k3f9q2"],
  "createdAt": "2026-12-14T16:02:11Z",
  "machine": "<hostname>",
  "author": "<git user.name>",
  "message": "align after the hook change",
  "files": {
    "post.json": { "sha256": "...", "size": 2140 },
    "out/reel.mp4": { "sha256": "...", "size": 12582912 }
  }
}
```

Revisions are append-only: none is ever rewritten. A post's **head** is its revision that no other revision names as a parent. Normally there is one; two heads mean two PCs pushed from the same parent (a fork, below). Listing (`listFiles`, free) is how the commands find a post's revisions.

The key in Envergo is restricted to this bucket with `listFiles`, `readFiles`, `writeFiles`, never `deleteFiles`.

### The sync record

`<content.dir>/.sync.json`, local only (ignored by git, never pushed): for every post, the revision the folder is based on and the SHA-256 and size of every file at that revision. From it and the disk the commands tell "changed here" apart; from it and the bucket's revisions, "changed there".

### The commands

`pnpm pipeline content <command> [id] [options]`. Without an id, every post and ad; with an id, that one.

- **status**: per post, the files added, changed or deleted here since the base revision; whether the bucket has newer revisions; forks. Exit code 1 when anything is unpushed, behind or forked, so it can be used as a check.
- **push** `[-m "message"]`: for each post with local changes, uploads the missing blobs, then writes a new revision whose parent is the base, numbered base + 1. Refused, with nothing written, when the bucket's head is not the base (another PC pushed since): the command says to pull first. Also refused, unless `--allow-removals`, when the new revision would drop more than half of the post's files or any of its inputs (`post.json`, `script.json`, `carousel.json`, `linkedin.json`, the voices): a folder emptied by accident never becomes the head (Claude's call). Right after writing, it lists the post's revisions again; if a revision from another PC appeared with the same parent in the meantime, it reports the fork at once. Without `-m`, the message lists the changed files. The revision is written only after all its blobs are in the bucket, so a revision never names a missing blob, and a push stopped halfway leaves at most unused blobs.
- **pull**: for each post whose head is newer than the base, brings the folder to the head: writes the files that changed, deletes the files the head no longer has, and moves the base. A file changed both here and in the head is a conflict: that post is left as it is, and the command lists the files with both versions' dates and machines; `--theirs` takes the head's files, `--ours` keeps the local ones (to be pushed after). Files never pushed and not in the head are never touched.
- **The first pull into a folder that has no sync record** (a PC that copied its content from the old `content/`): a file equal to the head's is adopted as synced; a file that differs is a conflict, left alone and listed (`--theirs` takes the head's, `--ours` keeps it to be pushed); a file the head lacks is kept as a local addition; a file of the head missing here is written. Then the record is created with the head as base (Claude's call, from the builder check). Renders differ in bytes between two PCs, so expect conflicts on `out/` files there: `--theirs` is the usual answer.
- **log** `<id>`: the post's revisions, newest first: number, date, machine, author, message, changed files.
- **restore** `<id> <number> [file...]`: writes the files of an earlier revision into the folder as local changes (all of them, or the named ones); the next push records them as a new revision. History is never rewritten.
- A **fork** (two heads): `status`, `push` and `pull` report it and stop for that post. It is resolved by pulling one head (`pull <id> --from <number>`), bringing in what is needed from the other (`restore`), and `push --merge`, which writes a revision naming both heads as parents.
- Bytes are copied exactly, and every downloaded blob's SHA-256 is checked against its name.
- Errors say what to do: Envergo not ready (as `secret()` does today), the bucket unreachable, the key missing a capability.

### When content is pushed

- `pipeline ready <id>` ends by pushing the post (message `ready-for-review`) when `storage.kind` is `s3`: a post `ready-for-review` is always in the bucket (Claude's call, for the anti-goal "only on one PC"). If the push fails, the status still changes, and `ready` exits with an error that says to run `content push <id>`.
- Every other command stays offline. Claude pushes at the moments it used to commit content, with a message like a commit's, and runs `content status` before ending a session; `CLAUDE.md` says so.
- A new PC: `envergo login`, `envergo unlock`, then `pnpm pipeline content pull`. The steps "run `pipeline cover` on each reel and `pipeline carousel --only linkedin` on each carousel" of `CLAUDE.md` go away: `publish.mp4` and `linkedin.pdf` come from the bucket.

### Prettier on the content

A `pnpm content:format` script (or an equivalent the builder picks) runs Prettier on the content folder's JSON despite `.gitignore`, and `CLAUDE.md` points the rule "run Prettier on a hand-written `script.json` or `carousel.json`" at it. `writeJson` keeps writing in Prettier's format, so pipeline-written JSON is unchanged.

### Public files and the content

From now on no public file quotes the text of a post: not docs, decisions, plan logs, guidelines, `CLAUDE.md`, commit messages or branch names. They name a post by its id. Rules stay public with the examples they already have; a new rule's examples are written for the rule, not copied from a post that is not out yet. The labs (`packages/video/src/lab/`) keep their sample texts; a lab text that becomes a post is written in the content folder, not copied back into the lab.

### The migration (once)

1. Edoardo, on Redergo's B2 account, creates the bucket (`allPrivate`, EU region like Redo's storage) and an application key restricted to it with `listFiles`, `readFiles`, `writeFiles`, and stores the key id and key with `envergo set` in his own terminal; Claude guides and writes the bucket name, region and endpoint in the config, never touching a credential. The key's capabilities are tested: it lists, reads and writes, and a delete is refused.
2. On this PC, the outputs that `ready` needs and git never had are made fresh first, so revision 1 is complete: today `out/linkedin.pdf` of `2026-12-03-presentazione-refattura` (`pipeline carousel --only linkedin`) and `out/feed-4x5.mp4` of `2026-12-03-meta-autofatture-in-azienda` (`pipeline render --only feed`); `pipeline check` on every post and the ad shows no `*-missing` or `*-stale` error.
3. `content/` is copied (not moved) to `../reelkit-content/`, then `pnpm pipeline content push -m "import from git <commit>"` from there: revision 1 of every post and ad, voices and renders included.
4. Check: `content pull` into an empty folder (a temporary `content.dir`), every file's SHA-256 equal to the original; `pipeline check` on one reel, one carousel, one LinkedIn post and the ad from the pulled folder, with no `*-stale` error.
5. `git rm -r --cached content`, `.gitignore`, `.gitattributes`, guard, config, `.claude/settings.json`, docs in one branch; `git status` shows no content file. When it lands on this PC, git deletes the tracked files of the old `content/`; the sibling folder is untouched.
6. No other PC holds content work outside git (Edoardo, 2026-12-14: "è tutto qui"), so revision 1 from this PC is the whole content. Any other PC that still has an old clone: copy its `content/` to `../reelkit-content/` first, then `git checkout -- content`, `git pull`, and `content pull` (the first-pull rule above adopts what matches and lists the rest). Its own edits are never committed to git, which would make them public.

### Docs

- `docs/decisions.md`: D-060, this change; D-005 and the "Kept in git" part of D-055 point to it.
- `CLAUDE.md`: the always-valid rule on files as the source of truth (files on disk, kept as revisions in the private bucket), the commands table (`content status|push|pull|log|restore`, `content:format`), the structure (`content/` not in git), conventions (`.gitattributes`, LFS only for history), setting up another PC, the rule on public files and post texts, and the rule to push and check `content status` before ending a session.
- `README.md`: the config file, `storage: none`, the keys.
- `pnpm lfs:usage` and `pnpm tools:check`: LFS no longer grows; `tools:check` shows the content folder and storage from the config (dir, kind, bucket) without calling the bucket.
- Every `content/posts/<id>` and `content/ads/<id>` in `CLAUDE.md`, `guidelines/`, the Redo prompt and the pipeline's messages becomes `<content>/posts/<id>` and `<content>/ads/<id>`; decisions and specs already written keep their wording (they describe their day).

## Verification

Checked by running it, no unit tests beyond the config schema and the revision record: the migration check above; a second `push` with nothing changed writes nothing; a `push` from a folder with a post's inputs deleted is refused without `--allow-removals`; a first pull into a copied folder with one edited text and one re-rendered file adopts the rest and lists those two; two content folders on one PC (two `content.dir` values) based on the same revision, both edited: the first push succeeds, the second is refused until it pulls, and the pull reports the conflicting file and leaves it alone; a forced fork (two pushes from the same base, the second skipping the head check in a test) is reported by `status` and resolved with `push --merge`; `restore` of an older `script.json` brings back its bytes; a file deleted in one folder disappears from the other after push and pull; `ready` pushes the post; `git add -f content/...` is refused by the guard; a clone with `storage: none` runs `pipeline check` on a hand-made post without asking for keys.

## Open for Edoardo

- The bucket name and region, when he creates it on Redergo's B2 account (EU, like Redo's storage; B2 bucket names are global).

## Left to the builder

- The S3 client (a maintained library such as the one Redo uses, or a small signed `fetch`), checked against the current B2 S3-compatible docs; the endpoint of the chosen region.
- Upload and download concurrency, retries, timeouts, multipart above some size, the printed output.
- The exact random suffix, how `author` is read, the default message's wording.
- Names of the TypeScript modules and of `content:format`.
- Whether `tools:check` also checks that the content folder is ignored by git.

## After this

Edoardo asked to align the docs with Redo's real state first seen on 2026-12-14 (the fourteen posts already in Redo, eight published through Buffer, six scheduled, loaded by hand on 2026-12-02 and 03, no `redo-push` yet): a separate step after this change, then `redo-push`.
