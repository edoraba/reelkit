import { headlineReadAheadMs, transitionTiming } from '@reelkit/brand';
import type { MascotPlan, ReelTimeline } from '@reelkit/schema';

/** Frames per second of the reels (formats.reel). */
export const FPS = 30;
export const toFrame = (ms: number) => Math.round((ms / 1000) * FPS);

/**
 * Frame where each paper transition starts, by the beat it brings in (Reel.tsx `scenesOf`): at
 * every palette change after the first, `lead` frames before its first word.
 */
function transitionStarts(t: ReelTimeline, plan: MascotPlan | undefined): Map<string, number> {
  const starts = new Map<string, number>();
  let scenes = 0;
  t.beats.forEach((b, i) => {
    if (i > 0 && b.palette === t.beats[i - 1]!.palette) return;
    if (scenes > 0) {
      const planned = plan?.transitions.find((x) => x.beat === b.id);
      const kind = planned ? planned.kind : scenes % 2 === 1 ? 'bloom' : 'cut';
      starts.set(b.id, Math.max(0, toFrame(b.startMs) - transitionTiming[kind].lead));
    }
    scenes++;
  });
  return starts;
}

/**
 * Frame where the scene card of a beat starts to leave (SceneLayer.tsx): at its end, or at the
 * first paper transition or closing after it enters, whichever comes first; it is fully drawn
 * until `cardExitFrames` before that.
 */
export function cardLeaveFrame(
  t: ReelTimeline,
  plan: MascotPlan | undefined,
  beat: string,
): number | undefined {
  const s = t.beats.find((b) => b.id === beat)?.scene;
  if (!s) return undefined;
  const from = toFrame(s.atMs);
  const cuts = [
    ...transitionStarts(t, plan).values(),
    ...(t.outro ? [toFrame(t.outro.startMs)] : []),
  ];
  return Math.min(toFrame(s.untilMs), ...cuts.filter((c) => c > from));
}

/**
 * When every headline is on screen, as the Reel composition draws it (Reel.tsx: `scenesOf` and
 * `headlines`): from 3 frames before its first word to 3 frames before the next beat, or to
 * the start of the next paper transition, or to the closing. `holdMs` is how long it stays
 * complete after its last word appears: words lead the voice by `headlineReadAheadMs`, never
 * before 3 frames into the headline (D-045), and the hook's words come every 3 frames.
 */
export function headlineTimes(
  t: ReelTimeline,
  plan: MascotPlan | undefined,
): Array<{
  id: string;
  shownMs: number;
  holdMs: number;
  /** When its last word is on screen, ms from the start of the reel. */
  completeMs: number;
  /** When it leaves, ms from the start of the reel. */
  endMs: number;
  text: string;
  app: boolean;
}> {
  const sceneFrom = transitionStarts(t, plan);
  const outro = t.outro ? toFrame(t.outro.startMs) : toFrame(t.durationMs);
  return t.beats.map((b, i) => {
    const next = t.beats[i + 1];
    const from = toFrame(b.startMs) - 3;
    const to = next ? (sceneFrom.get(next.id) ?? toFrame(next.startMs) - 3) : outro;
    const n = b.units.length;
    const ahead = toFrame(b.units[n - 1]!.startMs - headlineReadAheadMs) - from;
    const shownLast = from + Math.max(3, i === 0 ? Math.min(ahead, 3 + 3 * (n - 1)) : ahead);
    return {
      id: b.id,
      shownMs: ((to - from) * 1000) / FPS,
      holdMs: ((to - shownLast) * 1000) / FPS,
      completeMs: (shownLast * 1000) / FPS,
      endMs: (to * 1000) / FPS,
      text: b.units.map((u) => u.text).join(' '),
      app: b.scene?.kind === 'app',
    };
  });
}
