import React from 'react';
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react';

export const PageHeader: React.FC<{
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}> = ({ title, subtitle, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
    <div>
      <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--dl-ink)' }}>
        {title}
      </h1>
      <p className="text-sm mt-1 max-w-2xl" style={{ color: 'var(--dl-ink-muted)' }}>
        {subtitle}
      </p>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const MetricTile: React.FC<{
  label: string;
  value: string;
  sub?: string;
  tone?: 'default' | 'accent' | 'amber' | 'danger';
}> = ({ label, value, sub, tone = 'default' }) => {
  const valueColor =
    tone === 'accent'
      ? 'var(--dl-accent)'
      : tone === 'amber'
        ? 'var(--dl-amber)'
        : tone === 'danger'
          ? 'var(--dl-danger)'
          : 'var(--dl-ink)';

  return (
    <div className="dl-card p-4 flex flex-col justify-between">
      <div className="text-xs font-medium" style={{ color: 'var(--dl-ink-muted)' }}>
        {label}
      </div>
      <div
        className="text-xl font-bold font-mono-num mt-1.5 break-all"
        style={{ color: valueColor }}
      >
        {value}
      </div>
      {sub && (
        <div className="text-xs mt-1 font-mono-num" style={{ color: 'var(--dl-ink-muted)' }}>
          {sub}
        </div>
      )}
    </div>
  );
};

export const FieldLabel: React.FC<{
  htmlFor?: string;
  children: React.ReactNode;
}> = ({ htmlFor, children }) => (
  <label
    htmlFor={htmlFor}
    className="block text-xs font-medium mb-1.5"
    style={{ color: 'var(--dl-ink-muted)' }}
  >
    {children}
  </label>
);

export const AlertBox: React.FC<{
  variant: 'info' | 'warning' | 'success' | 'danger';
  title?: string;
  children: React.ReactNode;
}> = ({ variant, title, children }) => {
  const styles: Record<string, { border: string; bg: string; color: string; Icon: React.ElementType }> = {
    info: {
      border: 'rgba(13, 148, 136, 0.35)',
      bg: 'rgba(13, 148, 136, 0.08)',
      color: 'var(--dl-accent)',
      Icon: Info,
    },
    success: {
      border: 'rgba(22, 163, 74, 0.35)',
      bg: 'rgba(22, 163, 74, 0.08)',
      color: '#16a34a',
      Icon: CheckCircle2,
    },
    warning: {
      border: 'rgba(217, 119, 6, 0.4)',
      bg: 'rgba(217, 119, 6, 0.09)',
      color: 'var(--dl-amber)',
      Icon: AlertTriangle,
    },
    danger: {
      border: 'rgba(220, 38, 38, 0.4)',
      bg: 'rgba(220, 38, 38, 0.09)',
      color: 'var(--dl-danger)',
      Icon: AlertTriangle,
    },
  };

  const { border, bg, color, Icon } = styles[variant];
  return (
    <div
      className="rounded-lg p-3.5 text-xs leading-relaxed flex gap-2.5 items-start"
      style={{ border: `1px solid ${border}`, backgroundColor: bg }}
      role="status"
    >
      <Icon className="w-4 h-4 shrink-0 mt-0.5" style={{ color }} />
      <div>
        {title && (
          <div className="font-semibold mb-0.5" style={{ color }}>
            {title}
          </div>
        )}
        <div style={{ color: 'var(--dl-ink)' }}>{children}</div>
      </div>
    </div>
  );
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'amber' | 'danger' | 'success';
}> = ({ children, tone = 'neutral' }) => {
  const map = {
    neutral: { bg: 'var(--dl-surface-alt)', color: 'var(--dl-ink-muted)', border: 'var(--dl-border)' },
    accent: { bg: 'var(--dl-accent-soft)', color: 'var(--dl-accent)', border: 'transparent' },
    amber: { bg: 'rgba(245, 158, 11, 0.14)', color: 'var(--dl-amber)', border: 'transparent' },
    danger: { bg: 'rgba(239, 68, 68, 0.14)', color: 'var(--dl-danger)', border: 'transparent' },
    success: { bg: 'rgba(34, 197, 94, 0.14)', color: '#16a34a', border: 'transparent' },
  }[tone];

  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap"
      style={{ backgroundColor: map.bg, color: map.color, border: `1px solid ${map.border}` }}
    >
      {children}
    </span>
  );
};
