type BarColor = 'green' | 'amber' | 'red';

const colorMap: Record<BarColor, string> = {
  green: 'var(--accent-green)',
  amber: 'var(--accent-amber)',
  red: 'var(--accent-red)',
};

interface ProgressBarProps {
  value: number;   // 0–100
  color?: BarColor;
  height?: number;
}

export default function ProgressBar({ value, color = 'green', height = 6 }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      style={{
        width: '100%',
        height,
        borderRadius: height,
        background: 'var(--bg-input)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          height: '100%',
          width: `${clamped}%`,
          borderRadius: height,
          background: colorMap[color],
          transition: 'width 0.5s ease',
        }}
      />
    </div>
  );
}
