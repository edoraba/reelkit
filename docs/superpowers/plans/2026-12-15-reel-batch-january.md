# January reel batch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Six reels for 2027-01-07 to 01-19, `ready-for-review` and in Redo as drafts.

**Architecture:** No code. Each reel is a folder of `<content>/posts/` written by hand (`post.json`, `script.json`) and run through the existing pipeline; facts are checked first, frames and covers are looked at, `check` is the gate, `redo-push` the hand-off.

**Tech Stack:** `pnpm pipeline` (tsx), Gemini TTS through Envergo, Remotion on the GPU, ffmpeg from `tools/`.

**Spec:** `docs/superpowers/specs/2026-12-15-reel-batch-january-design.md`

## Global Constraints

- Re-read `guidelines/generation.md`, `brand.md` and `strategy.md` before every script.
- Content is private (D-060): no repo file, commit or log quotes a post's text; name posts by id. Notes with text stay in the plan workspace (`.superpowers/sdd/`, gitignored) or in the content folder.
- Every regulatory statement checked on Normattiva or the Agenzia delle Entrate, every product claim in `../refattura` (read-only), with source and date in `post.json` `sources` and a `sourceLine`.
- One Gemini request per voice: a new `tts` only when the text of a beat changes; scene, mascot or palette edits need `align` again, not `tts`.
- Never the em dash. No plan numbers, no unmeasured times, no hype. A hook never leads with a TD code.
- `redo-push` never schedules; the folder dates are placeholders.

## Review Focus

- A time-bound line ("entro il 15 gennaio") published on another date than its placeholder: the voice and cover give the deadline as the 15th of the following month; January appears only in an example card, marked as an example.
- A rule true in general but false for a case the reel shows (a courier import, a seller outside the EU on Amazon, a supplier not registered in VIES): every card shows only the case its source covers.
- A product scene that shows a screen the app does not have: the `app` scene shows only its real states (upload, processing, review, list, xml); a feature with no state of its own is told with cards or the karaoke line, never drawn.
- A topic that repeats a published post (AWS and Google Workspace, the software code, the end-of-month batch, the dollar rate): `check` passes it, so the facts step compares each topic with the 14 published ids.
- The grid when Edoardo moves dates in Redo: the palettes keep the rubric's, and the batch's own order passes `pipeline grid` with no warning.

---

## The reel procedure (Tasks 2 to 7)

Each reel task runs these steps with its own id; `<id>` is the task's id.

- [ ] **R1: Write `post.json` and `script.json`** in `<content>/posts/<id>/`, the shape of `2026-12-18-lo-risolve-lotto-fine-mese` (`status: "scripted"`, `goal`, `rubric`, `title`, `caption`, 3 to 5 `hashtags`, `sources`, `sourceLine`; no `cover` yet). Then `pnpm content:format`.
- [ ] **R2: Voice.** `pnpm pipeline tts <id>` then `pnpm pipeline align <id>`. Expected: the printed words match the script, every acronym and brand read right (else add it to the lexicon of `packages/pipeline/src/tts/pronounce.ts` and run `tts` again), voice 25 to 45 s.
- [ ] **R3: Plan.** `pnpm pipeline lipsync <id>`, `mascot <id>`, `sound <id>`. Expected: exit 0; the mascot planner's fallbacks read and accepted or fixed in `script.json` (then `align` again).
- [ ] **R4: Render and look.** `pnpm pipeline render <id>`, then a contact sheet of one frame per beat (ffmpeg of `tools/`, `select` on the beat starts of `words.json`, `tile`), read as an image. Expected: no text cut or outside the safe zone, cards readable, highlight on the right word.
- [ ] **R5: Cover.** Write the `cover` block (title at most 6 words, highlight, optional stamp, card of the reel), `pnpm pipeline cover <id>`, look at `out/cover.jpg` full size and at 130 px wide.
- [ ] **R6: Gate.** `pnpm pipeline check <id>` then `pnpm pipeline ready <id>`. Expected: 0 errors, every warning fixed or noted in the log with why it stays; status `ready-for-review`, pushed to the bucket. At most 3 correction rounds, then report what is left.

## Tasks

### Task 1: Facts and product

**Files:** Create `.superpowers/sdd/2026-12-15-reel-batch-january/facts.md` (private notes).

- [ ] **Step 1:** For each reel, the statements it needs, each with its primary source, the passage and the date checked: goods from the EU and imports (DPR 633/1972 artt. 17, 46, 47, 67; D.L. 331/1993 art. 38), TD19 (Agenzia, guida alla compilazione v1.10); late autofattura and ravvedimento (D.Lgs. 471/1997 art. 6 as amended by D.Lgs. 87/2024; D.Lgs. 472/1997 art. 13); a foreign VAT charged by an EU supplier (art. 17 c. 2, the Agenzia's answers); Amazon's EU invoices with reverse charge (Amazon's own help page and the rule).
- [ ] **Step 2:** In `../refattura`, the code and docs of "Accorpa fatture" and of the reminder before the 15th: what the user sees, when the reminder is sent, which app states can show them.
- [ ] **Step 3:** Compare each topic with the 14 published ids. Expected: every topic holds; a topic that fails is replaced (spec, "Left to the builder"), ledgered, and Edoardo told.

### Task 2: `2027-01-07-merce-dall-estero` (TD in 30 secondi, Blu, inform)

- [ ] The reel procedure. The three cases on cards (`choice` or `strike`), the codes after the word "autofattura".

### Task 3: `2027-01-09-lo-risolve-fatture-accorpate` (Lo risolve Refattura, Azzurro, signup)

- [ ] The reel procedure. The product scene in its real states; the invoices of one supplier as `invoice` cards; the closing CTA to refattura.it.

### Task 4: `2027-01-12-autofattura-in-ritardo` (Errori da evitare, Notte, inform)

- [ ] The reel procedure. The penalty with its rule (`stamp` SANZIONE), the deadline on a `calendar` card marked as an example, the ravvedimento as the takeaway.

### Task 5: `2027-01-14-a-o-b-iva-straniera` (A o B?, Lavanda, inform)

- [ ] The reel procedure. The question on a `choice` card, the answer with its source before the CTA; about 30 s.

### Task 6: `2027-01-16-storie-amazon-inversione-contabile` (Storie di fatture, Viola, inform)

- [ ] The reel procedure. A story in the viewer's week; the invoice on an `invoice` card of an EU seller, examples marked.

### Task 7: `2027-01-19-lo-risolve-promemoria` (Lo risolve Refattura, Azzurro, signup)

- [ ] The reel procedure. The reminder as a `notification` card (mail) only if Task 1 confirms its sender and moment; the product scene for the batch it leads to.

### Task 8: The batch out

**Files:** Modify `CLAUDE.md` ("Where we are"); create `docs/superpowers/plans/2026-12-15-reel-batch-january-log.md`.

- [ ] **Step 1:** `pnpm pipeline grid --from 2027-01-07`. Expected: no warning on the six; else move a placeholder date and say so.
- [ ] **Step 2:** For each id, `pnpm pipeline redo-push <id> --dry-run`, then `pnpm pipeline redo-push <id>`. Expected: `created`, status `sent`.
- [ ] **Step 3:** A fresh reviewer reads the six folders against the guidelines and the sources; one fix pass on what holds (R6 again, then `redo-push`, which updates the drafts).
- [ ] **Step 4:** Log (rulings, warnings kept, ids only), `CLAUDE.md`, commit on `docs/reel-batch-january`, merge to `main` with Edoardo's yes. `pnpm pipeline content status` exits 0.
