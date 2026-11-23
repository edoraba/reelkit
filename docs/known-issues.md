# Known issues

Small problems found and deferred on purpose: none of them is visible in the reels rendered so far. Fix them when they show up in a reel or when the code around them changes. Remove an entry once it is fixed (the commit is the record).

## Pipeline checks (D-038, from the branch review of 2026-11-23)

- **Stale render, silent check.** `pipeline check` skips loudness and the return transcription when the render is stale (`packages/pipeline/src/check/check.ts`), so `out/check.json` can look clean. `pipeline ready` still refuses. Fix: add a `render-stale` warning saying they were not measured.
- **Pauses split by a click.** When ffmpeg sees a pause as two pieces with a short sound between, `tightenCuts` (`packages/pipeline/src/audio/tighten.ts`) and the `long-pause` check treat them as two pauses: only the first is shortened and a silence of about 400 ms passes. TD17 has none. Fix: merge gaps under 80 ms in both places.
- **`--tempo` not remembered.** `pipeline align --tempo` is not part of the `words.json` fingerprint and is lost on the next `align`; `Number('x')` gives NaN, which passes the 1 to 1.10 range check and only fails inside ffmpeg. Fix: store the tempo in `words.json` and validate with `Number.isFinite`.
- **Crash instead of a finding.** `checkPost` throws (from `timelineOf`) when a beat was added to `script.json` before re-aligning, instead of reporting `stale-words`. Fix: report and stop the timing checks.
- **Question rule and lowercase.** In the style rules, `\p{Lu}` with the `i` flag also matches lowercase letters (`packages/pipeline/src/check/style.ts`, rule `question`). The rule comes from Redo's `ai-style.ts`: fix it there too.
