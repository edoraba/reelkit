import type { Scene } from '@reelkit/schema';
import { fontsOf } from '../../brand/fonts';
import { onTwos, ramp } from '../../lab/cutouts/geometry';
import { card, itNumber, PaperCard, type SceneProps } from './Card';

const mono = fontsOf('brand').mono;
const body = fontsOf('brand').display;

/**
 * The foreign supplier invoice as the viewer receives it: in English, as printed, with the VAT
 * line marked (no Italian VAT). Looks like Refattura's showcase invoice sheet.
 */
export const Invoice: React.FC<SceneProps<Extract<Scene, { kind: 'invoice' }>>> = ({
  scene,
  box,
  local,
  exitIn,
}) => {
  const mark = ramp(onTwos(local), 12, 8);
  const w = Math.min(box.w, 700);
  const row = (label: string, value: string, marked = false) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        padding: '6px 10px',
        borderRadius: 8,
        background: marked
          ? `color-mix(in oklch, ${card.amber} ${Math.round(28 * mark)}%, transparent)`
          : 'transparent',
      }}
    >
      <span style={{ ...mono, fontSize: 28, color: card.pencil }}>{label}</span>
      <span style={{ ...mono, fontSize: 34, color: card.ink, fontWeight: 500 }}>{value}</span>
    </div>
  );
  return (
    <PaperCard
      id={`invoice${box.y}`}
      box={box}
      local={local}
      exitIn={exitIn}
      inner={{ x: (box.w - w) / 2, y: 0, w, h: box.h }}
      tilt={2}
    >
      <div
        style={{
          position: 'absolute',
          left: 30,
          right: 30,
          top: 22,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ ...body, fontWeight: 800, fontSize: 40, color: card.ink }}>
            {scene.supplier}
          </span>
          <span style={{ ...mono, fontSize: 26, color: card.pencil }}>{scene.country}</span>
        </div>
        <div style={{ ...mono, fontSize: 28, letterSpacing: '0.2em', color: card.blue }}>
          INVOICE
        </div>
        {row('Invoice no.', scene.number)}
        {row(
          'Amount',
          // A US invoice prints dollars the American way ("$200.00").
          scene.currency === 'USD'
            ? `$${scene.amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
            : `${itNumber(scene.amount, 2)} €`,
        )}
        {row('VAT', scene.vat, true)}
      </div>
    </PaperCard>
  );
};
