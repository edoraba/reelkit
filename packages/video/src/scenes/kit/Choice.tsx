import { headlineFamily, type Box } from '@reelkit/brand';
import type { Scene } from '@reelkit/schema';
import { fontsOf } from '../../brand/fonts';
import { onTwos, ramp } from '../../lab/cutouts/geometry';
import { card, PaperCard, type SceneProps } from './Card';

const body = fontsOf('brand').display;
/** Frame (since the scene entered) when the pick lifts. */
const PICK_AT = 18;

/** Two cards, A and B; the one the voice picks lifts, the other dims. */
export const Choice: React.FC<SceneProps<Extract<Scene, { kind: 'choice' }>>> = ({
  scene,
  box,
  p,
  local,
  exitIn,
}) => {
  const gap = 28;
  const w = (box.w - gap) / 2;
  const h = Math.min(box.h, 300);
  const k = scene.pick ? ramp(onTwos(local), PICK_AT, 8) : 0;
  const side = (letter: 'a' | 'b', text: string, x: number) => {
    const picked = scene.pick === letter;
    const inner: Box = { x, y: picked ? -24 * k : 0, w, h };
    return (
      <div style={{ opacity: scene.pick && !picked ? 1 - 0.45 * k : 1 }}>
        <PaperCard
          id={`choice${letter}${box.y}`}
          box={box}
          local={local - (letter === 'b' ? 4 : 0)}
          exitIn={exitIn}
          inner={inner}
          tilt={letter === 'a' ? -2 : 2}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              padding: 24,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 76,
                height: 76,
                borderRadius: 38,
                background: picked ? p.pill : card.ink,
                color: card.paper,
                fontFamily: headlineFamily,
                fontWeight: 800,
                fontSize: 48,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {letter.toUpperCase()}
            </div>
            <div
              style={{ ...body, fontWeight: 700, fontSize: 40, lineHeight: 1.15, color: card.ink }}
            >
              {text}
            </div>
          </div>
        </PaperCard>
      </div>
    );
  };
  return (
    <>
      {side('a', scene.a, 0)}
      {side('b', scene.b, w + gap)}
    </>
  );
};
