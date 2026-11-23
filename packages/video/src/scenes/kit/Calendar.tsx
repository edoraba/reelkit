import { headlineFamily } from '@reelkit/brand';
import type { Scene } from '@reelkit/schema';
import { fontsOf } from '../../brand/fonts';
import { onTwos, ramp } from '../../lab/cutouts/geometry';
import { card, PaperCard, type SceneProps } from './Card';

const mono = fontsOf('brand').mono;
const body = fontsOf('brand').display;
const MONTHS = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];
const DAYS = ['L', 'M', 'M', 'G', 'V', 'S', 'D'];
/** Grid geometry: the header, then one row of days every ROW px. */
const HEADER = 96;
const ROW = 44;
const PAD = 24;

/** A month page; the day gets circled by hand and the label shows in the header. */
export const Calendar: React.FC<
  SceneProps<Extract<Scene, { kind: 'calendar' }>> & { year: number }
> = ({ scene, box, p, local, exitIn, year }) => {
  const month = Math.max(0, MONTHS.indexOf(scene.month.toLowerCase()));
  const first = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const w = Math.min(box.w, 680);
  const cell = (w - 2 * PAD) / 7;
  const rows = Math.ceil((first + days) / 7);
  const h = Math.min(box.h, HEADER + 30 + rows * ROW + 16);
  const circle = ramp(onTwos(local), 10, 10);
  const target = first + scene.day - 1;
  return (
    <PaperCard
      id={`cal${box.y}`}
      box={box}
      local={local}
      exitIn={exitIn}
      inner={{ x: (box.w - w) / 2, y: 0, w, h }}
      tilt={-2}
    >
      <div
        style={{
          position: 'absolute',
          left: PAD,
          right: PAD,
          top: 18,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 16,
        }}
      >
        <span
          style={{
            ...body,
            fontWeight: 800,
            fontSize: 40,
            color: card.ink,
            textTransform: 'capitalize',
          }}
        >
          {MONTHS[month]} <span style={{ ...mono, fontSize: 28, color: card.pencil }}>{year}</span>
        </span>
        <span style={{ ...body, fontWeight: 700, fontSize: 32, color: p.pill, opacity: circle }}>
          {scene.label}
        </span>
      </div>
      {DAYS.map((d, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: HEADER - 20,
            left: PAD + i * cell,
            width: cell,
            textAlign: 'center',
            ...mono,
            fontSize: 24,
            color: card.pencil,
          }}
        >
          {d}
        </div>
      ))}
      {Array.from({ length: days }, (_, d) => {
        const i = first + d;
        const hit = i === target;
        return (
          <div
            key={d}
            style={{
              position: 'absolute',
              left: PAD + (i % 7) * cell,
              top: HEADER + 16 + Math.floor(i / 7) * ROW,
              width: cell,
              textAlign: 'center',
              fontFamily: headlineFamily,
              fontWeight: 800,
              fontSize: 30,
              lineHeight: `${ROW - 8}px`,
              color: hit ? p.pill : card.ink,
            }}
          >
            {d + 1}
            {hit && (
              <svg
                width={cell + 16}
                height={ROW + 8}
                style={{ position: 'absolute', left: -8, top: -6, overflow: 'visible' }}
              >
                <ellipse
                  cx={(cell + 16) / 2}
                  cy={(ROW + 8) / 2 - 2}
                  rx={cell / 2 + 4}
                  ry={ROW / 2 + 2}
                  fill="none"
                  stroke={card.red}
                  strokeWidth={5}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - circle}
                  transform={`rotate(-8 ${(cell + 16) / 2} ${(ROW + 8) / 2})`}
                />
              </svg>
            )}
          </div>
        );
      })}
    </PaperCard>
  );
};
