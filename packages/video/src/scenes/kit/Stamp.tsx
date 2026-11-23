import type { Scene } from '@reelkit/schema';
import { fontsOf } from '../../brand/fonts';
import { onTwos, pop } from '../../lab/cutouts/geometry';
import { cardMotion, card, type SceneProps } from './Card';

const body = fontsOf('brand').display;
const TONE = {
  SANZIONE: card.red,
  SCADUTA: card.amber,
  OK: card.green,
  INVIATA: card.green,
} as const;

/** A rubber stamp slamming on the scene: big word in a frame, tilted, ink a little uneven. */
export const Stamp: React.FC<SceneProps<Extract<Scene, { kind: 'stamp' }>>> = ({
  scene,
  box,
  local,
  exitIn,
}) => {
  const l = onTwos(local);
  const slam = pop(l, 0, 6);
  const m = cardMotion(local, exitIn);
  const color = TONE[scene.word];
  return (
    <div
      style={{
        position: 'absolute',
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: m.opacity,
      }}
    >
      <div
        style={{
          transform: `scale(${1.7 - 0.7 * slam}) rotate(-9deg)`,
          border: `12px solid ${color}`,
          borderRadius: 26,
          padding: '10px 40px',
          ...body,
          fontWeight: 800,
          fontSize: 118,
          letterSpacing: '0.04em',
          color,
          background: card.paper,
          boxShadow: `0 0 0 8px ${card.paper}`,
        }}
      >
        {scene.word}
      </div>
    </div>
  );
};
