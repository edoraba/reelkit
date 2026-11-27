# reelkit: operating instructions

Repo that generates vertical reels, covers, carousels and post texts for **Refattura** (Italian SaaS for autofatture TD17/TD18/TD19, i.e. self-issued invoices). You, Claude Code, drive it: given a topic or a calendar you produce script, voice, animation, SFX, cover and caption. You stop at the human approval gate before publishing.

- Original brief: `docs/brief.md`
- Decisions that complete or change the brief: `docs/decisions.md` (read them before changing the architecture)
- Content rules: `guidelines/brand.md`, `guidelines/generation.md`, `guidelines/strategy.md` (re-read them before every generation)
- Brand source: `refattura/DESIGN.md` in the Refattura repo (read-only, never modify that repo from here)

## Always valid rules

- Language: everything written in the repository is in English: code, identifiers, comments, docs, README, guidelines, CLAUDE.md, decisions, commit messages, branch names and PR text. Only published content stays in Italian: voice scripts, on-screen text, captions, hashtags, cover titles, rubric names, and Italian examples quoted in the guidelines.
- No reference to Claude or Anthropic and no `Co-Authored-By` in commits, branches, tags, PRs.
- Small, descriptive commits. Branches `feat/`, `fix/`, `docs/`, `chore/`.
- Never the em dash (U+2014) in guidelines, docs, content and code: the pre-commit hook blocks it.
- No secrets in the repo or on disk: API keys live in Envergo, project `reelkit` (D-046). Never a `.env`.
- No paid services and no accounts requiring a card or billing. Every external service must only be able to refuse requests beyond the free limit.
- Files as the source of truth, no database (trial phase, see D-005).
- Determinism: every random choice uses `seededRandom(postId, ...)` from `@reelkit/schema`.
- You can move a post at most to `ready-for-review`. `approved` and `rejected` are decided by the human.
- Recurring human feedback becomes a rule in `guidelines/`.
- For every external library or API, check the current documentation instead of relying on memory.
- If a choice in the brief turns out to be wrong or outdated: stop, explain why, propose the alternative, record the decision in `docs/decisions.md`.
- Minimal tests: no e2e, no TDD scaffolding. Verify with real renders and extracted frames.
- Always `pnpm`, never `npm`.

## Commands

| Command                                 | What it does                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm install`                          | Dependencies and pre-commit hook                                                                                                                                                                                                                                                                                                            |
| `pnpm bootstrap`                        | Downloads ffmpeg, Rhubarb, whisper.cpp + model, Remotion browser into `tools/`, and creates the Python venv of the local voices (Kokoro, Piper) in `tools/tts/`. Idempotent. `--only`, `--model`, `--force`                                                                                                                                 |
| `pnpm tools:check`                      | Status of the binaries, the local voices and the Git LFS hooks                                                                                                                                                                                                                                                                              |
| `pnpm tts:test`                         | TTS listening test (D-029): the same text through Kokoro, Piper and Gemini, normalized, in `packages/pipeline/out/tts-test/index.html`. Keeps existing samples. `--only`, `--force`                                                                                                                                                         |
| `pnpm pipeline tts <id>`                | Voice of a post from its script.json, one Gemini request (D-031), as `voice.raw.wav`                                                                                                                                                                                                                                                        |
| `pnpm pipeline align <id>`              | words.json of a post (screen units and spoken words with timings, per beat) and the tight `voice.wav`: pauses cut to 180/120/100 ms (D-038), never lengthened (D-042). `--tempo 1.05` speeds the voice up, at most 1.10, only with Edoardo's ear; it stays for later aligns until another `--tempo` (`1` removes it)                        |
| `pnpm pipeline lipsync <id>`            | `mouth.json` of a post: the mascot's lip sync from `voice.wav` (Rhubarb, phonetic, D-035); run after `align`, before `render`                                                                                                                                                                                                               |
| `pnpm pipeline mascot <id>`             | `mascot.json` of a post: the mascot choreography (D-032), checked; run after `align`, before `render`                                                                                                                                                                                                                                       |
| `pnpm pipeline sound <id>`              | `sound.json` of a post: CC0 effects on the gestures, transitions and closing, and the music loop (D-034); run after `mascot`. `render` mixes it at -14 LUFS                                                                                                                                                                                 |
| `pnpm pipeline render <id>`             | Renders `content/posts/<id>/out/reel.mp4` from the timeline, on the GPU (about 40 s for a 30 s reel, D-034). `--scale 0.5` for a quick check, written to `packages/pipeline/out/render/` (never over the reel, does not change the status)                                                                                                  |
| `pnpm pipeline cover <id>`              | Cover of a reel (D-051) from the `cover` block of its `post.json` and its own scene card: `out/cover.jpg` (1080x1920) and `out/cover.json` with the TikTok cover frame (`tiktokCoverMs`, printed). Run after `render`; `--scale 0.5` for a quick look in `packages/pipeline/out/render/` (never over the cover). The status does not change |
| `pnpm pipeline grid`                    | Profile grid preview (D-051): the posts newest first as 3:4 tiles (reel covers, carousel first slides) in `packages/pipeline/out/grid/grid.png`, with the grid rules of `strategy.md` as warnings. `--from yyyy-mm-dd`, `--count 12`                                                                                                        |
| `pnpm pipeline carousel <id>`           | Slides of a carousel post (D-048) from its `carousel.json`: `out/ig/01.jpg`... (1080x1350) and `out/tiktok/01.jpg`... (1080x1920), status `rendered` when both are fresh. `--only ig` or `--only tiktok`; `--scale 0.5` for a quick look in `packages/pipeline/out/render/<id>/` (never over the slides)                                    |
| `pnpm pipeline check <id>`              | Self-review of a post (D-038): errors and warnings in `out/check.json`, exit code 1 with errors                                                                                                                                                                                                                                             |
| `pnpm pipeline ready <id>`              | Runs the check and moves the post to `ready-for-review` only without errors and with a fresh full-size render                                                                                                                                                                                                                               |
| `pnpm pipeline audio-fetch`             | Fetches the CC0 sound effects from Freesound into `assets/sfx` with their manifest (`FREESOUND_API_KEY` from Envergo). `--force` refetches                                                                                                                                                                                                  |
| `pnpm pipeline music-test <id>`         | Listening page of CC0 loops of many genres, alone and mixed under the voice of a post, with keep and drop (`packages/pipeline/out/music-test/`, served by the `music-test` launch config). Skips rejected loops                                                                                                                             |
| `pnpm pipeline music-pick --keep <ids>` | The kept loops become `assets/music`, every other loop of the page goes to `assets/music/rejected.json`                                                                                                                                                                                                                                     |
| `pnpm pipeline say`                     | Speaks screen text with the house voice after the pronunciation pass (D-030): `--text "..." --out voice.wav`                                                                                                                                                                                                                                |
| `pnpm pipeline align`                   | Word timings of a voice track (D-030): `--audio voice.wav --text "screen text" --out words.json`, with screen units and spoken words. Prints the words to check                                                                                                                                                                             |
| `pnpm studio`                           | Remotion Studio                                                                                                                                                                                                                                                                                                                             |
| `pnpm render:demo`                      | 5 s test render to `packages/video/out/demo.mp4`                                                                                                                                                                                                                                                                                            |
| `pnpm render:test-reels`                | Two full test reels (mascot styles 01 and 02) in `packages/video/out/test-reel-*.mp4`                                                                                                                                                                                                                                                       |
| `pnpm render:fontlab`                   | Font set comparison in `packages/video/out/fontlab.png`                                                                                                                                                                                                                                                                                     |
| `pnpm render:lab`                       | Visual direction proposals and highlight options in `packages/video/out/lab/`                                                                                                                                                                                                                                                               |
| `pnpm render:mascots`                   | Mascot candidate sheets in `packages/video/out/lab/mascots-*.png`                                                                                                                                                                                                                                                                           |
| `pnpm render:invoice-roll`              | Motion test of the invoice roll mascot variants in `packages/video/out/lab/invoice-roll.mp4`                                                                                                                                                                                                                                                |
| `pnpm render:styles`                    | The mascot in 18 rendering styles in `packages/video/out/lab/styles-*.png`                                                                                                                                                                                                                                                                  |
| `pnpm render:style-motion`              | Motion test of styles 01 and 02 on three backgrounds in `packages/video/out/lab/style-motion.mp4`                                                                                                                                                                                                                                           |
| `pnpm render:moodboards`                | Seven art direction moodboards and an overview in `packages/video/out/lab/moodboards/`                                                                                                                                                                                                                                                      |
| `pnpm render:cutouts`                   | Papiers découpés lab: animated motif catalogue, transition test reel, headline font tests, office objects, the palette board, the visibility boards and the highlight check in `packages/video/out/lab/cutouts/`                                                                                                                            |
| `pnpm render:choreo`                    | Mascot pose sheet and the choreography lab reel in `packages/video/out/lab/` (half size)                                                                                                                                                                                                                                                    |
| `pnpm render:scenes`                    | The explainer scenes of D-038 (one beat per kind, all palettes) on the Reel composition in `packages/video/out/lab/scenes/scenes.mp4`                                                                                                                                                                                                       |
| `pnpm render:covers`                    | Cover lab (D-051): the five reels' covers in three directions and a profile page that mixes them with the carousels, `packages/video/out/lab/covers/index.html` (launch config `cover-lab`)                                                                                                                                                 |
| `pnpm render:carousels`                 | Carousel lab (D-048): the four directions on the same six slides and a page to swipe them as Instagram posts, `packages/video/out/lab/carousels/index.html` (launch config `carousel-lab`)                                                                                                                                                  |
| `pnpm brand:contrast`                   | Token hex values and WCAG contrast of the text/background pairs, and the layer colors of the carousels' giant words                                                                                                                                                                                                                         |
| `pnpm brand:glyphs`                     | Advance widths of the headline font into `packages/brand/src/glyph-widths.json`, used to fit the carousels' giant words and break their titles; rerun when the headline font changes                                                                                                                                                        |
| `pnpm typecheck`                        | Types of the whole monorepo                                                                                                                                                                                                                                                                                                                 |
| `pnpm guard`                            | Pre-commit checks on staged files                                                                                                                                                                                                                                                                                                           |
| `pnpm lfs:usage`                        | Git LFS usage compared with the free quota                                                                                                                                                                                                                                                                                                  |

Render the demo with another font set (from `packages/video`):

```bash
pnpm exec remotion render Demo out/demo-gabarito.mp4 --props='{"fontSet":"gabarito","seed":"demo"}'
```

Extract frames for review (ffmpeg from `tools/`), for example a 4-frame contact sheet:

```bash
tools/ffmpeg/bin/ffmpeg -v error -y -i packages/video/out/demo.mp4 -vf "select='eq(n,15)+eq(n,64)+eq(n,80)+eq(n,135)',scale=360:-1,tile=4x1" -vframes 1 packages/video/out/review/sheet.png
```

## Structure

```
CLAUDE.md, README.md, LICENSE (MIT, code), ASSETS-LICENSE (brand reserved)
docs/            brief.md, decisions.md, known-issues.md (deferred small problems)
guidelines/      brand.md, generation.md, strategy.md (drafts to approve)
packages/
  schema/        Zod: post state and ids, deterministic seed (beats and manifest from Phase 1)
  brand/         color tokens (OKLCH), backgrounds, font sets, type scale, safe zone
  pipeline/      tsx CLI: bootstrap and check (from Phase 1: tts, align, lipsync, sfx-plan, render, publish)
  video/         Remotion: src/{brand,components,stickers,mascot,scenes,compositions}
apps/            Next.js planner (Phase 5)
assets/          fonts (OFL), brand (logo), icons, sfx and music (manifest.json): Remotion public dir
content/posts/   <yyyy-mm-dd>-<slug>/: post.json, then for a carousel carousel.json (written by hand) and out/ig/, out/tiktok/ (pipeline carousel); for a reel script.json (written by hand), voice.raw.wav (tts), voice.wav + words.json (align, tight), mouth.json (lipsync), mascot.json, sound.json, out/reel.mp4 + out/render.json (render), out/cover.jpg + out/cover.json (cover, from the `cover` block of post.json), out/check.json (check)
scripts/         guard.ts (pre-commit), lfs-usage.ts
tools/           binaries downloaded by bootstrap (gitignored, root only)
```

## Conventions

- Internal packages export TypeScript sources (`"exports": "./src/index.ts"`), no build step.
- `remotion` and all `@remotion/*` at the same exact version (currently 4.0.544).
- Colors always from the `@reelkit/brand` tokens; never a hand-written color in a component.
- Safe zone (`safeZone`) and grid band (`gridCrop`) in `@reelkit/brand`.
- Mascot: rig contract in `packages/video/src/mascot/rig.ts`, layer naming in `guidelines/brand.md`.
- `.gitignore`: folder patterns that also exist inside `packages/` must be anchored to the root (`/tools/`).
- Post videos, covers and voice in Git LFS (`.gitattributes`); fonts, logo and SFX in regular git.
- JSON the pipeline keeps in git (`post.json`, `mascot.json`, `sound.json`, the audio manifests) is written with `writeJson` (`packages/pipeline/src/json.ts`), in Prettier's format, so `pnpm format:check` stays green. Run Prettier on a hand-written `script.json` or `carousel.json` before `tts`/`align` or `carousel`: their bytes are fingerprinted, formatting them later makes the reel or the slides stale.

## Phase status

| Phase                     | Status                                                                                                                                                                                                                                                                |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0 Foundations             | Done 2026-11-17: pipeline, visual system (D-015), mascot (D-016, D-018) in sticker style (D-019), full test reel (`pnpm render:test-reels`). The old `Demo` composition is legacy (provisional mascot, lime box): remove or rebuild it on the new system              |
| 1 Voice and text          | Done: voice Puck (D-030), script schema and post commands (D-031), CTA to refattura.it and closing (D-033), tight voice, hook and pace rules, `pipeline check` and `ready` (D-038)                                                                                    |
| 2 Mascot                  | Invoice roll A4, sticker finish. Choreography done (D-032): lane walking with depth, 15 poses, eyes, props, automatic layer, script gags, mascot-triggered transitions, alternative scenes (`reading`). Lip sync with Rhubarb (D-035). To do: more alternative scenes |
| 3 Scenes and audio        | Done: sound (D-034, approved by ear), cheerful music (D-036), explainer scene kit and the product scene with the rebuilt Refattura app (D-038). Next: more reels on the new rules, Edoardo's review of the TD17                                                       |
| 4 Covers and carousels    | Done: carousels (D-048 to D-050), Manifesto templates in `carousel.json`, Instagram and TikTok slides, four carousels `ready-for-review`; reel covers in the Scena direction with the TikTok frame, `pipeline grid` (D-051)                                           |
| 5 Planner                 | To do                                                                                                                                                                                                                                                                 |
| 6 Autonomy and publishing | To do                                                                                                                                                                                                                                                                 |

## Where we are (2026-11-27) and next steps

- **Language for everyone** (2026-11-27, D-052): Edoardo wants plain words on Instagram and TikTok: "autofattura" first, never a bare TD code in a hook or cover, no jargon of the forms (`guidelines/generation.md`); `pipeline check` warns `jargon` and `td-code-alone`. All nine posts rewritten, the reels with new voices.
- **Covers and more carousels** (2026-11-27, D-050, D-051): three more carousels (Scadenzario, TD17/18/19, forfettario), no small line above any title; every reel has a cover (`pipeline cover`, Scena direction chosen from a lab of three) and a TikTok cover frame; `pipeline grid` previews the profile and flags the notte pair of 12-07 and 12-09 (placeholder dates: the real calendar is still to do).
- **Carousels** (2026-11-27, D-048, D-049): Manifesto direction chosen from a lab of four; the first carousel `2026-12-09-autofattura-si-o-no` is `ready-for-review` (folder date is a placeholder). No rubric label on screen anymore, reels included (D-047); the five reels were re-rendered without it.
- **Not publishing yet** (Edoardo, 2026-11-25): first a batch of reels. Five are `ready-for-review`: the TD17 (`2026-11-24-td17-servizi-esteri`, D-038) and one per rubric from Refattura's blog (D-040): `2026-12-07-errori-iva-due-volte`, `2026-12-11-storie-fattura-in-dollari`, `2026-12-14-a-o-b-td17-td18`, `2026-12-18-lo-risolve-lotto-fine-mese` (folder dates are placeholders). After his first review effects and music were set against each reel's voice (D-041); a breath inserted after every sentence broke the voice and was removed, the voices are back to the ones he heard (D-042). Headline words appear 0.6 s before the voice says them, so every headline stays whole a little longer (D-045, Edoardo, 2026-11-26, after the trials of D-043 and D-044); the five reels are rendered that way. His feedback becomes rules in `guidelines/`.
- **Before publishing TD17**: the Meta statement is now sourced on Meta's own help page (D-039); still to do: the real publication date in `post.json` (the folder date is a placeholder; never rename the folder, the id seeds the choreography).
- **Cleanup of 2026-11-25** (D-039): the guidelines match the cut-paper reels (still drafts to approve, with a proposed palette per rubric in `strategy.md`), the deferred findings of the D-038 review are fixed, the tight voice is written bit-exact.
- **Next**: more reels on the new rules, one per rubric ("Errori da evitare", "Storie di fatture", "Lo risolve Refattura", "A o B?"); fixed formats per rubric (approach C of D-038) once the first retention numbers exist; Phase 4 covers and carousels (the scene cards and the app cards are reusable); the legacy `Demo` composition (remove or rebuild); more alternative mascot scenes.
- **How a reel is made now**: write `post.json` (with `goal`) and `script.json` (beats, scenes, mascot actions) following `guidelines/`, then `pnpm pipeline tts`, `align`, `lipsync`, `mascot`, `sound`, `render`, the `cover` block in `post.json` and `pipeline cover`, then `check`, `ready`. Any edit to `script.json`, even a scene field, needs `align` again (fingerprint), not a new `tts`. `pnpm render:scenes` shows every scene kind and app state.
- **How a carousel is made** (D-048): write `post.json` (`format: "carousel"`) and `carousel.json` (slide kinds in `guidelines/generation.md`, "Carousels"), then `pnpm pipeline carousel`, `check`, `ready`. Look at the slides and at the cover as a 3:4 tile before `ready`.

## Setting up another PC

1. Install Node 22+, pnpm 10, Git LFS (`git lfs install`), Docker only if you need the local Refattura app. Clone, then `pnpm install` (sets the pre-commit guard; Git LFS fetches voices and reels).
2. `pnpm bootstrap` (ffmpeg, Rhubarb, whisper.cpp with the medium model, the Remotion browser, the local TTS venv), then `pnpm tools:check`.
3. API keys come from Envergo, Redergo's secrets manager (D-046), never from a `.env`. Install its CLI with the one-line installer of Envergo's docs (Local development), then `envergo login` and `envergo unlock` in your own terminal (the password is kept 7 days); `envergo whoami` checks the session. The account must see the project `reelkit`, env `dev` (named in `.envergo`), which holds `GEMINI_API_KEY` (free tier, never a billing account), `FREESOUND_API_KEY` and `REFATTURA_DEV_*` (only to recapture the reference screens of the product scene). Add or rotate a key from your own terminal: `envergo set --project reelkit --env dev KEY=value`. Only `tts`, `say`, `tts:test` with Gemini, `audio-fetch` and `music-test` read keys; when Envergo is not ready they stop and say what to run.
4. Sibling folders, read-only, not needed to render: `../refattura` (brand source `DESIGN.md`, supplier guides `src/content/suppliers/index.ts`, the app run locally for reference screens: `pnpm db:up` (its Docker database), `envergo run -- npx prisma migrate deploy`, a local account with `scripts/seed-admin.ts`, sample invoices with `scripts/seed-review-fixtures.ts`, then `pnpm dev`; Envergo needs a valid session, `envergo whoami`) and `../redergo-hub` (Redo's style rules, `apps/api/src/modules/content/checks/ai-style.ts`).
5. Renders use the GPU through ANGLE (`packages/video/remotion.config.ts`, D-034); without a GPU they are much slower.
6. A stray `dev/null/` folder may appear (tools running git with `core.hooksPath=/dev/null`): it is ignored, delete it at will.

## Working rules (Edoardo)

These were Claude Code memories on the first PC; they live here so every session finds them.

- **Original visual identity**: from match.creativelab take only mechanisms (rhythm, text following the voice, a reacting mascot, mockups, SFX), never its visual signs (lime rotated box with offset shadow, dot grid, light cone under the mascot, tube limbs with glove hands, "01 / 03 · TITOLO" under a segmented bar). No Remotion templates or third-party starter code (D-013, `guidelines/brand.md`).
- **Language**: everything in the repo in English, published content in Italian; chat with Edoardo in Italian (D-014).
- **Brand facts** come from `../refattura/DESIGN.md` (fonts Bricolage Grotesque, Inter, DM Mono, Instrument Serif; not DM Sans as the brief says) and its logos; never edit the Refattura repository from here.
- **From the Refattura project**: pnpm only, lean tests (no e2e, no TDD scaffolds), about 4 work blocks per phase, no AI attribution in git, no git worktrees.
- **Bigger work**: a design in `docs/superpowers/specs/` approved by Edoardo, a plan in `docs/superpowers/plans/`, execution with a log of every decision taken on his behalf (`*-log.md`), a fresh review of the branch at the end, then `docs/decisions.md`.
- **Copy**: sell with facts, never hype; write like a person (`guidelines/generation.md`); every regulatory statement with its source and date in `post.json`.
