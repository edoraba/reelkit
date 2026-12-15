# redo-push execution log

Plan: `docs/superpowers/plans/2026-12-14-redo-push.md`. Executed inline by Claude on 2026-12-15 on `feat/redo-push`, from `main` at 9d7e51f; one fresh review of the branch at the end. Decision: D-061.

## Tasks

- Task 1, field mapping and Redo's hash (4568e82): `redo/hash.ts` (Redo's canonical JSON, checked against the three vectors of the plan and Redo's own code), `redo/fields.ts`, `Post.redo` with `{ hash, sent }` per field.
- Task 2, the client (cb018e7): `redo/client.ts`, `REDO_INGEST_KEY` and `REDO_API_URL` in `SecretName`. A read-only probe listed the three types and their 5, 5 and 4 documents.
- Task 3, the engine (41936cc): `redo/push.ts` with 15 tests on an in-memory Redo; a mutation (the conflict stop removed) fails two of them.
- Task 4, the command (2fe15b3): `post/ready.ts` (the gate of `ready`, unchanged), `redo/command.ts`, `pushToBucket` shared with `ready`. Dry run on the 14 posts, then the real run and a second run (details in D-061).
- Task 5: the live write test with Edoardo's yes (D-061, "First run"), the docs, the final review by a fresh reviewer (0 Critical, 3 Important fixed in one pass, 7 Minor deferred).
- After the review, the reviewer's editor check: the test draft's title changed in Redo's editor, and the next push reported a conflict on title and on the caption already changed through the connector, nothing else, nothing written (the editor's save keeps the hashes of the fields it did not touch: hashtags, sources, reviewNotes and the media).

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
- Final: Ruling: Task 4's exit rule (caption, hashtags, sourceLine only) overturned in part by the reviewer: Redo publishes the title of a carousel and of a LinkedIn document, and the media - now publishedFields of the type - cost if wrong: a scheduled carousel whose internal-looking title differs exits 1
- Final: Ruling: sent on a locked document narrowed: not set when a published field differs (this version of the post is not in Redo) - cost if wrong: none for the 14, already sent

## Final review fixes

- a LinkedIn post that changes its media kind kept the old media in Redo (published first) - the unused media fields are written null under the same ownership rules - "a LinkedIn post that changes its media clears the media it no longer has" and "a LinkedIn post clears the media fields of the kinds it does not use" RED->GREEN, suite 64/64
- a locked document did not compare title or media, so a scheduled post could go out with a stale video or title and the push exit 0 - media compared when reelkit knows the asset ids or Redo still holds its earlier upload, else logged as not compared; publishedFields (texts, media, and the title but on a reel) drives the exit code and the sent status - the locked tests (video now differs) and "the published fields" RED->GREEN, suite 64/64
- the late media conflict had no test - "media reelkit never wrote are adopted when Redo has the same bytes" and "media reelkit never wrote that differ in Redo are a conflict, nothing written" (passed on the existing code; the mutation that drops the late stop fails the second), suite 64/64

## Deferred minors

- findDocument scans every document of the type on a first push (one GET each, 429 waits as the space grows), takes the first of two with the same reelkitId, and never checks a recorded document's type
- the dry run reports unknown media as would-write when the real run may adopt them, and exits 0 on a scheduled post that differs while the real run exits 1
- on create the uploads are not saved before the document exists; a failed create or a ready timeout re-uploads the bytes next time (Redo deduplicates them)
- --force is all or nothing; a person's edit to reviewNotes (generated from the check) can only be passed with a global --force
- changesMade is called after any write, internal fields included, and can close a request for changes that was not addressed
- a known asset stuck in processing, or a failed asset Redo's deduplication hands back, blocks every push without saying what to do
- the outcome is updated with "0 field(s) written" when only uploads happened and the media were adopted
