import { useDemoMonth, money } from '../data';
import { Badge, Button, c, Card, text } from '../ui';
import { Page, PageTitle } from './Upload';

/** Frame of the click on "Crea 5 autofatture". */
export const REVIEW_CLICK = 30;

/**
 * Revisione: one invoice as its review card (chip, supplier, number, date, amount, the TD
 * buttons with TD17 chosen) and the primary button, clicked at REVIEW_CLICK.
 */
export const Review: React.FC<{ local: number; files?: number }> = ({ local, files = 5 }) => {
  const demoMonth = useDemoMonth();
  const inv = demoMonth.invoices[0]!;
  const press = local >= REVIEW_CLICK && local < REVIEW_CLICK + 6 ? 1 : 0;
  return (
    <Page>
      <PageTitle title={`Revisione di ${demoMonth.month}`} />
      <Card style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Badge tone="green">Pronta</Badge>
          <span style={text(12, 500, c.mutedForeground)}>Suggerito {inv.td}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <span style={text(16, 600)}>{inv.supplier}</span>
          <span style={text(16, 700)}>{money(inv.amount, inv.currency)}</span>
        </div>
        <span style={text(13, 400, c.mutedForeground)}>
          N. {inv.number} · {inv.date}
        </span>
        <span style={text(12, 500, c.mutedForeground)}>Tipo documento: beni fisici o servizi?</span>
        <div style={{ display: 'flex', gap: 4, padding: 4, background: c.muted, borderRadius: 8 }}>
          {(['TD17 Servizi', 'TD18 Beni UE', 'TD19 Beni in Italia'] as const).map((label) => {
            const on = label.startsWith(inv.td);
            return (
              <span
                key={label}
                style={{
                  flex: 1,
                  textAlign: 'center',
                  padding: '4px 0',
                  borderRadius: 6,
                  background: on ? c.card : 'transparent',
                  border: on ? `1px solid ${c.primary}` : '1px solid transparent',
                  ...text(12, on ? 600 : 500, on ? c.foreground : c.mutedForeground),
                }}
              >
                {label}
              </span>
            );
          })}
        </div>
      </Card>
      <Button variant="primary" press={press} style={{ justifyContent: 'center' }}>
        Crea {files} autofatture
      </Button>
    </Page>
  );
};
