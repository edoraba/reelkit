import { headlineFamily } from '@reelkit/brand';
import type { Scene } from '@reelkit/schema';
import { onTwos, pop, ramp } from '../../lab/cutouts/geometry';
import { card, PaperCard, type SceneProps } from './Card';

/** A common mistake struck through, the right version written above it. */
export const Strike: React.FC<SceneProps<Extract<Scene, { kind: 'strike' }>>> = ({
  scene,
  box,
  p,
  local,
  exitIn,
}) => {
  const l = onTwos(local);
  const line = ramp(l, 6, 8);
  const right = pop(l, 16, 8);
  return (
    <PaperCard id={`strike${box.y}`} box={box} local={local} exitIn={exitIn}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          padding: 28,
          textAlign: 'center',
        }}
      >
        <div
          style={{
            fontFamily: headlineFamily,
            fontWeight: 800,
            fontSize: 64,
            lineHeight: 1.1,
            color: p.pill,
            opacity: Math.min(1, right * 1.4),
            transform: `rotate(-3deg) scale(${0.7 + 0.3 * right})`,
          }}
        >
          {scene.right}
        </div>
        <div
          style={{
            position: 'relative',
            fontFamily: headlineFamily,
            fontWeight: 800,
            fontSize: 54,
            lineHeight: 1.1,
            color: card.pencil,
          }}
        >
          {scene.wrong}
          <svg
            width="100%"
            height="100%"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, overflow: 'visible' }}
          >
            {/* The line grows to its end point: dash offsets break with non-scaling
                strokes on a stretched viewBox (they left the word struck in pieces). */}
            <path
              d={`M -2 58 L ${-2 + 104 * line} ${58 - 14 * line}`}
              stroke={card.red}
              strokeWidth={6}
              vectorEffect="non-scaling-stroke"
              strokeLinecap="round"
              opacity={line > 0 ? 1 : 0}
              fill="none"
            />
          </svg>
        </div>
      </div>
    </PaperCard>
  );
};
