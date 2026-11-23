import { CheckCircle2, FileText } from 'lucide-react';
import { demoMonth } from '../data';
import { Button, c, Card, Dropzone, font, Progress, Stepper, text } from '../ui';

/** Frames between two PDFs landing in the list, and to fill each progress bar. */
const EVERY = 8;
const FILL = 12;

export const PageTitle: React.FC<{ title: string; subtitle: string }> = ({ title, subtitle }) => (
  <div style={{ marginBottom: 20 }}>
    <div
      style={{
        fontFamily: font.title,
        fontWeight: 700,
        fontSize: 24,
        letterSpacing: '-0.025em',
        color: c.foreground,
      }}
    >
      {title}
    </div>
    <div style={text(14, 400, c.mutedForeground)}>{subtitle}</div>
  </div>
);

/**
 * "Elabora le fatture", step 1: the PDFs land one by one (from `dropAt` frames), each row
 * fills its bar and gets the green check; then "Avanti" lights up.
 */
export const Upload: React.FC<{ local: number; dropAt: number; files?: number }> = ({
  local,
  dropAt,
  files = 5,
}) => {
  const list = demoMonth.invoices.slice(0, files);
  const landed = (i: number) => local - dropAt - i * EVERY;
  const allDone = landed(files - 1) >= FILL;
  return (
    <div>
      <PageTitle title="Elabora le fatture" subtitle="Carica i PDF, poi avvia l'elaborazione." />
      <div style={{ marginBottom: 20 }}>
        <Stepper step={1} />
      </div>
      <Card style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={text(16, 600)}>Passo 1 · Carica le fatture PDF</div>
        <div
          style={{
            display: 'flex',
            gap: 4,
            padding: 4,
            background: c.muted,
            borderRadius: 8,
            width: 'fit-content',
          }}
        >
          <span
            style={{ ...text(13, 600), background: c.card, borderRadius: 6, padding: '4px 12px' }}
          >
            Carica PDF
          </span>
          <span style={{ ...text(13, 500, c.mutedForeground), padding: '4px 12px' }}>
            Google Drive
          </span>
        </div>
        <Dropzone hover={local >= dropAt - 6 && landed(files - 1) < FILL ? 1 : 0} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {list.map((inv, i) => {
            const t = landed(i);
            if (t < 0) return null;
            const done = t >= FILL;
            return (
              <div
                key={inv.file}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 12px',
                  border: `1px solid ${c.border}`,
                  borderRadius: 8,
                }}
              >
                <FileText size={18} color={c.mutedForeground} />
                <span style={{ ...text(14, 500), width: 240 }}>{inv.file}</span>
                <div style={{ flex: 1 }}>
                  <Progress value={t / FILL} />
                </div>
                {done ? (
                  <CheckCircle2 size={18} color={c.success} />
                ) : (
                  <span style={{ width: 18 }} />
                )}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <Button variant={allDone ? 'primary' : 'outline'}>Avanti</Button>
        </div>
      </Card>
    </div>
  );
};
