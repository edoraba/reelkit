import { Loader2 } from 'lucide-react';
import { useDemoMonth } from '../data';
import { Badge, c, Card, Progress, text } from '../ui';
import { Page, PageTitle } from './Upload';

/** Frames for each invoice to go from "Analisi AI in corso" to "Match trovato". */
const EACH = 9;

/** The progress card: the counter climbs while each row's badge turns green. */
export const Processing: React.FC<{ local: number; files?: number }> = ({ local, files = 5 }) => {
  const demoMonth = useDemoMonth();
  const list = demoMonth.invoices.slice(0, files);
  const done = Math.max(0, Math.min(files, Math.floor(local / EACH)));
  const finished = done >= files;
  return (
    <Page>
      <PageTitle title="Elabora le fatture" />
      <Card style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {!finished && (
            <Loader2
              size={16}
              color={c.primary}
              style={{ transform: `rotate(${local * 24}deg)` }}
            />
          )}
          <span style={text(14, 600)}>
            {finished ? 'Elaborazione completata' : 'Elaborazione in corso'}
          </span>
          <span style={{ ...text(13, 400, c.mutedForeground), marginLeft: 'auto' }}>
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
              gap: 8,
              height: 28,
              borderTop: `1px solid ${c.border}`,
              paddingTop: 6,
            }}
          >
            <span
              style={{
                ...text(13, 500),
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {inv.supplier}
            </span>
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
    </Page>
  );
};
