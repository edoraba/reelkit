import { Loader2 } from 'lucide-react';
import { demoMonth } from '../data';
import { Badge, c, Card, Progress, Stepper, text } from '../ui';
import { PageTitle } from './Upload';

/** Frames for each invoice to go from "Analisi AI in corso" to "Match trovato". */
const EACH = 9;

/** Step 2: the progress card counts the invoices while each row's badge turns green. */
export const Processing: React.FC<{ local: number; files?: number }> = ({ local, files = 5 }) => {
  const list = demoMonth.invoices.slice(0, files);
  const done = Math.max(0, Math.min(files, Math.floor(local / EACH)));
  const finished = done >= files;
  return (
    <div>
      <PageTitle title="Elabora le fatture" subtitle="Carica i PDF, poi avvia l'elaborazione." />
      <div style={{ marginBottom: 20 }}>
        <Stepper step={2} />
      </div>
      <Card style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {!finished && (
            <Loader2
              size={18}
              color={c.primary}
              style={{ transform: `rotate(${local * 24}deg)` }}
            />
          )}
          <span style={text(16, 600)}>
            {finished ? 'Elaborazione completata' : 'Elaborazione in corso'}
          </span>
          <span style={{ ...text(14, 400, c.mutedForeground), marginLeft: 'auto' }}>
            {done} di {files} fatture
          </span>
        </div>
        <Progress value={done / files} />
        {list.map((inv, i) => (
          <div
            key={inv.file}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 12px',
              border: `1px solid ${c.border}`,
              borderRadius: 8,
            }}
          >
            <span style={text(14, 500)}>{inv.file}</span>
            {i < done ? (
              <Badge tone="green">Match trovato</Badge>
            ) : i === done ? (
              <Badge tone="blue">Analisi AI in corso</Badge>
            ) : (
              <Badge tone="grey">Caricata</Badge>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
};
