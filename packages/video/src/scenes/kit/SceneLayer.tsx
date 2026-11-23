import {
  compactHeadline,
  compactHeadlineBottom,
  estimateLines,
  sceneBox,
  type Box,
  type CutoutPalette,
} from '@reelkit/brand';
import { sceneSpans, type TimelineBeat } from '@reelkit/schema';
import { Sequence, useCurrentFrame } from 'remotion';
import { Calendar } from './Calendar';
import { Choice } from './Choice';
import { Counter } from './Counter';
import { Invoice } from './Invoice';
import { Notification } from './Notification';
import { Stamp } from './Stamp';
import { Strike } from './Strike';

type Timed = NonNullable<TimelineBeat['scene']>;

/** Bottom of the compact headline of a beat (the card goes under it). */
export function compactBottomOf(beat: TimelineBeat): number {
  const text = beat.units.map((u) => u.text).join(' ');
  return compactHeadlineBottom(estimateLines(text, compactHeadline.charWidth));
}

/**
 * Every scene with the beats it covers (`sceneSpans`) and its box, under the lowest compact
 * headline of those beats (D-038).
 */
export function sceneCoverage(
  beats: TimelineBeat[],
): Array<{ owner: number; last: number; box: Box }> {
  return sceneSpans(beats).map(({ owner, last }) => {
    const bottom = Math.max(...beats.slice(owner, last + 1).map(compactBottomOf));
    return { owner, last, box: sceneBox(beats[owner]!.scene!.kind, bottom) };
  });
}
const One: React.FC<{
  scene: Timed;
  box: Box;
  p: CutoutPalette;
  duration: number;
  rollFrames: number;
  year: number;
}> = ({ scene, box, p, duration, rollFrames, year }) => {
  const local = useCurrentFrame();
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
}> = ({ beats, palette, toFrame, year }) => (
  <>
    {sceneCoverage(beats).map(({ owner, box }) => {
      const b = beats[owner]!;
      const s = b.scene!;
      if (s.kind === 'app') return null;
      const from = toFrame(s.atMs);
      const duration = Math.max(1, toFrame(s.untilMs) - from);
      const rollFrames = Math.max(12, Math.min(45, toFrame(b.endMs) - from - 4));
      return (
        <Sequence key={b.id} from={from} durationInFrames={duration}>
          <One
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
  </>
);
