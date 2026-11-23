import type { Scene } from '@reelkit/schema';
import { fontsOf } from '../../brand/fonts';
import { onTwos, pop } from '../../lab/cutouts/geometry';
import { card, PaperCard, type SceneProps } from './Card';

const body = fontsOf('brand').display;
const mono = fontsOf('brand').mono;
/** Frames between two lines popping in. */
const LINE_GAP = 8;

/** A phone notification (mail) or chat bubbles (chat) from a sender, line by line. */
export const Notification: React.FC<SceneProps<Extract<Scene, { kind: 'notification' }>>> = ({
  scene,
  box,
  p,
  local,
  exitIn,
}) => {
  const chat = scene.app === 'chat';
  const lineH = 58;
  const h = Math.min(box.h, 130 + scene.lines.length * lineH);
  return (
    <PaperCard
      id={`notif${box.y}`}
      box={box}
      local={local}
      exitIn={exitIn}
      inner={{ x: 0, y: 0, w: box.w, h }}
      tilt={1}
    >
      <div
        style={{
          position: 'absolute',
          left: 32,
          right: 32,
          top: 26,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: chat ? 32 : 16,
            background: p.pill,
            color: card.paper,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            ...body,
            fontSize: 34,
            fontWeight: 800,
          }}
        >
          {scene.sender.slice(0, 1).toUpperCase()}
        </div>
        <div style={{ ...body, fontWeight: 700, fontSize: 40, color: card.ink, flex: 1 }}>
          {scene.sender}
        </div>
        <div style={{ ...mono, fontSize: 26, color: card.pencil }}>{chat ? 'chat' : 'ora'}</div>
      </div>
      {scene.lines.map((line, i) => {
        const k = pop(onTwos(local), 6 + i * LINE_GAP, 8);
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: chat ? 32 : 114,
              top: 112 + i * lineH,
              ...body,
              fontSize: 36,
              lineHeight: 1.2,
              color: card.ink,
              opacity: Math.min(1, k * 1.5),
              transform: `translateY(${(1 - k) * 16}px)`,
              ...(chat
                ? {
                    background: p.bloom[1],
                    padding: '6px 18px',
                    borderRadius: 22,
                    maxWidth: box.w - 64,
                  }
                : { right: 32 }),
            }}
          >
            {line}
          </div>
        );
      })}
    </PaperCard>
  );
};
