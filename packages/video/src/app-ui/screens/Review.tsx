import { Keyboard, CalendarDays } from 'lucide-react';
import { demoMonth, money } from '../data';
import { Badge, Button, c, text } from '../ui';
import { PageTitle } from './Upload';

/** Frame of the click on "Crea 5 autofatture". */
export const REVIEW_CLICK = 30;

/**
 * "Revisione di novembre 2026": the review rows with their TD buttons and the "Pronta" chip;
 * the primary button gets clicked at REVIEW_CLICK.
 */
export const Review: React.FC<{ local: number; files?: number }> = ({ local, files = 5 }) => {
  const list = demoMonth.invoices.slice(0, files);
  const press = local >= REVIEW_CLICK && local < REVIEW_CLICK + 6 ? 1 : 0;
  const tab = (label: string, count: number, tone?: 'amber' | 'green' | 'red', active = false) => (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 12px',
        borderRadius: 8,
        background: active ? c.card : 'transparent',
        ...text(13, active ? 600 : 500, active ? c.foreground : c.mutedForeground),
      }}
    >
      {label}
      {tone ? <Badge tone={tone}>{count}</Badge> : <span style={text(12, 600)}>{count}</span>}
    </span>
  );
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <PageTitle
          title={`Revisione di ${demoMonth.month}`}
          subtitle="Verifica i match proposti dall'AI e correggi quelli errati."
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <Button variant="ghost" icon={<Keyboard size={16} />}>
            Scorciatoie
          </Button>
          <Button icon={<CalendarDays size={16} />}>Modifica data dell'autofattura</Button>
          <Button variant="primary" press={press}>
            Crea {files} autofatture
          </Button>
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          gap: 4,
          padding: 4,
          background: c.muted,
          borderRadius: 10,
          width: 'fit-content',
          marginBottom: 16,
        }}
      >
        {tab('Tutte', files, undefined, true)}
        {tab('Da revisionare', 0, 'amber')}
        {tab('Confermate', files, 'green')}
        {tab('Bloccate', 0, 'red')}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {list.map((inv) => (
          <div
            key={inv.file}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              background: c.card,
              border: `1px solid ${c.border}`,
              borderRadius: 8,
            }}
          >
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div>
                <Badge tone={inv.ready ? 'green' : 'amber'}>
                  {inv.ready ? 'Pronta' : 'TD da confermare'}
                </Badge>
              </div>
              <span style={text(16, 600)}>{inv.supplier}</span>
              <span style={text(13, 400, c.mutedForeground)}>N. {inv.number}</span>
              <span style={text(14, 600)}>
                <span style={{ fontWeight: 400, color: c.mutedForeground }}>{inv.date}</span>{' '}
                {money(inv.amount, inv.currency)}
              </span>
            </div>
            <div
              style={{
                padding: 16,
                borderLeft: `1px solid ${c.border}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <span style={text(12, 500, c.mutedForeground)}>
                Tipo documento: beni fisici o servizi?
              </span>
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
                {(['TD17 Servizi', 'TD18 Beni UE', 'TD19 Beni in Italia'] as const).map((label) => {
                  const on = label.startsWith(inv.td);
                  return (
                    <span
                      key={label}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 6,
                        background: on ? c.card : 'transparent',
                        border: on ? `1px solid ${c.primary}` : '1px solid transparent',
                        ...text(13, on ? 600 : 500, on ? c.foreground : c.mutedForeground),
                      }}
                    >
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
