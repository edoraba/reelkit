import { CheckCircle2, FileText } from 'lucide-react';
import { CANVAS } from '../canvas';
import { useDemoMonth } from '../data';
import { c, Dropzone, font, Progress, text } from '../ui';

/** Frames between two PDFs landing in the list, and to fill each progress bar. */
const EVERY = 8;
const FILL = 12;
const PAD = 14;
const TITLE_H = 38;
const DROP_H = 120;

/** Centre of the dropzone on the card canvas (CSS px): the mascot's PDF flies there. */
export const DROPZONE_CENTRE = { x: CANVAS.w / 2, y: PAD + TITLE_H + DROP_H / 2 } as const;

/** The page title as the app sets it: Bricolage Grotesque 700, tight tracking. */
export const PageTitle: React.FC<{ title: string; size?: number }> = ({ title, size = 22 }) => (
  <div
    style={{
      fontFamily: font.title,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: '-0.025em',
      color: c.foreground,
      lineHeight: 1.2,
    }}
  >
    {title}
  </div>
);

/** A page of the vertical product scene: the app background and its padding. */
export const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      width: CANVAS.w,
      height: CANVAS.h,
      padding: PAD,
      background: c.background,
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      boxSizing: 'border-box',
    }}
  >
    {children}
  </div>
);

/**
 * "Elabora le fatture": the dropzone, then the PDFs land one by one (from `dropAt` frames),
 * each row fills its bar and gets the green check.
 */
export const Upload: React.FC<{ local: number; dropAt: number; files?: number }> = ({
  local,
  dropAt,
  files = 3,
}) => {
  const demoMonth = useDemoMonth();
  const list = demoMonth.invoices.slice(0, files);
  const landed = (i: number) => local - dropAt - i * EVERY;
  return (
    <Page>
      <div style={{ height: TITLE_H - 10 }}>
        <PageTitle title="Elabora le fatture" />
      </div>
      <Dropzone height={DROP_H} hover={local >= dropAt - 6 && landed(files - 1) < FILL ? 1 : 0} />
      {list.map((inv, i) => {
        const t = landed(i);
        return (
          <div
            key={inv.file}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              height: 30,
              padding: '0 10px',
              background: c.card,
              border: `1px solid ${c.border}`,
              borderRadius: 8,
              opacity: t < 0 ? 0 : 1,
              transform: `translateY(${t < 0 ? 8 : 0}px)`,
            }}
          >
            <FileText size={15} color={c.mutedForeground} />
            <span
              style={{
                ...text(13, 500),
                width: 170,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {inv.file}
            </span>
            <div style={{ flex: 1 }}>
              <Progress value={Math.max(0, t) / FILL} />
            </div>
            {t >= FILL ? (
              <CheckCircle2 size={16} color={c.success} />
            ) : (
              <span style={{ width: 16 }} />
            )}
          </div>
        );
      })}
    </Page>
  );
};
