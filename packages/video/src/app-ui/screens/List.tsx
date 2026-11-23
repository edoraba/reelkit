import { ChevronDown, Download, ExternalLink, FileCode2, Search } from 'lucide-react';
import { demoMonth, money, SDI_TONE } from '../data';
import { Badge, c, text } from '../ui';
import { PageTitle } from './Upload';

/** Frames between two rows turning from "In creazione" to their SdI result. */
const EVERY = 6;
const COLUMNS = '36px 2fr 2fr 1.2fr 1.1fr 1fr 1.3fr 90px';

/**
 * "Fatture": the invoice table. With Fatture in Cloud as destination a completed row shows the
 * SdI result and the link to Fatture in Cloud (D-038); the rows settle one after the other.
 */
export const List: React.FC<{ local: number; rows?: number }> = ({ local, rows = 9 }) => {
  const list = demoMonth.invoices.slice(0, rows);
  const filter = (label: string) => (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        height: 36,
        padding: '0 12px',
        border: `1px solid ${c.input}`,
        borderRadius: 8,
        background: c.card,
        ...text(14, 400),
        width: 150,
      }}
    >
      {label} <ChevronDown size={14} color={c.mutedForeground} />
    </div>
  );
  return (
    <div>
      <PageTitle title="Fatture" subtitle="Tutte le fatture caricate nella tua organizzazione." />
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            height: 36,
            padding: '0 12px',
            border: `1px solid ${c.input}`,
            borderRadius: 8,
            background: c.card,
            ...text(14, 400, c.mutedForeground),
          }}
        >
          <Search size={15} /> Cerca per nome o fornitore…
        </div>
        {filter('Tutti gli stati')}
        {filter('Tutti gli anni')}
        {filter('Tutti i mesi')}
      </div>
      <div
        style={{
          background: c.card,
          border: `1px solid ${c.border}`,
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: COLUMNS,
            padding: '10px 16px',
            borderBottom: `1px solid ${c.border}`,
            ...text(12, 500, c.mutedForeground),
          }}
        >
          <span />
          <span>File</span>
          <span>Fornitore</span>
          <span>Importo</span>
          <span>Caricata il</span>
          <span>Numero</span>
          <span>Stato</span>
          <span style={{ textAlign: 'right' }}>Azioni</span>
        </div>
        {list.map((inv, i) => {
          const settled = local >= 6 + i * EVERY;
          const created = inv.autofattura !== undefined;
          return (
            <div
              key={inv.file}
              style={{
                display: 'grid',
                gridTemplateColumns: COLUMNS,
                alignItems: 'center',
                padding: '12px 16px',
                borderBottom: i < list.length - 1 ? `1px solid ${c.border}` : undefined,
                ...text(14, 400),
              }}
            >
              <span
                style={{ width: 16, height: 16, border: `1px solid ${c.input}`, borderRadius: 4 }}
              />
              <span
                style={{
                  fontWeight: 500,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  paddingRight: 8,
                }}
              >
                {inv.file}
              </span>
              <span
                style={{
                  color: c.mutedForeground,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  paddingRight: 8,
                }}
              >
                {inv.supplier}
              </span>
              <span>{money(inv.amount, inv.currency)}</span>
              <span style={{ color: c.mutedForeground }}>23/11/2026</span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13 }}>
                {inv.autofattura ?? '-'}
              </span>
              <span>
                {!created ? (
                  <Badge tone="amber">Da revisionare</Badge>
                ) : settled ? (
                  <Badge tone={SDI_TONE[inv.sdi]}>{inv.sdi}</Badge>
                ) : (
                  <Badge tone="blue">In creazione</Badge>
                )}
              </span>
              <span
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  color: c.mutedForeground,
                }}
              >
                {created && <FileCode2 size={16} />}
                {created && settled && <ExternalLink size={16} />}
                <Download size={16} />
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
