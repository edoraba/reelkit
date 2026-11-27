import { cardExitFrames, refattura, type Box, type CutoutPalette } from '@reelkit/brand';
import { useCurrentFrame } from 'remotion';
import { CutoutStickerFilter } from '../../lab/cutouts/paper';
import { onTwos, pop } from '../../lab/cutouts/geometry';

/**
 * What every explainer scene gets (D-038): its box in the frame, the palette of its beat, the
 * frames since it entered and the frames left before it leaves.
 */
export interface SceneProps<T> {
  scene: T;
  box: Box;
  p: CutoutPalette;
  local: number;
  exitIn: number;
}

/** Card colors: a white sheet with graphite text, as the paper pieces of the reel. */
export const card = {
  paper: refattura.sheetWhite,
  ink: refattura.graphite,
  pencil: refattura.pencil,
  green: refattura.stampGreen,
  amber: refattura.stampAmber,
  red: refattura.stampRed,
  blue: refattura.inkBlue,
} as const;

const ENTER = 8;
const EXIT = cardExitFrames;

/** Enter and exit of a card on twos: a pop in with a small tilt, a quick shrink out. */
export function cardMotion(
  local: number,
  exitIn: number,
): { scale: number; rotate: number; opacity: number } {
  const l = onTwos(local);
  const k = pop(l, 0, ENTER);
  const out = Math.min(1, Math.max(0, onTwos(exitIn) / EXIT));
  return {
    scale: (0.6 + 0.4 * k) * (0.8 + 0.2 * out),
    rotate: (1 - k) * -6,
    opacity: Math.min(1, l / 2) * out,
  };
}

/**
 * A white paper card with the sticker border and boiling edge on its sheet only: the text on
 * top stays crisp to be read on a phone.
 */
export const PaperCard: React.FC<{
  id: string;
  box: Box;
  local: number;
  exitIn: number;
  /** Card rectangle inside the box, default the whole box. */
  inner?: Box;
  tilt?: number;
  children: React.ReactNode;
}> = ({ id, box, local, exitIn, inner, tilt = -1.5, children }) => {
  const frame = useCurrentFrame();
  const m = cardMotion(local, exitIn);
  const r = inner ?? { x: 0, y: 0, w: box.w, h: box.h };
  return (
    <div
      style={{
        position: 'absolute',
        left: box.x + r.x,
        top: box.y + r.y,
        width: r.w,
        height: r.h,
        transform: `scale(${m.scale}) rotate(${m.rotate + tilt}deg)`,
        opacity: m.opacity,
      }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <CutoutStickerFilter id={id} frame={frame} border={8} />
        </defs>
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: card.paper,
          borderRadius: 18,
          filter: `url(#${id})`,
        }}
      />
      <div style={{ position: 'absolute', inset: 0 }}>{children}</div>
    </div>
  );
};

/** Italian number format: 1.240,00 for euro, plain for the rest. */
export function itNumber(value: number, decimals: number): string {
  return value.toLocaleString('it-IT', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
