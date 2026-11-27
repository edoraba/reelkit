import { counterThumpFrames, headlineFamily } from '@reelkit/brand';
import type { Scene } from '@reelkit/schema';
import { fontsOf } from '../../brand/fonts';
import { onTwos, ramp } from '../../lab/cutouts/geometry';
import { card, itNumber, PaperCard, type SceneProps } from './Card';

const mono = fontsOf('brand').mono;

/** An amount or a share rolling to its value, with a thump when it lands. */
export const Counter: React.FC<
  SceneProps<Extract<Scene, { kind: 'counter' }>> & { rollFrames: number }
> = ({ scene, box, p, local, exitIn, rollFrames }) => {
  const from = scene.from ?? 0;
  const t = ramp(onTwos(local), 4, rollFrames);
  const value = from + (scene.to - from) * t;
  const decimals = scene.unit === '€' && !Number.isInteger(scene.to) ? 2 : 0;
  const landed = onTwos(local) - 4 - rollFrames;
  const thump =
    landed >= 0 && landed < counterThumpFrames
      ? 1 + 0.08 * Math.sin((landed / counterThumpFrames) * Math.PI)
      : 1;
  const text = `${itNumber(value, decimals)}${scene.unit === '%' ? '%' : ''}`;
  return (
    <PaperCard id={`counter${box.y}`} box={box} local={local} exitIn={exitIn}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        }}
      >
        {scene.label && (
          <div
            style={{
              ...mono,
              fontSize: 30,
              letterSpacing: '0.08em',
              color: card.pencil,
              textTransform: 'uppercase',
            }}
          >
            {scene.label}
          </div>
        )}
        <div
          style={{
            fontFamily: headlineFamily,
            fontWeight: 800,
            fontSize: 132,
            lineHeight: 1,
            color: p.tone === 'dark' ? p.bg : card.ink,
            transform: `scale(${thump})`,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {text}
          {scene.unit === '€' && <span style={{ fontSize: 96 }}> €</span>}
        </div>
      </div>
    </PaperCard>
  );
};
