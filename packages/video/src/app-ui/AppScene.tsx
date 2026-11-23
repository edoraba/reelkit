import { appWindow, type CutoutPalette } from '@reelkit/brand';
import { SCALE } from './canvas';
import type { AppState } from '@reelkit/schema';
import { useCurrentFrame } from 'remotion';
import { CutoutStickerFilter } from '../lab/cutouts/paper';
import { onTwos, pop } from '../lab/cutouts/geometry';
import { cardMotion } from '../scenes/kit/Card';
import { List } from './screens/List';
import { Processing } from './screens/Processing';
import { Review } from './screens/Review';
import { DROPZONE_CENTRE, Upload } from './screens/Upload';
import { Xml } from './screens/Xml';
import { c } from './ui';

/** One state of the product scene, from its frame (relative to the scene's start). */
export interface AppSegment {
  state: AppState;
  focus?: string;
  from: number;
  /** Upload: frame (from the segment start) when the PDFs land, after the mascot's toss. */
  dropAt?: number;
}

/**
 * The product scene (D-038, redrawn on Edoardo's call): not the desktop app cropped by a
 * camera, but cards drawn for the vertical frame with the app's own look (tokens, components,
 * labels), one composition per state (canvas.ts for the geometry).
 */
export { CANVAS, SCALE } from './canvas';
/** Flight of the PDF the mascot tosses, ms: it lands as the files appear. */
export const TOSS_MS = 400;
/** Where the dropzone of the upload card sits on the frame: the PDF flies there. */
export const APP_DROP_POINT = {
  x: appWindow.x + DROPZONE_CENTRE.x * SCALE,
  y: appWindow.y + DROPZONE_CENTRE.y * SCALE,
} as const;

/** Frames for a state's card to slide in over the previous one. */
const SWAP = 8;

const Screen: React.FC<{ seg: AppSegment; local: number }> = ({ seg, local }) => {
  switch (seg.state) {
    case 'upload':
      return <Upload local={local} dropAt={seg.dropAt ?? 10} />;
    case 'processing':
      return <Processing local={local} />;
    case 'review':
      return <Review local={local} />;
    case 'xml':
      return <Xml local={local} />;
    default:
      return <List local={local} />;
  }
};

/**
 * The product scene: the sheet enters once and stays across consecutive app beats; every
 * state slides its card in on top of the previous one, as the app moves between pages.
 */
export const AppScene: React.FC<{
  segments: AppSegment[];
  duration: number;
  p: CutoutPalette;
}> = ({ segments, duration }) => {
  const frame = useCurrentFrame();
  let index = 0;
  segments.forEach((s, i) => {
    if (frame >= s.from) index = i;
  });
  const seg = segments[index]!;
  const prev = index > 0 ? segments[index - 1] : undefined;
  const local = frame - seg.from;
  const m = cardMotion(frame, duration - frame);
  const k = prev ? pop(onTwos(local), 0, SWAP) : 1;
  return (
    <div
      style={{
        position: 'absolute',
        left: appWindow.x,
        top: appWindow.y,
        width: appWindow.w,
        height: appWindow.h,
        transform: `scale(${m.scale}) rotate(${m.rotate - 1}deg)`,
        opacity: m.opacity,
      }}
    >
      <svg width={0} height={0} style={{ position: 'absolute' }}>
        <defs>
          <CutoutStickerFilter id="appSheet" frame={frame} border={8} />
        </defs>
      </svg>
      {/* The paper sheet the app cards sit on: it gives them the sticker border of the reel. */}
      <div
        style={{
          position: 'absolute',
          inset: -10,
          borderRadius: 24,
          background: c.card,
          filter: 'url(#appSheet)',
        }}
      />
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 16 }}>
        {prev && k < 1 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `scale(${SCALE})`,
              transformOrigin: '0 0',
              opacity: 1 - k,
            }}
          >
            <Screen seg={prev} local={frame - prev.from} />
          </div>
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translateY(${(1 - k) * 60}px) scale(${SCALE})`,
            transformOrigin: '0 0',
            opacity: Math.min(1, k * 1.4),
          }}
        >
          <Screen seg={seg} local={local} />
        </div>
      </div>
    </div>
  );
};
