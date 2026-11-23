import { refatturaApp, toneColor, type AppTone } from '@reelkit/brand';
import { Check, Upload } from 'lucide-react';

/**
 * Base components of the Refattura app (shadcn/ui on Radix in the real app), rebuilt at their
 * real CSS sizes for the product scene (D-038). Labels are the app's own, in Italian.
 */
export const c = refatturaApp.color;
export const font = refatturaApp.font;

export const text = (size: number, weight = 400, color: string = c.foreground) => ({
  fontFamily: font.text,
  fontSize: size,
  fontWeight: weight,
  color,
  lineHeight: 1.43,
});

export const Button: React.FC<{
  variant?: 'primary' | 'outline' | 'ghost';
  icon?: React.ReactNode;
  children: React.ReactNode;
  /** 0..1: pressed look (the camera's click). */
  press?: number;
  style?: React.CSSProperties;
}> = ({ variant = 'outline', icon, children, press = 0, style }) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 8,
      height: refatturaApp.button.height,
      padding: '0 16px',
      borderRadius: refatturaApp.radius.button,
      border: variant === 'outline' ? `1px solid ${c.border}` : '1px solid transparent',
      background:
        variant === 'primary' ? c.primary : variant === 'outline' ? c.card : 'transparent',
      ...text(14, 600, variant === 'primary' ? c.primaryForeground : c.foreground),
      transform: `scale(${1 - 0.05 * press})`,
      whiteSpace: 'nowrap',
      ...style,
    }}
  >
    {icon}
    {children}
  </div>
);

export const Badge: React.FC<{ tone: AppTone; children: React.ReactNode }> = ({
  tone,
  children,
}) => {
  const color = toneColor(tone);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        height: refatturaApp.badge.height,
        padding: '0 8px',
        borderRadius: 999,
        background: `color-mix(in oklch, ${color} ${refatturaApp.badge.tint}%, transparent)`,
        ...text(refatturaApp.badge.fontSize, 500, color),
        lineHeight: 1,
        whiteSpace: 'nowrap',
      }}
    >
      {children}
    </span>
  );
};

export const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => (
  <div
    style={{
      background: c.card,
      border: `1px solid ${c.border}`,
      borderRadius: refatturaApp.radius.card,
      padding: 20,
      ...style,
    }}
  >
    {children}
  </div>
);

/** "Carica" then "Elabora": 32 px circles joined by a 64 px line. */
export const Stepper: React.FC<{ step: 1 | 2 }> = ({ step }) => {
  const dot = (n: 1 | 2, label: string) => {
    const done = n < step;
    const current = n === step;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: done
              ? c.success
              : current
                ? `color-mix(in oklch, ${c.primary} 10%, transparent)`
                : c.card,
            border: `2px solid ${done ? c.success : current ? c.primary : c.border}`,
            ...text(13, 600, done ? c.primaryForeground : current ? c.primary : c.mutedForeground),
          }}
        >
          {done ? <Check size={16} strokeWidth={3} /> : n}
        </div>
        <span style={text(12, 500, current ? c.foreground : c.mutedForeground)}>{label}</span>
      </div>
    );
  };
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'center', gap: 12 }}>
      {dot(1, 'Carica')}
      <div
        style={{ width: 64, height: 2, marginTop: 15, background: step > 1 ? c.success : c.border }}
      />
      {dot(2, 'Elabora')}
    </div>
  );
};

/** The PDF dropzone: 160 px, dashed 2 px border, upload icon in a blue tint circle. */
export const Dropzone: React.FC<{ hover?: number; height?: number }> = ({
  hover = 0,
  height = 160,
}) => (
  <div
    style={{
      height,
      borderRadius: 12,
      border: `2px dashed ${hover > 0 ? c.primary : c.input}`,
      background:
        hover > 0
          ? `color-mix(in oklch, ${c.primary} ${Math.round(6 * hover)}%, ${c.card})`
          : c.card,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
    }}
  >
    <div
      style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        background: `color-mix(in oklch, ${c.primary} 10%, transparent)`,
        color: c.primary,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Upload size={22} />
    </div>
    <span style={text(14, 600)}>Trascina i PDF qui</span>
    <span style={text(12, 400, c.mutedForeground)}>
      oppure <span style={{ color: c.primary, fontWeight: 600 }}>Seleziona file</span> Max 10 MB per
      file
    </span>
  </div>
);

/** A thin progress bar, blue while running, green when done. */
export const Progress: React.FC<{ value: number }> = ({ value }) => (
  <div style={{ height: 6, borderRadius: 3, background: c.secondary, overflow: 'hidden' }}>
    <div
      style={{
        width: `${Math.round(Math.min(1, Math.max(0, value)) * 100)}%`,
        height: '100%',
        background: value >= 1 ? c.success : c.primary,
      }}
    />
  </div>
);
