import { appWindow, type CutoutPalette } from '@reelkit/brand';
import type { AppState } from '@reelkit/schema';
import { useCurrentFrame } from 'remotion';
import { CutoutStickerFilter } from '../lab/cutouts/paper';
import { cardMotion } from '../scenes/kit/Card';
import { AppShell, APP_SIZE, type AppPage } from './AppShell';
import { demoMonth } from './data';
import { List } from './screens/List';
import { Processing } from './screens/Processing';
import { Review } from './screens/Review';
import { Upload } from './screens/Upload';
import { Xml } from './screens/Xml';
import { c } from './ui';

/** One state of the app window, from its frame (relative to the window's start). */
export interface AppSegment {
  state: AppState;
  focus?: string;
  from: number;
  /** Upload: frame (from the segment start) when the PDFs land, after the mascot's toss. */
  dropAt?: number;
}

const BAR = 40;
const VIEW = { w: appWindow.w, h: appWindow.h - BAR };
/** The app at about 2x: body text 14 px becomes 28 px on the frame (D-038). */
const ZOOM = 2;
const OVERVIEW = Math.min(VIEW.w / APP_SIZE.w, VIEW.h / APP_SIZE.h);
/** Flight of the PDF the mascot tosses, ms: it lands as the files appear (D-038). */
export const TOSS_MS = 400;
/** Where the dropzone sits on the frame once the camera frames it: the view centre. */
export const APP_DROP_POINT = {
  x: appWindow.x + VIEW.w / 2,
  y: appWindow.y + BAR + VIEW.h / 2,
} as const;
const MOVE = 14;
const HOLD = 8;

const PAGE: Record<AppState, AppPage> = {
  upload: 'Elabora',
  processing: 'Elabora',
  review: 'Revisione',
  list: 'Fatture',
  xml: 'Fatture',
};

/** Where the camera looks, app CSS px, by state and focus. */
const FOCUS: Record<string, { x: number; y: number }> = {
  // Upload: the dropzone while the PDFs land, or the file rows with their checks.
  upload: { x: 560, y: 560 },
  'upload:dropzone': { x: 840, y: 460 },
  'upload:files': { x: 560, y: 560 },
  // Processing: the counter and the badges, on the right of the card.
  processing: { x: 1224, y: 330 },
  review: { x: 1224, y: 250 },
  'review:button': { x: 1224, y: 160 },
  'review:row': { x: 560, y: 360 },
  // List: amount, date, autofattura number and the SdI result.
  list: { x: 1080, y: 380 },
  'list:badge': { x: 1080, y: 380 },
  xml: { x: 520, y: 380 },
};

interface Cam {
  x: number;
  y: number;
  s: number;
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const overview: Cam = { x: APP_SIZE.w / 2, y: APP_SIZE.h / 2, s: OVERVIEW };

function target(seg: AppSegment): Cam {
  const f = FOCUS[`${seg.state}:${seg.focus ?? ''}`] ?? FOCUS[seg.state]!;
  // Keep the view inside the app.
  const hw = VIEW.w / ZOOM / 2;
  const hh = VIEW.h / ZOOM / 2;
  return {
    x: Math.min(APP_SIZE.w - hw, Math.max(hw, f.x)),
    y: Math.min(APP_SIZE.h - hh, Math.max(hh, f.y)),
    s: ZOOM,
  };
}

function camera(segments: AppSegment[], local: number): Cam {
  let from = overview;
  let cam = overview;
  segments.forEach((seg, i) => {
    if (local < seg.from) return;
    const start = seg.from + (i === 0 ? HOLD : 0);
    const k = ease(Math.min(1, Math.max(0, (local - start) / MOVE)));
    const to = target(seg);
    from = i === 0 ? overview : target(segments[i - 1]!);
    cam = {
      x: from.x + (to.x - from.x) * k,
      y: from.y + (to.y - from.y) * k,
      s: from.s + (to.s - from.s) * k,
    };
  });
  return cam;
}

/**
 * The Refattura app in a cut-paper window (D-038): the window enters once and stays across
 * consecutive app beats, the screens change with the app's own motion and a camera eases
 * from the overview to the region the voice talks about.
 */
export const AppScene: React.FC<{
  segments: AppSegment[];
  duration: number;
  p: CutoutPalette;
}> = ({ segments, duration, p: _p }) => {
  const frame = useCurrentFrame();
  const local = frame;
  const seg = [...segments].reverse().find((s) => local >= s.from) ?? segments[0]!;
  const segLocal = local - seg.from;
  const m = cardMotion(local, duration - local);
  const cam = camera(segments, local);
  const screen =
    seg.state === 'upload' ? (
      <Upload local={segLocal} dropAt={seg.dropAt ?? 10} />
    ) : seg.state === 'processing' ? (
      <Processing local={segLocal} />
    ) : seg.state === 'review' ? (
      <Review local={segLocal} />
    ) : seg.state === 'xml' ? (
      <Xml local={segLocal} />
    ) : (
      <List local={segLocal} />
    );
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
          <CutoutStickerFilter id="appWindow" frame={frame} border={8} />
        </defs>
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: -6,
          background: c.card,
          borderRadius: 22,
          filter: 'url(#appWindow)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 16,
          overflow: 'hidden',
          background: c.background,
        }}
      >
        <div
          style={{
            height: BAR,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '0 16px',
            background: c.card,
            borderBottom: `1px solid ${c.border}`,
          }}
        >
          {[c.danger, c.warning, c.success].map((color) => (
            <span
              key={color}
              style={{ width: 12, height: 12, borderRadius: 6, background: color, opacity: 0.8 }}
            />
          ))}
          <span
            style={{
              marginLeft: 12,
              padding: '4px 14px',
              borderRadius: 999,
              background: c.muted,
              fontFamily: "'Inter', sans-serif",
              fontSize: 16,
              color: c.mutedForeground,
            }}
          >
            {/* The app lives on refattura.it itself (Edoardo, 2026-11-23). */}
            refattura.it
          </span>
        </div>
        <div
          style={{
            position: 'absolute',
            top: BAR,
            left: 0,
            width: VIEW.w,
            height: VIEW.h,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              transformOrigin: '0 0',
              transform: `translate(${VIEW.w / 2 - cam.x * cam.s}px, ${VIEW.h / 2 - cam.y * cam.s}px) scale(${cam.s})`,
            }}
          >
            <AppShell
              page={PAGE[seg.state]}
              org={demoMonth.buyer.name}
              counters={{ Revisione: seg.state === 'review' ? 5 : 1 }}
            >
              {screen}
            </AppShell>
          </div>
        </div>
      </div>
    </div>
  );
};
