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

/** A month page; the day gets circled by hand, the label under it. */
export const Calendar: React.FC<
  SceneProps<Extract<Scene, { kind: 'calendar' }>> & { year: number }
> = ({ scene, box, p, local, exitIn, year }) => {
  const month = Math.max(0, MONTHS.indexOf(scene.month.toLowerCase()));
  const first = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const w = Math.min(box.w, 640);
  const cell = (w - 48) / 7;
  const rows = Math.ceil((first + days) / 7);
  const h = Math.min(box.h, 96 + rows * (cell * 0.62) + 70);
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
          left: 24,
          right: 24,
          top: 18,
          display: 'flex',
          justifyContent: 'space-between',
          ...body,
          fontWeight: 800,
          fontSize: 40,
          color: card.ink,
          textTransform: 'capitalize',
        }}
      >
        <span>{MONTHS[month]}</span>
        <span style={{ ...mono, fontSize: 30, color: card.pencil }}>{year}</span>
      </div>
      {DAYS.map((d, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            top: 76,
            left: 24 + i * cell,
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
        const x = 24 + (i % 7) * cell;
        const y = 110 + Math.floor(i / 7) * cell * 0.62;
        const hit = i === target;
        return (
          <div
            key={d}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: cell,
              textAlign: 'center',
              fontFamily: headlineFamily,
              fontWeight: 800,
              fontSize: 30,
              color: hit ? p.pill : card.ink,
            }}
          >
            {d + 1}
            {hit && (
              <svg
                width={cell + 24}
                height={cell * 0.62 + 18}
                style={{ position: 'absolute', left: -12, top: -12, overflow: 'visible' }}
              >
                <ellipse
                  cx={(cell + 24) / 2}
                  cy={(cell * 0.62 + 18) / 2}
                  rx={cell / 2 + 6}
                  ry={cell * 0.31 + 6}
                  fill="none"
                  stroke={card.red}
                  strokeWidth={5}
                  strokeLinecap="round"
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - circle}
                  transform={`rotate(-8 ${(cell + 24) / 2} ${(cell * 0.62 + 18) / 2})`}
                />
              </svg>
            )}
          </div>
        );
      })}
      <div
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          bottom: 18,
          ...body,
          fontWeight: 700,
          fontSize: 34,
          color: card.ink,
          opacity: circle,
        }}
      >
        {scene.label}
      </div>
    </PaperCard>
  );
};
