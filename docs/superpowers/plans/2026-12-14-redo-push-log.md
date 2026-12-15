# redo-push execution log

Plan: `docs/superpowers/plans/2026-12-14-redo-push.md`. Executed inline by Claude on 2026-12-15 on `feat/redo-push`, from `main` at 9d7e51f; one fresh review of the branch at the end. Decision: D-061.

## Tasks

- Task 1, field mapping and Redo's hash (4568e82): `redo/hash.ts` (Redo's canonical JSON, checked against the three vectors of the plan and Redo's own code), `redo/fields.ts`, `Post.redo` with `{ hash, sent }` per field.
- Task 2, the client (cb018e7): `redo/client.ts`, `REDO_INGEST_KEY` and `REDO_API_URL` in `SecretName`. A read-only probe listed the three types and their 5, 5 and 4 documents.
- Task 3, the engine (41936cc): `redo/push.ts` with 15 tests on an in-memory Redo; a mutation (the conflict stop removed) fails two of them.
- Task 4, the command (2fe15b3): `post/ready.ts` (the gate of `ready`, unchanged), `redo/command.ts`, `pushToBucket` shared with `ready`. Dry run on the 14 posts, then the real run and a second run (details in D-061).
- Task 5: the live write test with Edoardo's yes (D-061, "First run"), the docs, the final review.

## Decisions taken on Edoardo's behalf

- Task 1: Ruling: the plan's Files list leaves out package.json, whose test script lists the test folders - added packages/pipeline/src/redo/*.test.ts to it - cost if wrong: none, pnpm test would just miss the new tests
- Task 3: Ruling: the plan's locked rule for rich texts reads "Redo's value is not empty while reelkit has one, or the reverse" - read as: a rich text differs when its emptiness differs, or when the record shows Redo's value is not reelkit's; two non-empty rich texts with no record are not listed (Portable Text cannot be compared with markdown) - cost if wrong: a locked post may hide a difference in sources or reviewNotes, both internal fields
- Task 3: Ruling: a media field reelkit never wrote and not empty in Redo (the 14 loaded by the connector) is 'unknown': its files are uploaded (Redo answers the asset it already has for the same bytes), then adopted when the ids match, else a conflict with nothing written - an upload is not a document write and overwrites nobody - cost if wrong: bytes uploaded for a push that ends in a conflict
- Task 3: Ruling: a media slot with no files is an error before any write (a required gallery would otherwise go empty) - cost if wrong: none
- Task 3: Ruling: a rich-text write whose answer is lost after Redo saved it gives a conflict on the next push (its hash cannot be computed from markdown); the safe direction, --force after a look - cost if wrong: one false conflict in a rare case
- Task 3: Ruling: a recorded document that answers 404, or whose reelkitId is another post's, stops the push with what to do; channels (createOnly) are never recorded - cost if wrong: none
- Task 4: Ruling: the plan's gate step runs `pipeline ready` on 2026-12-09-autofattura-si-o-no, which (as ready always did) set the sent post back to ready-for-review and pushed revision 3 - left for the live redo-push of step 4, which sets sent again - cost if wrong: that post shows ready-for-review until then
- Task 4: Ruling: status sent on created, updated, unchanged and locked (not only created or updated): the post is in Redo whenever its document exists and holds no conflict; a re-rendered post with identical outputs would otherwise stay ready-for-review - cost if wrong: none, sent is what the plan sets after a push
- Task 4: Ruling: exit 1 on a scheduled document only when a published field differs (caption, hashtags, sourceLine); every difference is still listed - the 14 documents never got sources, reviewNotes or suggestedDate from the connector, so the plan's rule would exit 1 on all six scheduled posts - cost if wrong: a scheduled post with different internal fields exits 0
- Task 4: Ruling: the dry run showed two captions edited by Edoardo in Redo's editor on 2026-12-02 (2026-12-02-linkedin-chi-ti-fattura-con-iva, published; 2026-12-09-autofattura-si-o-no, scheduled): carried into their post.json, as the spec says Claude does with a person's edits - cost if wrong: post.json holds Redo's caption instead of the earlier one (both in the bucket's revisions)
- Task 4: Ruling: the bucket push of ready moved to pushToBucket in content/command.ts, shared by ready and redo-push - cost if wrong: none
