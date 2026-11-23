import { demoMonth } from '../data';
import { c, Card, text } from '../ui';
import { Page, PageTitle } from './Upload';

/** A few lines of the TD17 XML, colored as the app's preview: tags blue, values green. */
const LINES: Array<[number, string, string?]> = [
  [0, 'DatiGeneraliDocumento'],
  [1, 'TipoDocumento', 'TD17'],
  [1, 'Divisa', 'EUR'],
  [1, 'Data', '2026-11-02'],
  [1, 'Numero', '42/AF'],
  [0, '/DatiGeneraliDocumento'],
  [0, 'DatiRiepilogo'],
  [1, 'AliquotaIVA', '22.00'],
  [1, 'ImponibileImporto', '500.00'],
  [1, 'Imposta', '110.00'],
  [0, '/DatiRiepilogo'],
];

/** "Anteprima XML": the pills of the invoice and the colored code, line by line. */
export const Xml: React.FC<{ local: number }> = ({ local }) => {
  const shown = Math.min(LINES.length, Math.floor(local / 2) + 3);
  const inv = demoMonth.invoices[0]!;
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
        {LINES.slice(0, shown).map(([depth, name, value], i) => (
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
