import { ExternalLink } from 'lucide-react';
import { useDemoMonth, money, SDI_TONE } from '../data';
import { Badge, c, Card, text } from '../ui';
import { Page, PageTitle } from './Upload';

/** Frames between two rows turning from "In creazione" to their SdI result. */
const EVERY = 6;

/**
 * Fatture: the autofatture just created. With Fatture in Cloud as destination each row shows
 * the SdI result and the link to Fatture in Cloud (D-038); the rows settle one after the other.
 */
export const List: React.FC<{ local: number; rows?: number }> = ({ local, rows = 3 }) => {
  const demoMonth = useDemoMonth();
  const list = demoMonth.invoices.filter((i) => i.autofattura).slice(0, rows);
  return (
    <Page>
      <PageTitle title="Fatture" />
      <Card style={{ padding: '4px 14px' }}>
        {list.map((inv, i) => {
          const settled = local >= 6 + i * EVERY;
          return (
            <div
              key={inv.file}
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                padding: '8px 0',
                borderBottom: i < list.length - 1 ? `1px solid ${c.border}` : undefined,
              }}
            >
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}
              >
                <span
                  style={{
                    ...text(14, 600),
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {inv.supplier}
                </span>
                <span style={text(14, 500)}>{money(inv.amount, inv.currency)}</span>
              </div>
              <div
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <span
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 12,
                    color: c.mutedForeground,
                  }}
                >
                  {inv.autofattura} · {inv.td}
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {settled ? (
                    <Badge tone={SDI_TONE[inv.sdi]}>{inv.sdi}</Badge>
                  ) : (
                    <Badge tone="blue">In creazione</Badge>
                  )}
                  <ExternalLink size={14} color={settled ? c.mutedForeground : c.border} />
                </span>
              </div>
            </div>
          );
        })}
      </Card>
      <span
        style={{
          ...text(12, 500, c.mutedForeground),
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <ExternalLink size={13} /> Fatture in Cloud
      </span>
    </Page>
  );
};
