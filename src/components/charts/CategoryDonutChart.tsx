import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { Transaction } from '../../types';
import { formatINR } from '../../utils/formatters';
import { getCatColor } from '../../utils/categories';

interface Slice {
  name: string;
  value: number;
  color: string;
}

function buildSlices(transactions: Transaction[]): Slice[] {
  const bycat: Record<string, number> = {};
  transactions
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      bycat[t.category] = (bycat[t.category] || 0) + t.amount;
    });
  return Object.entries(bycat)
    .sort(([, a], [, b]) => b - a)
    .map(([name, value]) => ({ name, value, color: getCatColor(name) }));
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload: Slice }>;
}

function CustomTooltip({ active, payload }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const { name, value, color } = payload[0].payload;
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '8px 12px',
        fontSize: 12,
        fontFamily: 'IBM Plex Mono, monospace',
        pointerEvents: 'none',
      }}
    >
      <span style={{ color }}>{name}</span>
      <span style={{ color: 'var(--text-primary)', marginLeft: 8 }}>{formatINR(value)}</span>
    </div>
  );
}

interface Props {
  transactions: Transaction[];
}

export default function CategoryDonutChart({ transactions }: Props) {
  const slices = buildSlices(transactions);
  const total  = slices.reduce((s, x) => s + x.value, 0);

  if (slices.length === 0) {
    return (
      <div style={{ height: 260, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        No expense data yet
      </div>
    );
  }

  const col1 = slices.filter((_, i) => i % 2 === 0);
  const col2 = slices.filter((_, i) => i % 2 === 1);

  return (
    <div>
      {/* Chart + overlay center label */}
      <div style={{ position: 'relative' }}>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={slices}
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={90}
              paddingAngle={2}
              dataKey="value"
              strokeWidth={0}
            >
              {slices.map((s) => (
                <Cell key={s.name} fill={s.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        {/* Center text overlay — sits in the donut hole */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            pointerEvents: 'none',
            lineHeight: 1.2,
          }}
        >
          <div
            style={{
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: 15,
              fontWeight: 700,
              color: 'var(--text-primary)',
              whiteSpace: 'nowrap',
            }}
          >
            {formatINR(total)}
          </div>
          <div
            style={{
              fontFamily: 'IBM Plex Mono, monospace',
              fontSize: 9,
              color: 'var(--text-muted)',
              letterSpacing: '0.1em',
              marginTop: 3,
            }}
          >
            TOTAL
          </div>
        </div>
      </div>

      {/* Legend — 2 columns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 12px', marginTop: 6 }}>
        {[col1, col2].map((col, ci) => (
          <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {col.map((s) => (
              <div key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
                <span
                  style={{
                    width: 8, height: 8, borderRadius: 2,
                    background: s.color, flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    color: 'var(--text-secondary)', flex: 1,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}
                >
                  {s.name}
                </span>
                <span
                  style={{
                    color: 'var(--text-muted)',
                    fontFamily: 'IBM Plex Mono, monospace',
                    fontSize: 10,
                    flexShrink: 0,
                  }}
                >
                  {formatINR(s.value)}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
