import {
  cutoutPalette,
  GLYPH_SAFETY,
  gridCrop,
  headlineWidth,
  LAYER_STEP,
  paper,
  wrapTitle,
  type CutoutPalette,
} from '@reelkit/brand';
import type { Box } from '@reelkit/brand';
import { AbsoluteFill, Freeze, useCurrentFrame } from 'remotion';
import {
  Cut,
  FROZEN,
  Layered,
  Mascot,
  Slide,
  Text,
  TitleLines,
  VerdictStamp,
} from '../../compositions/carousel/pieces';
import {
  baselineFor,
  bigColors,
  stampWidth,
  stepOf,
} from '../../compositions/carousel/kinds/shared';
import { Calendar } from '../../scenes/kit/Calendar';
import { Choice } from '../../scenes/kit/Choice';
import { Invoice } from '../../scenes/kit/Invoice';
import { Blob, Frond, StarBloom, WaveBand } from '../cutouts/motifs';
import { COVERS, type CoverContent } from './content';

/**
 * Cover lab (Phase 4 exploration): the five reels of the first batch as covers in three
 * directions of the cut-paper system, one still per frame (frame n = cover n + 1), frozen at
 * FROZEN so motifs and cards are fully grown. Title and subject stay inside the band that the
 * 3:4 profile grid keeps (gridCrop, y 240 to 1680).
 *   pnpm render:covers  ->  packages/video/out/lab/covers/<direction>/
 */
export const COVER_DIRECTIONS = ['manifesto', 'scena', 'mascotte'] as const;
export type CoverDirection = (typeof COVER_DIRECTIONS)[number];

export const COVER_LAB = { covers: COVERS.length, width: 1080, height: 1920 } as const;

const W = 1080;
const H = 1920;
/** Left margin of the text, as the reels' headline. */
const X = 80;
/** Top of the title: inside the grid band, clear of the Reels tab header. */
const TITLE_TOP = gridCrop.top + 70;

/** The title on its lines, with the highlighted part on the cut-paper label. */
const Title: React.FC<{ c: CoverContent; p: CutoutPalette; size: number; width: number }> = ({
  c,
  p,
  size,
  width,
}) => (
  <TitleLines
    lines={wrapTitle(c.title, size, width, c.highlight)}
    highlight={c.highlight}
    p={p}
    size={size}
    x={X}
    y={TITLE_TOP}
  />
);

const titleBottom = (c: CoverContent, size: number, width: number) =>
  TITLE_TOP + wrapTitle(c.title, size, width, c.highlight).length * size * 1.02;

/** Largest size at which a giant word fits `width` (layers included), capped. */
const fit = (text: string, width: number, cap: number) =>
  Math.min(cap, Math.floor(width / (headlineWidth(text, 1) * GLYPH_SAFETY + 2 * LAYER_STEP)));

/** Motifs around the edges, mostly outside the grid band so the tile stays clean. */
const Motifs: React.FC<{ p: CutoutPalette; id: string; seed: string; flip?: boolean }> = ({
  p,
  id,
  seed,
  flip,
}) => {
  const [a, b, c] = p.motifs;
  const band = [a, b, c].find((x) => x && x !== paper.white) ?? a!;
  return (
    <Cut id={`${id}m`} width={W} height={H}>
      <WaveBand
        f={FROZEN}
        x={-40}
        y={gridCrop.bottom + 60}
        width={W + 80}
        scallops={7}
        h={24}
        depth={H}
        color={band}
      />
      <StarBloom
        f={FROZEN}
        x={flip ? 120 : W - 120}
        y={gridCrop.top - 40}
        r={110}
        points={9}
        color={b ?? a!}
        seed={seed}
      />
      <Blob f={FROZEN} x={flip ? W + 30 : -30} y={140} r={150} color={c ?? a!} seed={seed} />
    </Cut>
  );
};

/** A: the carousel cover language, a giant word cut from stacked paper; the mascot small. */
const Manifesto: React.FC<{ c: CoverContent; p: CutoutPalette; id: string }> = ({ c, p, id }) => {
  const size = 128;
  const width = W - 2 * X;
  const top = titleBottom(c, size, width);
  const colors = bigColors(p);
  const big =
    typeof c.big === 'string'
      ? (() => {
          const s = fit(c.big, W - 2 * X, 560);
          const center = (top + 1460) / 2;
          return (
            <Layered
              id={`${id}big`}
              text={c.big}
              x={W / 2}
              y={baselineFor(center, s)}
              size={s}
              colors={colors}
              step={stepOf(s)}
              anchor="middle"
              rotate={-3}
            />
          );
        })()
      : (() => {
          const [a, b] = c.big;
          const s = Math.min(fit(a, W * 0.7, 290), fit(b, W * 0.7, 290));
          const second = bigColors(p, [colors[0]!]);
          const yA = top + 40 + 0.75 * s;
          const yB = yA + 0.98 * s;
          return (
            <>
              <Layered
                id={`${id}a`}
                text={a}
                x={X - 10}
                y={yA}
                size={s}
                colors={colors}
                step={stepOf(s)}
                rotate={-3}
              />
              <Text
                x={W * 0.7}
                y={yA - 0.2 * s}
                size={170}
                color={colors[1] ?? p.text}
                style={{ transform: 'rotate(-8deg)' }}
              >
                o
              </Text>
              <Layered
                id={`${id}b`}
                text={b}
                x={W - X + 10}
                y={yB}
                size={s}
                colors={second}
                step={stepOf(s)}
                anchor="end"
                rotate={-4}
              />
            </>
          );
        })();
  return (
    <>
      <Motifs p={p} id={id} seed={c.id} />
      <Title c={c} p={p} size={size} width={width} />
      {big}
      <Mascot
        id={`${id}mascot`}
        x={150}
        feet={gridCrop.bottom - 20}
        width={240}
        pose={c.mascot.pose === 'point' ? 'wave' : c.mascot.pose}
        p={p}
        eyes={c.mascot.eyes}
        hold={c.mascot.hold ? { right: c.mascot.hold } : undefined}
      />
    </>
  );
};

/** B: the hook's own scene card, big, with the mascot pointing at it: the reel's world. */
const Scena: React.FC<{ c: CoverContent; p: CutoutPalette; id: string }> = ({ c, p, id }) => {
  const size = 104;
  const width = W - 2 * X;
  const top = titleBottom(c, size, width) + 70;
  const box: Box = { x: 190, y: top, w: 700, h: c.scene.kind === 'calendar' ? 470 : 330 };
  const scene = { scene: c.scene, box, p, local: 60, exitIn: 999 } as const;
  return (
    <>
      <Motifs p={p} id={id} seed={c.id} flip />
      <Title c={c} p={p} size={size} width={width} />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: 'scale(1.3) rotate(-2deg)',
          transformOrigin: `${W / 2}px ${top}px`,
        }}
      >
        {c.scene.kind === 'invoice' && (
          <Invoice {...scene} scene={c.scene as Extract<typeof c.scene, { kind: 'invoice' }>} />
        )}
        {c.scene.kind === 'choice' && (
          <Choice {...scene} scene={c.scene as Extract<typeof c.scene, { kind: 'choice' }>} />
        )}
        {c.scene.kind === 'calendar' && (
          <Calendar
            {...scene}
            scene={c.scene as Extract<typeof c.scene, { kind: 'calendar' }>}
            year={2026}
          />
        )}
      </div>
      <Mascot
        id={`${id}mascot`}
        x={250}
        feet={gridCrop.bottom - 10}
        width={360}
        pose="point"
        p={p}
        eyes={c.mascot.eyes}
        gaze={{ x: 0.4, y: -0.8 }}
      />
      <VerdictStamp
        id={`${id}stamp`}
        x={760}
        y={gridCrop.bottom - 170}
        word={c.stamp.word}
        tone={c.stamp.tone}
        size={92}
        rotate={-8}
        paperBehind
      />
    </>
  );
};

/** C: the mascot as the subject, large, acting the topic; the title above it. */
const Mascotte: React.FC<{ c: CoverContent; p: CutoutPalette; id: string }> = ({ c, p, id }) => {
  const size = 132;
  const stampSize = c.stamp.word.length > 3 ? 80 : 100;
  const width = W - 2 * X;
  return (
    <>
      <Motifs p={p} id={id} seed={c.id} />
      <Title c={c} p={p} size={size} width={width} />
      <Mascot
        id={`${id}mascot`}
        x={W / 2 - 90}
        feet={gridCrop.bottom - 10}
        width={700}
        pose={c.mascot.pose}
        p={p}
        eyes={c.mascot.eyes}
        hold={c.mascot.hold ? { right: c.mascot.hold } : undefined}
        gaze={c.mascot.gaze}
      />
      <VerdictStamp
        id={`${id}stamp`}
        x={W - 60 - stampWidth(c.stamp.word, stampSize) / 2}
        y={titleBottom(c, size, width) + 150}
        word={c.stamp.word}
        tone={c.stamp.tone}
        size={stampSize}
        rotate={9}
        paperBehind
      />
    </>
  );
};

const DIRECTIONS: Record<
  CoverDirection,
  React.FC<{ c: CoverContent; p: CutoutPalette; id: string }>
> = {
  manifesto: Manifesto,
  scena: Scena,
  mascotte: Mascotte,
};

export const CoverLab: React.FC<{ direction: CoverDirection }> = ({ direction }) => {
  const index = useCurrentFrame();
  const c = COVERS[index] ?? COVERS[0]!;
  const p = cutoutPalette(c.palette);
  const D = DIRECTIONS[direction];
  const id = `cv${index}`;
  return (
    <AbsoluteFill>
      <Freeze frame={FROZEN}>
        <Slide bg={p.bg} id={id} width={W} height={H}>
          <D c={c} p={p} id={id} />
        </Slide>
      </Freeze>
    </AbsoluteFill>
  );
};
