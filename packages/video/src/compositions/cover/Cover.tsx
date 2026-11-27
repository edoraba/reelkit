import {
  coverLayout,
  coverTitleLines,
  cutoutPalette,
  gridCrop,
  paper,
  sceneBox,
  type CutoutPalette,
  type CutoutPaletteKey,
} from '@reelkit/brand';
import type { PostCover, Scene } from '@reelkit/schema';
import { AbsoluteFill, Freeze } from 'remotion';
import { Blob, StarBloom, WaveBand } from '../../lab/cutouts/motifs';
import { SceneCard } from '../../scenes/kit/SceneLayer';
import type { PoseName } from '../../mascot/poses';
import { stampWidth } from '../carousel/kinds/shared';
import { Cut, FROZEN, Mascot, Slide, TitleLines, VerdictStamp } from '../carousel/pieces';

/**
 * The cover of a reel in the Scena direction (spec docs/superpowers/specs/2026-11-27-reel-covers-
 * design.md, cover lab B): the hook palette, the cover title with its highlighted part on the
 * cut-paper label, the reel's own scene card fully entered and scaled up, the mascot pointing at
 * it, an optional stamp. Everything that carries meaning stays inside the band the 3:4 profile
 * grid keeps (gridCrop). Rendered as a still by `pnpm pipeline cover <id>`.
 */
export type CoverProps = {
  postId: string;
  /** The palette of the reel's first beat. */
  palette: CutoutPaletteKey;
  cover: PostCover;
  /** The card: a scene of the reel (never the product scene). */
  scene: Scene;
  /** Frames of a counter's roll, as the reel rolls it. */
  rollFrames: number;
  /** Year of the post, for a calendar card. */
  year: number;
};

const W = 1080;
const H = 1920;
/**
 * The card is drawn in the reel's own box for its kind (so its text breaks as in the reel), larger
 * and slightly turned: the invoice and the calendar stop at about 700 px inside it, the other
 * kinds take its whole 866 px width, so they grow less to stay inside the frame.
 */
const CARD_SCALE: Record<string, number> = { invoice: 1.3, calendar: 1.3 };
const CARD_SCALE_WIDE = 1.1;
const CARD_TILT = -2;
/** Frame of the card's own animation at which it is drawn: every kind has settled by then. */
const CARD_FRAME = 60;
/** Gap between the title and the top of the card. */
const CARD_GAP = 70;
/** Margin of the stamp from the right edge. */
const EDGE = 64;

const Motifs: React.FC<{ p: CutoutPalette; seed: string }> = ({ p, seed }) => {
  const [a, b, c] = p.motifs;
  // A band is a large piece of paper: never white (brand.md, no white background).
  const band = [a, b, c].find((x) => x && x !== paper.white) ?? a!;
  return (
    <Cut id="cvm" width={W} height={H}>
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
        x={120}
        y={gridCrop.top - 40}
        r={110}
        points={9}
        color={b ?? a!}
        seed={seed}
      />
      <Blob f={FROZEN} x={W + 30} y={140} r={150} color={c ?? a!} seed={seed} />
    </Cut>
  );
};

export const CoverComposition: React.FC<CoverProps> = ({
  postId,
  palette,
  cover,
  scene,
  rollFrames,
  year,
}) => {
  const p = cutoutPalette(palette);
  const lines = coverTitleLines(cover.title, cover.highlight);
  const titleBottom = coverLayout.titleTop + lines.length * coverLayout.titleSize * 1.02;
  const top = titleBottom + CARD_GAP;
  // The card's own box, as the reel sizes it for its kind, centered.
  const reel = sceneBox(scene.kind, 0);
  const box = { x: (W - reel.w) / 2, y: top, w: reel.w, h: reel.h };
  const scale = CARD_SCALE[scene.kind] ?? CARD_SCALE_WIDE;
  const stampSize = 92;
  return (
    <AbsoluteFill>
      <Freeze frame={FROZEN}>
        <Slide bg={p.bg} id="cv" width={W} height={H}>
          <Motifs p={p} seed={postId} />
          <TitleLines
            lines={lines}
            highlight={cover.highlight}
            p={p}
            size={coverLayout.titleSize}
            x={coverLayout.x}
            y={coverLayout.titleTop}
          />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `scale(${scale}) rotate(${CARD_TILT}deg)`,
              transformOrigin: `${W / 2}px ${top}px`,
            }}
          >
            <SceneCard
              scene={scene}
              box={box}
              p={p}
              duration={10_000}
              rollFrames={rollFrames}
              year={year}
              at={CARD_FRAME}
            />
          </div>
          <Mascot
            id="cvmascot"
            x={250}
            feet={gridCrop.bottom - 10}
            width={360}
            pose={(cover.mascot?.pose ?? 'point') satisfies PoseName}
            p={p}
            eyes={cover.mascot?.eyes ?? 'open'}
            gaze={{ x: 0.4, y: -0.8 }}
          />
          {cover.stamp && (
            <VerdictStamp
              id="cvstamp"
              x={Math.min(760, W - EDGE - stampWidth(cover.stamp.word, stampSize) / 2)}
              y={gridCrop.bottom - 170}
              word={cover.stamp.word}
              tone={cover.stamp.tone}
              size={stampSize}
              rotate={-8}
              paperBehind
            />
          )}
        </Slide>
      </Freeze>
    </AbsoluteFill>
  );
};
