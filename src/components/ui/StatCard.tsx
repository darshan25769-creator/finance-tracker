import clsx from 'clsx';

type AccentColor = 'green' | 'amber' | 'red' | 'blue' | 'purple';

const colorMap: Record<AccentColor, string> = {
  green: 'var(--accent-green)',
  amber: 'var(--accent-amber)',
  red: 'var(--accent-red)',
  blue: 'var(--accent-blue)',
  purple: 'var(--accent-purple)',
};

interface StatCardProps {
  label: string;
  value: string;
  subtext?: string;
  color?: AccentColor;
  className?: string;
}

export default function StatCard({ label, value, subtext, color = 'green', className }: StatCardProps) {
  return (
    <div
      className={clsx('card', className)}
      style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
    >
      <span
        style={{
          fontSize: 10,
          letterSpacing: '0.12em',
          color: 'var(--text-muted)',
          fontFamily: 'IBM Plex Mono, monospace',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontFamily: 'IBM Plex Mono, monospace',
          fontSize: 26,
          fontWeight: 600,
          color: colorMap[color],
          lineHeight: 1.2,
          letterSpacing: '-0.02em',
        }}
      >
        {value}
      </span>
      {subtext && (
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
          {subtext}
        </span>
      )}
    </div>
  );
}
