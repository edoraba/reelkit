import { spawnSync } from 'node:child_process';
import { alignWords, hear } from '../align/align';
import { bin, type WhisperModelName } from '../tools/registry';

/**
 * Checks on the rendered reel (D-038): what the viewer hears, measured on out/reel.mp4.
 */

/** Integrated loudness (LUFS) and true peak (dBTP) of a file, ffmpeg's EBU R128 meter. */
export function measureLoudness(file: string): { lufs: number; truePeak: number } {
  const res = spawnSync(
    bin.ffmpeg,
    ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
    { encoding: 'utf8' },
  );
  const summary = res.stderr.split('Summary:').at(-1) ?? '';
  const lufs = /I:\s+(-?[\d.]+) LUFS/.exec(summary);
  const peak = /True peak:\s+Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(summary);
  if (!lufs || !peak)
    throw new Error(`ebur128 found no summary for ${file}: ${res.stderr.slice(-400)}`);
  return { lufs: Number(lufs[1]), truePeak: peak[1] === '-inf' ? -Infinity : Number(peak[1]) };
}

/**
 * Return transcription: whisper hears the mixed reel (music and effects included) and the
 * spoken words of the script are matched to it as in the alignment; the share heard exactly
 * or almost exactly.
 */
export async function heardShare(
  file: string,
  words: string[],
  model: WhisperModelName,
): Promise<number> {
  if (words.length === 0) return 1;
  const matched = alignWords(words, await hear(file, model));
  return matched.filter((w) => w.match !== 'guessed').length / words.length;
}
