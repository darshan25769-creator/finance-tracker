interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sublabel?: string;
}

export default function Toggle({ checked, onChange, label, sublabel }: ToggleProps) {
  return (
    <label
      style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', userSelect: 'none' }}
    >
      <div
        onClick={() => onChange(!checked)}
        style={{
          position: 'relative', width: 40, height: 22, borderRadius: 11,
          background: checked ? 'var(--accent-green)' : 'var(--bg-input)',
          border: `1px solid ${checked ? 'var(--accent-green)' : 'var(--border)'}`,
          transition: 'background 0.2s, border-color 0.2s',
          flexShrink: 0,
        }}
      >
        <div style={{
          position: 'absolute',
          top: 2, left: checked ? 19 : 2,
          width: 16, height: 16,
          borderRadius: '50%',
          background: checked ? '#000' : 'var(--text-muted)',
          transition: 'left 0.2s',
        }} />
      </div>
      <div>
        <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{label}</div>
        {sublabel && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sublabel}</div>}
      </div>
    </label>
  );
}
