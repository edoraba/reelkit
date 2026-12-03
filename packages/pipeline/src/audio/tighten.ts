import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { AlignReport } from '../align/align';
import { bin } from '../tools/registry';
import { mergePauses } from './pauses';
import { wavInfo } from '../tts/types';

/**
 * Pause tightening (D-038): right after the alignment, inner pauses of the raw voice are
 * shortened by cutting silence in their middle, so every later step works in tight time.
 * Pauses are only ever shortened, never lengthened.
 */
export interface Cut {
  /** Middle of the removed span, raw voice time. */
  atMs: number;
  removeMs: number;
}

/** Target pause by the punctuation before it (Global Constraints of the retention plan). */
const PAUSE_MS = { stop: 180, comma: 120, other: 100 } as const;
const LEADING_MS = 100;
/** Most a speed-up may change the approved voice. */
export const MAX_TEMPO = 1.1;

const spanOf = (c: Cut) => ({ from: c.atMs - c.removeMs / 2, to: c.atMs + c.removeMs / 2 });

function targetAfter(text: string): number {
  const t = text.trimEnd();
  if (/[.?!…]["»”]?$/.test(t)) return PAUSE_MS.stop;
  if (/[,;:]["»”]?$/.test(t)) return PAUSE_MS.comma;
  return PAUSE_MS.other;
}

/** The cuts that bring every inner pause and the leading silence down to their targets. */
export function tightenCuts(report: AlignReport): Cut[] {
  const cuts: Cut[] = [];
  const first = report.words[0];
  if (first && first.startMs > LEADING_MS) {
    const removeMs = first.startMs - LEADING_MS;
    cuts.push({ atMs: removeMs / 2, removeMs });
  }
  const last = report.words.at(-1);
  // The alignment snapped the words to the merged pauses: a pause split by a click is cut once.
  for (const p of mergePauses(report.pauses)) {
    if (!first || !last || p.startMs < first.startMs || p.endMs > last.endMs) continue;
    // The word that ends where the pause starts, and the screen unit it closes, if any.
    const i = report.words.findIndex((w) => Math.abs(w.endMs - p.startMs) <= 60);
    if (i < 0 || i === report.words.length - 1) continue;
    const unit = report.screen.find((u) => u.words[1] === i);
    const target = targetAfter(unit?.text ?? report.words[i]!.word);
    const removeMs = Math.round(p.endMs - p.startMs - target);
    if (removeMs > 0) cuts.push({ atMs: Math.round((p.startMs + p.endMs) / 2), removeMs });
  }
  return cuts.sort((a, b) => a.atMs - b.atMs);
}

/** Raw time to tight time: everything removed before `ms` is taken off, then the tempo. */
export function tightMs(ms: number, cuts: readonly Cut[], tempo = 1): number {
  const removed = cuts.reduce((sum, c) => {
    const s = spanOf(c);
    return sum + Math.min(Math.max(ms - s.from, 0), c.removeMs);
  }, 0);
  return Math.round((ms - removed) / tempo);
}

/** Raw time to tight time, then `delayMs` later: the silence `cutVoice` puts before the voice. */
export function shiftByCuts(
  report: AlignReport,
  cuts: readonly Cut[],
  tempo = 1,
  delayMs = 0,
): AlignReport {
  const t = (ms: number) => tightMs(ms, cuts, tempo) + delayMs;
  const span = <T extends { startMs: number; endMs: number }>(x: T): T => ({
    ...x,
    startMs: t(x.startMs),
    endMs: t(x.endMs),
  });
  return {
    ...report,
    durationMs: t(report.durationMs),
    screen: report.screen.map(span),
    words: report.words.map(span),
    pauses: report.pauses.map(span).filter((p) => p.endMs > p.startMs),
  };
}

/**
 * Writes the voice without the cut spans (same sample rate, mono, 16 bit), then a speed-up
 * with the pitch kept when `tempo` is above 1, then `delayMs` of silence before it (an ad,
 * D-059). Without cuts, tempo and delay the file is copied.
 */
export function cutVoice(
  input: string,
  output: string,
  cuts: readonly Cut[],
  tempo = 1,
  delayMs = 0,
): { durationMs: number } {
  if (!Number.isFinite(tempo) || tempo < 1 || tempo > MAX_TEMPO) {
    throw new Error(`tempo ${tempo} outside 1 to ${MAX_TEMPO}: the voice was approved by ear`);
  }
  mkdirSync(path.dirname(output), { recursive: true });
  if (cuts.length === 0 && tempo === 1 && delayMs === 0) {
    copyFileSync(input, output);
    return { durationMs: wavInfo(output).durationMs };
  }
  const { sampleRate } = wavInfo(input);
  const s = (ms: number) => (Math.max(0, ms) / 1000).toFixed(3);
  const parts: string[] = [];
  const labels: string[] = [];
  let from = 0;
  [...cuts]
    .sort((a, b) => a.atMs - b.atMs)
    .forEach((c, i) => {
      const span = spanOf(c);
      parts.push(`[0:a]atrim=start=${s(from)}:end=${s(span.from)},asetpts=PTS-STARTPTS[k${i}]`);
      labels.push(`[k${i}]`);
      from = span.to;
    });
  parts.push(`[0:a]atrim=start=${s(from)},asetpts=PTS-STARTPTS[k${cuts.length}]`);
  labels.push(`[k${cuts.length}]`);
  const speed = tempo !== 1 ? `,atempo=${tempo}` : '';
  const delay = delayMs > 0 ? `,adelay=delays=${delayMs}:all=1` : '';
  const graph = `${parts.join(';')};${labels.join('')}concat=n=${labels.length}:v=0:a=1${speed}${delay}[out]`;
  const res = spawnSync(
    bin.ffmpeg,
    [
      '-v',
      'error',
      '-y',
      '-i',
      input,
      '-filter_complex',
      graph,
      '-map',
      '[out]',
      '-ac',
      '1',
      '-ar',
      String(sampleRate),
      '-c:a',
      'pcm_s16le',
      // No encoder tag: the same samples give the same file with any ffmpeg build, so the
      // fingerprints of lip sync, plans and render survive a re-align on another PC.
      '-fflags',
      '+bitexact',
      '-flags:a',
      '+bitexact',
      output,
    ],
    { encoding: 'utf8' },
  );
  if (res.status !== 0) throw new Error(`ffmpeg could not tighten ${input}: ${res.stderr}`);
  return { durationMs: wavInfo(output).durationMs };
}
