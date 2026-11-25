import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { transitionTiming } from '@reelkit/brand';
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
  /** Middle of the removed span (or where silence goes in), raw voice time. */
  atMs: number;
  /** Silence removed; negative: silence inserted (a breath at the end of a beat, D-041). */
  removeMs: number;
}

/** Target pause by the punctuation before it (Global Constraints of the retention plan). */
const PAUSE_MS = { stop: 180, comma: 120, other: 100 } as const;
const LEADING_MS = 100;
/** Most a speed-up may change the approved voice. */
export const MAX_TEMPO = 1.1;

/**
 * A headline stays complete on screen at least this long after its last word appears, before
 * the next one replaces it (Edoardo, 2026-11-25: the sentence changed before he could finish
 * reading it). The pause at the end of every beat is sized for it.
 */
export const HEADLINE_HOLD_MS = 800;
/** A headline leaves 3 frames before the next beat (Reel.tsx). */
const HEADLINE_EXIT_MS = 100;
/** Before a palette change it leaves when the transition starts: the longest lead, a cut. */
const TRANSITION_LEAD_MS = Math.round((transitionTiming.cut.lead * 1000) / 30);

/** The last word of each beat but the last, and whether the next beat changes palette. */
export type BeatEnds = ReadonlyMap<number, { paletteChange: boolean }>;

const spanOf = (c: Cut) => ({ from: c.atMs - c.removeMs / 2, to: c.atMs + c.removeMs / 2 });

function targetAfter(text: string): number {
  const t = text.trimEnd();
  if (/[.?!…]["»”]?$/.test(t)) return PAUSE_MS.stop;
  if (/[,;:]["»”]?$/.test(t)) return PAUSE_MS.comma;
  return PAUSE_MS.other;
}

/**
 * The pause after the last word of a beat: long enough for its headline to stay complete
 * HEADLINE_HOLD_MS, never shorter than the punctuation target (D-041). With a speed-up the
 * pause is shortened by the tempo too, so it is sized in tight time.
 */
function beatEndTarget(
  wordMs: number,
  paletteChange: boolean,
  base: number,
  tempo: number,
): number {
  const exit = paletteChange ? TRANSITION_LEAD_MS : HEADLINE_EXIT_MS;
  return Math.max(base, Math.ceil((HEADLINE_HOLD_MS + exit) * tempo - wordMs));
}

/**
 * The cuts that bring every pause inside a beat and the leading silence down to their targets,
 * and the pause at the end of every beat to its breath (D-041): shortened when longer, silence
 * inserted in its middle when shorter, or between the two words when the voice ran on.
 */
export function tightenCuts(report: AlignReport, beatEnds: BeatEnds = new Map(), tempo = 1): Cut[] {
  const cuts: Cut[] = [];
  const first = report.words[0];
  if (first && first.startMs > LEADING_MS) {
    const removeMs = first.startMs - LEADING_MS;
    cuts.push({ atMs: removeMs / 2, removeMs });
  }
  const last = report.words.at(-1);
  const seen = new Set<number>();
  // The alignment snapped the words to the merged pauses: a pause split by a click is cut once.
  for (const p of mergePauses(report.pauses)) {
    if (!first || !last || p.startMs < first.startMs || p.endMs > last.endMs) continue;
    // The word that ends where the pause starts, and the screen unit it closes, if any.
    const i = report.words.findIndex((w) => Math.abs(w.endMs - p.startMs) <= 60);
    if (i < 0 || i === report.words.length - 1) continue;
    seen.add(i);
    const unit = report.screen.find((u) => u.words[1] === i);
    const word = report.words[i]!;
    const base = targetAfter(unit?.text ?? word.word);
    const end = beatEnds.get(i);
    const target = end
      ? beatEndTarget(word.endMs - word.startMs, end.paletteChange, base, tempo)
      : base;
    const removeMs = Math.round(p.endMs - p.startMs - target);
    if (removeMs !== 0 && (removeMs > 0 || end)) {
      cuts.push({ atMs: Math.round((p.startMs + p.endMs) / 2), removeMs });
    }
  }
  // Beats whose last word runs into the next with no measured pause: the breath goes between.
  for (const [i, end] of beatEnds) {
    const word = report.words[i];
    const next = report.words[i + 1];
    if (seen.has(i) || !word || !next) continue;
    const gap = Math.max(0, next.startMs - word.endMs);
    const target = beatEndTarget(
      word.endMs - word.startMs,
      end.paletteChange,
      PAUSE_MS.stop,
      tempo,
    );
    if (target > gap) {
      cuts.push({ atMs: Math.round((word.endMs + next.startMs) / 2), removeMs: gap - target });
    }
  }
  return cuts.sort((a, b) => a.atMs - b.atMs);
}

/**
 * Raw time to tight time: everything removed before `ms` is taken off, silence inserted
 * before it is added, then the tempo. Where two words touch and silence goes in between, the
 * end of the first stays and the start of the second moves after the silence (`isStart`).
 */
export function tightMs(ms: number, cuts: readonly Cut[], tempo = 1, isStart = false): number {
  const removed = cuts.reduce((sum, c) => {
    if (c.removeMs < 0) return sum + (ms > c.atMs || (isStart && ms === c.atMs) ? c.removeMs : 0);
    const s = spanOf(c);
    return sum + Math.min(Math.max(ms - s.from, 0), c.removeMs);
  }, 0);
  return Math.round((ms - removed) / tempo);
}

export function shiftByCuts(report: AlignReport, cuts: readonly Cut[], tempo = 1): AlignReport {
  const t = (ms: number) => tightMs(ms, cuts, tempo);
  const span = <T extends { startMs: number; endMs: number }>(x: T): T => ({
    ...x,
    startMs: tightMs(x.startMs, cuts, tempo, true),
    endMs: t(x.endMs),
  });
  const pauses = report.pauses.map(span).filter((p) => p.endMs > p.startMs);
  // Silence inserted where the voice had no pause is a pause too (closed mouth, no SFX).
  for (const c of cuts.filter((x) => x.removeMs < 0)) {
    const at = t(c.atMs);
    if (!pauses.some((p) => p.startMs <= at && p.endMs >= at)) {
      pauses.push({ startMs: at, endMs: Math.round(at - c.removeMs / tempo) });
    }
  }
  return {
    ...report,
    durationMs: t(report.durationMs),
    screen: report.screen.map(span),
    words: report.words.map(span),
    pauses: pauses.sort((a, b) => a.startMs - b.startMs),
  };
}

/**
 * Writes the voice without the cut spans (same sample rate, mono, 16 bit), then a speed-up
 * with the pitch kept when `tempo` is above 1. Without cuts and tempo the file is copied.
 */
export function cutVoice(
  input: string,
  output: string,
  cuts: readonly Cut[],
  tempo = 1,
): { durationMs: number } {
  if (!Number.isFinite(tempo) || tempo < 1 || tempo > MAX_TEMPO) {
    throw new Error(`tempo ${tempo} outside 1 to ${MAX_TEMPO}: the voice was approved by ear`);
  }
  mkdirSync(path.dirname(output), { recursive: true });
  if (cuts.length === 0 && tempo === 1) {
    copyFileSync(input, output);
    return { durationMs: wavInfo(output).durationMs };
  }
  const { sampleRate } = wavInfo(input);
  const s = (ms: number) => (Math.max(0, ms) / 1000).toFixed(3);
  const fmt = `aformat=sample_fmts=s16:sample_rates=${sampleRate}:channel_layouts=mono`;
  // 8 ms fades around inserted silence: where the voice ran on, a hard stop would click.
  const FADE = 0.008;
  const parts: string[] = [];
  const labels: string[] = [];
  let from = 0;
  let fadeIn = false;
  [...cuts]
    .sort((a, b) => a.atMs - b.atMs)
    .forEach((c, i) => {
      // Removal: keep up to the span, skip it. Insertion: keep up to the point, add silence.
      const until = c.removeMs < 0 ? c.atMs : spanOf(c).from;
      const fades = [
        ...(fadeIn ? [`afade=t=in:d=${FADE}`] : []),
        ...(c.removeMs < 0
          ? [`afade=t=out:st=${Math.max(0, (until - from) / 1000 - FADE).toFixed(3)}:d=${FADE}`]
          : []),
      ];
      parts.push(
        `[0:a]atrim=start=${s(from)}:end=${s(until)},asetpts=PTS-STARTPTS,${[...fades, fmt].join(',')}[k${i}]`,
      );
      labels.push(`[k${i}]`);
      if (c.removeMs < 0) {
        parts.push(`aevalsrc=0:s=${sampleRate}:d=${s(-c.removeMs)},${fmt}[z${i}]`);
        labels.push(`[z${i}]`);
        from = c.atMs;
      } else from = spanOf(c).to;
      fadeIn = c.removeMs < 0;
    });
  parts.push(
    `[0:a]atrim=start=${s(from)},asetpts=PTS-STARTPTS,${[...(fadeIn ? [`afade=t=in:d=${FADE}`] : []), fmt].join(',')}[k${cuts.length}]`,
  );
  labels.push(`[k${cuts.length}]`);
  const speed = tempo !== 1 ? `,atempo=${tempo}` : '';
  const graph = `${parts.join(';')};${labels.join('')}concat=n=${labels.length}:v=0:a=1${speed}[out]`;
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
