type BadgeVariant = 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'muted';

const styles: Record<BadgeVariant, { color: string; bg: string }> = {
  green:  { color: 'var(--accent-green)',  bg: 'rgba(0,229,160,0.12)' },
  amber:  { color: 'var(--accent-amber)',  bg: 'rgba(245,166,35,0.12)' },
  red:    { color: 'var(--accent-red)',    bg: 'rgba(255,77,77,0.12)' },
  blue:   { color: 'var(--accent-blue)',   bg: 'rgba(77,159,255,0.12)' },
  purple: { color: 'var(--accent-purple)', bg: 'rgba(192,132,252,0.12)' },
  muted:  { color: 'var(--text-muted)',    bg: 'rgba(74,74,94,0.2)' },
};

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

export default function Badge({ label, variant = 'muted' }: BadgeProps) {
  const { color, bg } = styles[variant];
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 500,
        letterSpacing: '0.03em',
        color,
        background: bg,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );
}
