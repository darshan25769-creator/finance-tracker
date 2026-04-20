import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { Transaction } from '../../types';
import { formatINR } from '../../utils/formatters';

interface DayPoint {
  label: string;   // "Apr 1"
  income: number;
  expense: number;
}

function buildChartData(transactions: Transaction[]): DayPoint[] {
  const points: DayPoint[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const dayTxs = transactions.filter((t) => t.date === key);
    const income  = dayTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = dayTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    points.push({ label, income, expense });
  }
  return points;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 8,
        padding: '10px 14px',
        fontSize: 12,
        fontFamily: 'IBM Plex Mono, monospace',
        minWidth: 150,
      }}
    >
      <div style={{ color: 'var(--text-secondary)', marginBottom: 6 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color, display: 'flex', justifyContent: 'space-between', gap: 16 }}>
          <span style={{ textTransform: 'capitalize' }}>{p.name}</span>
          <span>{formatINR(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

interface Props {
  transactions: Transaction[];
}

export default function SpendingTrendChart({ transactions }: Props) {
  const data = buildChartData(transactions);

  // Show every 5th label to avoid crowding
  const tickFormatter = (_: string, idx: number) =>
    idx % 5 === 0 ? data[idx]?.label ?? '' : '';

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 4, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#00e5a0" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#00e5a0" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%"  stopColor="#ff4d4d" stopOpacity={0.25} />
            <stop offset="95%" stopColor="#ff4d4d" stopOpacity={0} />
          </linearGradient>
        </defs>

        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />

        <XAxis
          dataKey="label"
          tickFormatter={tickFormatter}
          tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <YAxis
          tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
          tick={{ fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
          axisLine={false}
          tickLine={false}
          width={48}
        />

        <Tooltip content={<CustomTooltip />} />

        <Area
          type="monotone"
          dataKey="income"
          stroke="#00e5a0"
          strokeWidth={2}
          fill="url(#incomeGrad)"
          dot={false}
          activeDot={{ r: 4, fill: '#00e5a0' }}
        />
        <Area
          type="monotone"
          dataKey="expense"
          stroke="#ff4d4d"
          strokeWidth={2}
          fill="url(#expenseGrad)"
          dot={false}
          activeDot={{ r: 4, fill: '#ff4d4d' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
