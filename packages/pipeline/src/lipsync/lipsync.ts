import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LipShape, type MouthCue } from '@reelkit/schema';
import { bin } from '../tools/registry';

/**
 * Lip sync of a voice track with Rhubarb Lip Sync. The phonetic recognizer works on sounds,
 * not on English words, so it is the one that fits an Italian voice; the shapes G (F, V),
 * H (L) and X (rest) are on.
 */
export function rhubarb(audio: string): MouthCue[] {
  if (!existsSync(bin.rhubarb))
    throw new Error('Rhubarb is missing: run `pnpm bootstrap --only rhubarb`');
  const dir = mkdtempSync(path.join(os.tmpdir(), 'reelkit-rhubarb-'));
  const out = path.join(dir, 'mouth.json');
  try {
    const args = [
      '-q',
      '-r',
      'phonetic',
      '-f',
      'json',
      '--extendedShapes',
      'GHX',
      '-o',
      out,
      audio,
    ];
    const res = spawnSync(bin.rhubarb, args, { encoding: 'utf8' });
    if (res.status !== 0) throw new Error(`rhubarb failed: ${res.stderr}`);
    const json = JSON.parse(readFileSync(out, 'utf8')) as {
      mouthCues: Array<{ start: number; end: number; value: string }>;
    };
    return json.mouthCues.map((c) => ({
      startMs: Math.round(c.start * 1000),
      endMs: Math.round(c.end * 1000),
      shape: LipShape.parse(c.value),
    }));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Shorter than this a shape is not seen at 30 fps: it joins the shape before it. */
const MIN_CUE_MS = 40;

/**
 * The mouth is closed in every pause of the voice (the pauses measured by the alignment,
 * D-030), whatever Rhubarb heard there; then cues too short to be seen are merged away and
 * neighbours with the same shape joined.
 */
export function closeInPauses(
  cues: readonly MouthCue[],
  pauses: ReadonlyArray<{ startMs: number; endMs: number }>,
): MouthCue[] {
  const end = cues.at(-1)?.endMs ?? 0;
  const marks = [
    ...new Set([
      0,
      end,
      ...cues.flatMap((c) => [c.startMs, c.endMs]),
      ...pauses.flatMap((p) => [p.startMs, p.endMs]),
    ]),
  ]
    .filter((ms) => ms >= 0 && ms <= end)
    .sort((a, b) => a - b);
  const out: MouthCue[] = [];
  for (let i = 1; i < marks.length; i++) {
    const startMs = marks[i - 1]!;
    const endMs = marks[i]!;
    if (endMs <= startMs) continue;
    const mid = (startMs + endMs) / 2;
    const inPause = pauses.some((p) => p.startMs <= mid && mid < p.endMs);
    const shape = inPause
      ? 'X'
      : (cues.find((c) => c.startMs <= mid && mid < c.endMs)?.shape ?? 'X');
    const last = out.at(-1);
    if (last && (last.shape === shape || endMs - startMs < MIN_CUE_MS)) last.endMs = endMs;
    else out.push({ startMs, endMs, shape });
  }
  // A short first cue left by the merge above joins the next one.
  return out.reduce<MouthCue[]>((acc, c) => {
    const last = acc.at(-1);
    if (last && (last.shape === c.shape || last.endMs - last.startMs < MIN_CUE_MS)) {
      acc[acc.length - 1] = { ...c, startMs: last.startMs };
    } else acc.push(c);
    return acc;
  }, []);
}
