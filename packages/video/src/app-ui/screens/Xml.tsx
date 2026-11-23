import { Copy, Download, X } from 'lucide-react';
import { demoMonth } from '../data';
import { Button, c, text } from '../ui';

/** A few lines of the TD17 XML, colored as the app's preview: tags blue, values green. */
const LINES: Array<[number, string, string?, string?]> = [
  [0, 'FatturaElettronicaHeader'],
  [1, 'IdTrasmittente'],
  [2, 'IdPaese', 'IT'],
  [2, 'IdCodice', demoMonth.buyer.piva],
  [1, '/IdTrasmittente'],
  [0, '/FatturaElettronicaHeader'],
  [0, 'FatturaElettronicaBody'],
  [1, 'DatiGeneraliDocumento'],
  [2, 'TipoDocumento', 'TD17'],
  [2, 'Divisa', 'EUR'],
  [2, 'Data', '2026-11-02'],
  [2, 'Numero', '42/AF'],
  [1, '/DatiGeneraliDocumento'],
  [1, 'DatiRiepilogo'],
  [2, 'AliquotaIVA', '22.00'],
  [2, 'ImponibileImporto', '1240.00'],
  [2, 'Imposta', '272.80'],
  [1, '/DatiRiepilogo'],
];

/** "Anteprima XML": the full-screen dialog with pills and the colored code block. */
export const Xml: React.FC<{ local: number }> = ({ local }) => {
  const shown = Math.min(LINES.length, Math.floor(local / 2) + 4);
  const pill = (label: string) => (
    <span
      style={{
        ...text(12, 500, c.mutedForeground),
        background: c.muted,
        borderRadius: 999,
        padding: '3px 10px',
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
    <div
      style={{
        background: c.card,
        border: `1px solid ${c.border}`,
        borderRadius: 8,
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={text(16, 600)}>Anteprima XML</span>
        {pill('#FBADS-118204')}
        {pill('Meta Platforms Ireland')}
        {pill('1.240,00 EUR')}
        {pill('02/11/2026')}
        <X size={16} color={c.mutedForeground} style={{ marginLeft: 'auto' }} />
      </div>
      <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 13, color: c.mutedForeground }}>
        File: IT{demoMonth.buyer.piva}_k3x9q2.xml
      </span>
      <div
        style={{
          background: c.muted,
          borderRadius: 8,
          padding: 16,
          fontFamily: "'DM Mono', monospace",
          fontSize: 13,
          lineHeight: 1.7,
        }}
      >
        {LINES.slice(0, shown).map(([depth, name, value], i) => (
          <div key={i} style={{ paddingLeft: depth * 20 }}>
            {tag(name)}
            {value !== undefined && (
              <>
                <span style={{ color: c.success }}>{value}</span>
                {tag(`/${name}`)}
              </>
            )}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        <Button icon={<Copy size={16} />}>Copia</Button>
        <Button variant="primary" icon={<Download size={16} />}>
          Scarica XML
        </Button>
      </div>
    </div>
  );
};
