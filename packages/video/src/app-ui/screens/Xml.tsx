import { useDemoMonth, type DemoInvoice } from '../data';
import { c, Card, text } from '../ui';
import { Page, PageTitle } from './Upload';

/**
 * A few lines of the autofattura XML of an invoice in euro, colored as the app's preview: tags
 * blue, values green. Meta's invoice of the shared month gives 2026-11-02, 42/AF, 500.00, 110.00.
 */
function linesOf(inv: DemoInvoice): Array<[number, string, string?]> {
  const [day, month, year] = inv.date.split('/');
  return [
    [0, 'DatiGeneraliDocumento'],
    [1, 'TipoDocumento', inv.td],
    [1, 'Divisa', 'EUR'],
    [1, 'Data', `${year}-${month}-${day}`],
    [1, 'Numero', inv.autofattura ?? ''],
    [0, '/DatiGeneraliDocumento'],
    [0, 'DatiRiepilogo'],
    [1, 'AliquotaIVA', '22.00'],
    [1, 'ImponibileImporto', inv.amount.toFixed(2)],
    [1, 'Imposta', (inv.amount * 0.22).toFixed(2)],
    [0, '/DatiRiepilogo'],
  ];
}

/** "Anteprima XML": the pills of the invoice and the colored code, line by line. */
export const Xml: React.FC<{ local: number }> = ({ local }) => {
  const demoMonth = useDemoMonth();
  const inv = demoMonth.invoices[0]!;
  const lines = linesOf(inv);
  const shown = Math.min(lines.length, Math.floor(local / 2) + 3);
  const pill = (label: string) => (
    <span
      style={{
        ...text(11, 500, c.mutedForeground),
        background: c.muted,
        borderRadius: 999,
        padding: '2px 8px',
      }}
    >
      {label}
    </span>
  );
  const tag = (name: string) => (
    <>
      <span style={{ color: c.mutedForeground }}>&lt;</span>
      <span style={{ color: c.primary }}>{name}</span>
      <span style={{ color: c.mutedForeground }}>&gt;</span>
    </>
  );
  return (
    <Page>
      <PageTitle title="Anteprima XML" />
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {pill(`#${inv.number}`)}
        {pill(inv.supplier)}
      </div>
      <Card
        style={{
          padding: 12,
          background: c.muted,
          fontFamily: "'DM Mono', monospace",
          fontSize: 12,
          lineHeight: 1.6,
        }}
      >
        {lines.slice(0, shown).map(([depth, name, value], i) => (
          <div key={i} style={{ paddingLeft: depth * 16, whiteSpace: 'nowrap' }}>
            {tag(name)}
            {value !== undefined && (
              <>
                <span style={{ color: c.success }}>{value}</span>
                {tag(`/${name}`)}
              </>
            )}
          </div>
        ))}
      </Card>
    </Page>
  );
};
