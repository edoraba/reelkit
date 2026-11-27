import { cardBoxFor, type Box, type CutoutPalette } from '@reelkit/brand';
import { sceneSpans, type Scene, type TimelineBeat } from '@reelkit/schema';
import { Sequence, useCurrentFrame } from 'remotion';
import { Calendar } from './Calendar';
import { Choice } from './Choice';
import { Counter } from './Counter';
import { Invoice } from './Invoice';
import { Notification } from './Notification';
import { Stamp } from './Stamp';
import { Strike } from './Strike';
import { AppScene, TOSS_MS, type AppSegment } from '../../app-ui/AppScene';

/** The words of a beat as its headline shows them. */
const textOf = (beat: TimelineBeat): string => beat.units.map((u) => u.text).join(' ');

/**
 * Every scene with the beats it covers (`sceneSpans`) and its box, under the lowest compact
 * headline of those beats (`cardBoxFor`, shared with the planner and the check, D-038).
 */
export function sceneCoverage(
  beats: TimelineBeat[],
): Array<{ owner: number; last: number; box: Box }> {
  return sceneSpans(beats).map(({ owner, last }) => ({
    owner,
    last,
    box: cardBoxFor(beats[owner]!.scene!.kind, beats.slice(owner, last + 1).map(textOf)),
  }));
}
/**
 * Consecutive product-scene beats share one app window (D-038): each group runs from the
 * first scene's entry to the last one's end, with one segment per state.
 */
export function appGroups(beats: TimelineBeat[]): Array<{
  owner: number;
  fromMs: number;
  untilMs: number;
  segments: Array<{ state: AppSegment['state']; focus?: string; atMs: number }>;
}> {
  const groups: ReturnType<typeof appGroups> = [];
  let lastIndex = -2;
  for (const { owner, last } of sceneSpans(beats)) {
    const s = beats[owner]!.scene!;
    if (s.kind !== 'app') {
      lastIndex = -2;
      continue;
    }
    const seg = { state: s.state, ...(s.focus ? { focus: s.focus } : {}), atMs: s.atMs };
    const g = groups.at(-1);
    if (g && owner === lastIndex + 1) {
      g.segments.push(seg);
      g.untilMs = s.untilMs;
    } else groups.push({ owner, fromMs: s.atMs, untilMs: s.untilMs, segments: [seg] });
    lastIndex = last;
  }
  return groups;
}
/**
 * One scene card by its kind, its local frame from the Sequence around it or `at`. Exported for
 * the reel cover, which draws the reel's own card fully entered (spec 2026-11-27 covers): a still
 * has no timeline to freeze, so it passes the frame (a Freeze in a Still left the card at frame
 * 0, fully transparent). The product scene has its own layer and draws nothing here.
 */
export const SceneCard: React.FC<{
  scene: Scene;
  box: Box;
  p: CutoutPalette;
  duration: number;
  rollFrames: number;
  year: number;
  /** Frame of the card's own animation, instead of the current frame. */
  at?: number;
}> = ({ scene, box, p, duration, rollFrames, year, at }) => {
  const frame = useCurrentFrame();
  const local = at ?? frame;
  const props = {
    box,
    p,
    local,
    exitIn: duration - local,
  };
  switch (scene.kind) {
    case 'counter':
      return <Counter scene={scene} rollFrames={rollFrames} {...props} />;
    case 'notification':
      return <Notification scene={scene} {...props} />;
    case 'choice':
      return <Choice scene={scene} {...props} />;
    case 'calendar':
      return <Calendar scene={scene} year={year} {...props} />;
    case 'stamp':
      return <Stamp scene={scene} {...props} />;
    case 'strike':
      return <Strike scene={scene} {...props} />;
    case 'invoice':
      return <Invoice scene={scene} {...props} />;
    default:
      // The product scene has its own layer (D-038, block 3).
      return null;
  }
};

/**
 * Every explainer scene of the reel, each on screen from its word to its end (D-038). Drawn
 * above the paper and the front motifs, under the headlines.
 */
export const SceneLayer: React.FC<{
  beats: TimelineBeat[];
  palette: (key: string) => CutoutPalette;
  toFrame: (ms: number) => number;
  /** Year of the post, for the calendar. */
  year: number;
  /** When the mascot tosses a PDF into the app (upload gags, ms). */
  uploads?: number[];
  /** Frames where a paper transition (or the closing) starts: a card leaves before it. */
  cuts?: number[];
}> = ({ beats, palette, toFrame, year, uploads = [], cuts = [] }) => {
  const leaveBy = (from: number, until: number) => Math.min(until, ...cuts.filter((c) => c > from));
  return (
    <>
      {sceneCoverage(beats).map(({ owner, box }) => {
        const b = beats[owner]!;
        const s = b.scene!;
        if (s.kind === 'app') return null;
        const from = toFrame(s.atMs);
        const duration = Math.max(1, leaveBy(from, toFrame(s.untilMs)) - from);
        const rollFrames = Math.max(12, Math.min(45, toFrame(b.endMs) - from - 4));
        return (
          <Sequence key={b.id} from={from} durationInFrames={duration}>
            <SceneCard
              scene={s}
              box={box}
              p={palette(b.palette)}
              duration={duration}
              rollFrames={rollFrames}
              year={year}
            />
          </Sequence>
        );
      })}
      {appGroups(beats).map((g) => {
        const from = toFrame(g.fromMs);
        const duration = Math.max(1, leaveBy(from, toFrame(g.untilMs)) - from);
        const segments: AppSegment[] = g.segments.map((s, i) => {
          // The PDFs land when the mascot's toss reaches the dropzone (D-038).
          const next = g.segments[i + 1]?.atMs ?? Infinity;
          const toss = uploads.find((u) => u >= s.atMs - 1000 && u < next);
          return {
            state: s.state,
            ...(s.focus ? { focus: s.focus } : {}),
            from: toFrame(s.atMs) - from,
            ...(s.state === 'upload' && toss !== undefined
              ? { dropAt: Math.max(0, toFrame(toss + TOSS_MS) - toFrame(s.atMs)) }
              : {}),
          };
        });
        return (
          <Sequence key={`app${g.owner}`} from={from} durationInFrames={duration}>
            <AppScene
              segments={segments}
              duration={duration}
              p={palette(beats[g.owner]!.palette)}
            />
          </Sequence>
        );
      })}
    </>
  );
};
