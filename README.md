# reelkit

Generator of vertical reels, covers and carousels for [Refattura](https://refattura.it), driven by Claude Code. Everything runs locally: TypeScript, Remotion, whisper.cpp, Rhubarb Lip Sync and ffmpeg. No paid services.

Project brief: [docs/brief.md](docs/brief.md). Decisions taken: [docs/decisions.md](docs/decisions.md). Operating instructions: [CLAUDE.md](CLAUDE.md).

## Requirements

- Node.js 22 or later, pnpm 10 (`corepack enable`)
- Git LFS
- Windows x64 or Linux x64
- Linux only: `git`, `build-essential` (whisper.cpp is built from source), `xz-utils`, and the Chrome libraries listed by `pnpm tools:check`

## Getting started

```bash
pnpm install
pnpm bootstrap
pnpm tools:check
pnpm render:demo
```

`pnpm bootstrap` downloads ffmpeg, Rhubarb, whisper.cpp with its model and the browser used by Remotion into `tools/` (ignored by git). It can be re-run: it skips what is already installed. Options: `--only ffmpeg,rhubarb,whisper,browser`, `--model small|medium`, `--force`.

| Command                    | What it does                                                                                                                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm studio`              | Remotion Studio to preview the compositions                                                                                                                                         |
| `pnpm render:demo`         | 5-second test render to `packages/video/out/demo.mp4`                                                                                                                               |
| `pnpm render:test-reels`   | Two full test reels (mascot styles 01 and 02) in `packages/video/out/test-reel-*.mp4`                                                                                               |
| `pnpm render:fontlab`      | Font set comparison in `packages/video/out/fontlab.png`                                                                                                                             |
| `pnpm render:lab`          | Visual direction proposals in `packages/video/out/lab/`                                                                                                                             |
| `pnpm render:mascots`      | Mascot candidate sheets in `packages/video/out/lab/mascots-*.png`                                                                                                                   |
| `pnpm render:invoice-roll` | Motion test of the invoice roll mascot variants in `packages/video/out/lab/invoice-roll.mp4`                                                                                        |
| `pnpm render:styles`       | The mascot in 18 rendering styles in `packages/video/out/lab/styles-*.png`                                                                                                          |
| `pnpm render:style-motion` | Motion test of styles 01 and 02 on three backgrounds in `packages/video/out/lab/style-motion.mp4`                                                                                   |
| `pnpm render:moodboards`   | Seven art direction moodboards and an overview in `packages/video/out/lab/moodboards/`                                                                                              |
| `pnpm render:cutouts`      | Papiers découpés lab: animated motif catalogue, 8 backgrounds, transition test reel, headline font tests, office objects and the palette board in `packages/video/out/lab/cutouts/` |
| `pnpm render:carousels`    | Carousel lab: four design directions on the same six slides, with a page to swipe them in `packages/video/out/lab/carousels/`                                                       |
| `pnpm brand:contrast`      | Hex values of the tokens and WCAG contrast of each text/background pair                                                                                                             |
| `pnpm lfs:usage`           | Git LFS space used compared with the free quota                                                                                                                                     |
| `pnpm typecheck`           | Type check of the whole monorepo                                                                                                                                                    |
| `pnpm test`                | Tests of the config schema and of the content sync engine                                                                                                                           |

## Content and its storage

The code is public; the content is not. Posts and ads (scripts, voices, renders, captions) live in a folder outside the repository and, when a storage is configured, as revisions in a private S3-compatible bucket (D-060). `reelkit.config.json` names both and holds no secret:

```json
{ "content": { "dir": "../reelkit-content", "storage": { "kind": "none" } } }
```

With `"kind": "none"` everything works on the local folder and nothing leaves the machine. With `"kind": "s3"` (`endpoint`, `region`, `bucket`, optional `prefix`) `pnpm pipeline content status|push|pull|log|restore` keep the folder and the bucket in step, and `pnpm pipeline ready` pushes the post. The bucket's key comes from Envergo (`CONTENT_S3_KEY_ID`, `CONTENT_S3_SECRET_KEY`): a key that can list, read and write, never delete. The pre-commit guard refuses any content file.

## API keys

The commands that call an API read their keys from Envergo, Redergo's secrets manager, never from a file in the repository (D-046). `.envergo` names the Envergo project (`reelkit`, env `dev`) and holds no secret. Once per machine, after installing the Envergo CLI:

```bash
envergo login
envergo unlock   # asks your password and keeps it 7 days
envergo whoami   # shows whether the session is still valid
```

| Key                                             | Read by                                                             | Where it comes from                                                                                                                                                                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY`                                | `pnpm pipeline tts`, `say`, `pnpm tts:test` (Gemini)                | Google AI Studio. The Google project behind it must never have a billing account: on the free tier requests over the limit get HTTP 429 and nothing can be charged. On the free tier Google may use inputs and outputs to improve its models. |
| `FREESOUND_API_KEY`                             | `pnpm pipeline audio-fetch` (when a sound is missing), `music-test` | Free Freesound account, API credentials (only the key, no OAuth)                                                                                                                                                                              |
| `CONTENT_S3_KEY_ID`, `CONTENT_S3_SECRET_KEY`    | `pnpm pipeline content`, `ready` (its push)                         | The application key of the content bucket, bound to it with `listBuckets`, `listFiles`, `readFiles`, `writeFiles` (no `deleteFiles`), made and written to Envergo by `scripts/content-key.ts`                                                 |
| `REFATTURA_DEV_EMAIL`, `REFATTURA_DEV_PASSWORD` | read by hand only                                                   | A local account on the local Refattura dev database, only to recapture the reference screens of the product scene (D-038)                                                                                                                     |

A key is read the first time a command needs it: every other command works without Envergo. When Envergo is not ready the command stops and says what to run (`envergo login`, `envergo unlock`, or `envergo set --project reelkit --env dev KEY=value` for a missing key). A key already set in the environment wins, so `envergo run -- pnpm pipeline tts <id>` works too.

Settings without secrets keep their defaults in code; set them in the shell for an experiment (`$env:GEMINI_TTS_VOICE = 'Kore'` in PowerShell):

| Variable           | Default                | What it sets                                    |
| ------------------ | ---------------------- | ----------------------------------------------- |
| `TTS_PROVIDER`     | `gemini`               | `gemini`, `kokoro` or `piper` (D-029)           |
| `GEMINI_TTS_MODEL` | `gemini-3.8-flash-tts` | Gemini TTS model id, since models leave preview |
| `GEMINI_TTS_VOICE` | `Puck`                 | House voice (D-030)                             |
| `WHISPER_MODEL`    | `medium`               | `small` or `medium`, for the word timings       |

## Licenses

- Code: MIT, see [LICENSE](LICENSE).
- Logo, mascot, illustrations and published Refattura content: all rights reserved, see [ASSETS-LICENSE](ASSETS-LICENSE).
- Fonts: SIL Open Font License, `OFL.txt` file next to each font in `assets/fonts/`.
