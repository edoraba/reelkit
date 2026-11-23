import { refatturaApp } from '@reelkit/brand';
import {
  Building2,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Truck,
  Zap,
} from 'lucide-react';
import { Img, staticFile } from 'remotion';
import { c, text } from './ui';

export type AppPage = 'Dashboard' | 'Elabora' | 'Revisione' | 'Fatture';

/** Width and height of the rebuilt app (CSS px), as the real app at 1440x900. */
export const APP_SIZE = { w: 1440, h: 900 } as const;

const NAV: Array<{ group?: string; items: Array<{ label: string; icon: React.ReactNode }> }> = [
  { items: [{ label: 'Dashboard', icon: <LayoutDashboard size={16} /> }] },
  {
    group: 'Operazioni',
    items: [
      { label: 'Elabora', icon: <Zap size={16} /> },
      { label: 'Revisione', icon: <GitCompareArrows size={16} /> },
      { label: 'Fatture', icon: <FileText size={16} /> },
    ],
  },
  {
    group: 'Account',
    items: [
      { label: 'Fornitori', icon: <Truck size={16} /> },
      { label: 'Impostazioni', icon: <Settings size={16} /> },
      { label: 'Organizzazione', icon: <Building2 size={16} /> },
    ],
  },
];

/**
 * The app shell: 240 px white sidebar with the logotype and the navigation (the active item
 * is a filled blue button, counters are blue pills), 64 px header with the organization, main
 * area with 24 px padding. A customer never sees the admin group, so it is left out.
 */
export const AppShell: React.FC<{
  page: AppPage;
  org: string;
  counters?: Partial<Record<AppPage, number>>;
  children: React.ReactNode;
}> = ({ page, org, counters = {}, children }) => (
  <div
    style={{
      width: APP_SIZE.w,
      height: APP_SIZE.h,
      display: 'flex',
      background: c.background,
      fontFamily: refatturaApp.font.text,
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        width: refatturaApp.sidebar.width,
        background: c.card,
        borderRight: `1px solid ${c.border}`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          height: refatturaApp.sidebar.top,
          display: 'flex',
          alignItems: 'center',
          padding: '0 20px',
        }}
      >
        <Img src={staticFile('brand/logotype.svg')} style={{ width: 132, height: 25 }} />
      </div>
      <div style={{ padding: '8px 8px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {NAV.map((g, gi) => (
          <div
            key={gi}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
              marginTop: g.group ? 12 : 0,
            }}
          >
            {g.group && (
              <div style={{ ...text(12, 500, c.mutedForeground), padding: '4px 12px' }}>
                {g.group}
              </div>
            )}
            {g.items.map((it) => {
              const active = it.label === page;
              const count = counters[it.label as AppPage];
              return (
                <div
                  key={it.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    height: 36,
                    padding: '0 12px',
                    borderRadius: refatturaApp.radius.button,
                    background: active ? c.primary : 'transparent',
                    ...text(14, 500, active ? c.primaryForeground : c.foreground),
                  }}
                >
                  {it.icon}
                  <span style={{ flex: 1 }}>{it.label}</span>
                  {count !== undefined && (
                    <span
                      style={{
                        minWidth: 20,
                        height: 20,
                        borderRadius: 10,
                        background: active ? c.primaryForeground : c.primary,
                        ...text(11, 600, active ? c.primary : c.primaryForeground),
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        lineHeight: 1,
                      }}
                    >
                      {count}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
      <div
        style={{
          height: refatturaApp.header.height,
          borderBottom: `1px solid ${c.border}`,
          background: c.card,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={text(15, 600)}>{org}</span>
          <span style={text(11, 400, c.mutedForeground)}>Fatture illimitate</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              height: 32,
              padding: '0 12px',
              borderRadius: 999,
              background: c.foreground,
              ...text(13, 600, c.primaryForeground),
            }}
          >
            <MessageSquare size={14} /> Chatbot
          </div>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              background: c.secondary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              ...text(12, 600),
            }}
          >
            {org
              .split(' ')
              .map((w) => w[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
        </div>
      </div>
      <div style={{ flex: 1, padding: 24, overflow: 'hidden' }}>{children}</div>
    </div>
  </div>
);
