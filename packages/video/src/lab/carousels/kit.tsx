import { refattura } from '@reelkit/brand';
import { grotesk, H, mono, Sheet } from '../../compositions/carousel/pieces';
import type { InvoiceData } from './content';

/**
 * Lab-only pieces of the carousel lab; the drawing pieces shared with the production carousels
 * live in compositions/carousel/pieces.tsx and are re-exported here.
 */
export * from '../../compositions/carousel/pieces';

/** The foreign invoice as the viewer receives it, as in the reels (scene kit `invoice`). */
export const InvoiceCard: React.FC<{
  id: string;
  x: number;
  y: number;
  data: InvoiceData;
  w?: number;
  tilt?: number;
  /** Mark the VAT row (amber band), as the reels do. */
  markVat?: boolean;
  children?: React.ReactNode;
}> = ({ id, x, y, data, w = 640, tilt = 0, markVat = true, children }) => {
  const k = w / 640;
  const row = (label: string, value: string, marked = false) => (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        padding: `${6 * k}px ${12 * k}px`,
        borderRadius: 8 * k,
        background: marked
          ? `color-mix(in oklch, ${refattura.stampAmber} 26%, transparent)`
          : 'transparent',
      }}
    >
      <span style={{ ...mono, fontSize: 27 * k, color: refattura.pencil }}>{label}</span>
      <span style={{ ...mono, fontSize: 33 * k, color: refattura.graphite }}>{value}</span>
    </div>
  );
  return (
    <Sheet id={id} x={x} y={y} w={w} h={300 * k} tilt={tilt}>
      <div
        style={{
          position: 'absolute',
          left: 30 * k,
          right: 30 * k,
          top: 24 * k,
          display: 'flex',
          flexDirection: 'column',
          gap: 6 * k,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ ...grotesk, fontSize: 40 * k, color: refattura.graphite }}>
            {data.supplier}
          </span>
          <span style={{ ...mono, fontSize: 25 * k, color: refattura.pencil }}>{data.country}</span>
        </div>
        <div
          style={{ ...mono, fontSize: 26 * k, letterSpacing: '0.2em', color: refattura.inkBlue }}
        >
          INVOICE
        </div>
        {row('Invoice no.', data.number)}
        {row('Amount', data.amount)}
        {row('VAT', data.vat, markVat)}
      </div>
      {children}
    </Sheet>
  );
};

/** Scalloped edge between two paper colors, as a vertical cut from top to bottom. */
export function scallopEdge(x0: number, amp: number, seed: number, height = H): string {
  const pts: string[] = [];
  for (let y = -20; y <= height + 20; y += 10) {
    const x = x0 + amp * Math.sin(y / 150 + seed) + amp * 0.35 * Math.sin(y / 47 + seed * 2);
    pts.push(`${x.toFixed(1)},${y}`);
  }
  return pts.join(' ');
}

/** Small uppercase label in DM Mono, used only by the lab: production slides have none (D-050). */
export const Kicker: React.FC<{
  text: string;
  x: number;
  y: number;
  color: string;
  size?: number;
  style?: React.CSSProperties;
}> = ({ text, x, y, color, size = 28, style }) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      ...mono,
      fontSize: size,
      letterSpacing: '0.18em',
      textTransform: 'uppercase',
      color,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {text}
  </div>
);
