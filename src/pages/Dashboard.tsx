import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useTransactions } from '../hooks/useTransactions';
import { useSettings } from '../hooks/useSettings';
import { formatINR, formatDate, calculateHealthScore } from '../utils/formatters';
import { getCatIcon } from '../utils/categories';
import Card from '../components/ui/Card';
import StatCard from '../components/ui/StatCard';
import ProgressBar from '../components/ui/ProgressBar';
import Badge from '../components/ui/Badge';
import SpendingTrendChart from '../components/charts/SpendingTrendChart';
import CategoryDonutChart from '../components/charts/CategoryDonutChart';
import WeeklySummaryCard from '../components/ai/WeeklySummaryCard';
import InsightBanner from '../components/ai/InsightBanner';
import type { Transaction, Settings } from '../types';

// ─── helpers ────────────────────────────────────────────────────────────────

function currentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function deriveStats(txs: Transaction[], settings: Settings) {
  const month = currentMonthKey();
  const monthTxs = txs.filter((t) => t.date.startsWith(month));

  const balance        = txs.reduce((s, t) => t.type === 'income' ? s + t.amount : s - t.amount, 0);
  const monthIn        = monthTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const monthOut       = monthTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const monthExpCount  = monthTxs.filter((t) => t.type === 'expense').length;
  const health         = calculateHealthScore(txs, settings);
  const recent         = [...txs].sort((a, b) =>
    `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`)
  ).slice(0, 5);

  // savings vs goal
  const targetSaved = settings.monthlyIncome * (settings.savingsGoal / 100);
  const actualSaved = Math.max(0, monthIn - monthOut);
  const savingsPct  = targetSaved > 0 ? Math.round((actualSaved / targetSaved) * 100) : 0;

  // budget alerts: categories at >80 % of limit
  const spent: Record<string, number> = {};
  monthTxs.filter((t) => t.type === 'expense').forEach((t) => {
    spent[t.category] = (spent[t.category] || 0) + t.amount;
  });
  const budgetAlerts = Object.entries(settings.categoryBudgets)
    .map(([cat, budget]) => ({
      cat,
      budget,
      spentAmt: spent[cat] || 0,
      pct: budget > 0 ? Math.round(((spent[cat] || 0) / budget) * 100) : 0,
    }))
    .filter((x) => x.pct >= 80)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);

  return { balance, monthIn, monthOut, monthExpCount, health, recent, savingsPct, actualSaved, targetSaved, budgetAlerts };
}

// ─── reason → badge variant ──────────────────────────────────────────────────
type BV = 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'muted';
const reasonVariant: Record<string, BV> = {
  Need: 'blue', Want: 'amber', Impulse: 'red', Social: 'purple', Habit: 'green',
};

// ─── skeleton block ──────────────────────────────────────────────────────────
function Sk({ w = '100%', h = 20, r = 6 }: { w?: string | number; h?: number; r?: number }) {
  return (
    <div
      className="skeleton"
      style={{ width: w, height: h, borderRadius: r, flexShrink: 0 }}
    />
  );
}

// ─── component ───────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { data: txs = [],  isLoading: txLoading }  = useTransactions();
  const { data: settings,  isLoading: stLoading }  = useSettings();

  const loading = txLoading || stLoading;

  const stats = useMemo(
    () => (txs.length && settings ? deriveStats(txs, settings) : null),
    [txs, settings]
  );

  const balanceColor =
    !stats ? 'green'
    : stats.balance >= 50000 ? 'green'
    : stats.balance >= 10000 ? 'amber'
    : 'red';

  const healthColor =
    !stats ? 'green'
    : stats.health.score >= 70 ? 'green'
    : stats.health.score >= 40 ? 'amber'
    : 'red';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ── Page header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 20, fontWeight: 700 }}>
            Dashboard
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <Link
          to="/add"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '0 16px', height: 38, borderRadius: 8,
            background: 'var(--accent-green)', color: '#000',
            fontWeight: 600, fontSize: 13, textDecoration: 'none',
          }}
        >
          + Add
        </Link>
      </div>

      {/* ── Row 1: Stat cards ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 16,
      }}>
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Sk h={10} w="50%" />
              <Sk h={32} w="75%" />
              <Sk h={10} w="60%" />
            </div>
          ))
        ) : stats ? (
          <>
            <StatCard
              label="Current Balance"
              value={formatINR(stats.balance)}
              subtext="All time net"
              color={balanceColor}
            />
            <StatCard
              label="Month Earned"
              value={formatINR(stats.monthIn)}
              subtext={currentMonthKey().replace('-', ' / ')}
              color="green"
            />
            <StatCard
              label="Month Spent"
              value={formatINR(stats.monthOut)}
              subtext={`${stats.monthExpCount} expense${stats.monthExpCount !== 1 ? 's' : ''} this month`}
              color="red"
            />
            <StatCard
              label="Health Score"
              value={`${stats.health.score}/100`}
              subtext={`Grade ${stats.health.grade}`}
              color={healthColor}
            />
          </>
        ) : null}
      </div>

      {/* ── AI: Insight Banner (once per day, cached) ── */}
      {!loading && txs.length > 0 && settings && (
        <InsightBanner transactions={txs} settings={settings} />
      )}

      {/* ── AI: Weekly Summary Card ── */}
      {!loading && txs.length > 0 && settings && (
        <WeeklySummaryCard transactions={txs} settings={settings} />
      )}

      {/* ── Row 2: Charts ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: 16,
      }}>
        <Card title="30-Day Trend">
          {loading
            ? <Sk h={220} r={8} />
            : <SpendingTrendChart transactions={txs} />}
        </Card>

        <Card title="Spend by Category">
          {loading
            ? <Sk h={260} r={8} />
            : <CategoryDonutChart transactions={txs} />}
        </Card>
      </div>

      {/* ── Row 3: Recent Transactions ── */}
      <Card title="Recent Transactions">
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <Sk h={36} w={36} r={8} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <Sk h={12} w="50%" />
                  <Sk h={10} w="30%" />
                </div>
                <Sk h={14} w={70} />
              </div>
            ))}
          </div>
        ) : stats?.recent.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No transactions yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {stats?.recent.map((tx, i) => (
              <div
                key={tx.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '12px 0',
                  borderTop: i > 0 ? '1px solid var(--border-light)' : 'none',
                }}
              >
                {/* Icon */}
                <div style={{
                  width: 36, height: 36, borderRadius: 8, flexShrink: 0,
                  background: tx.type === 'income' ? 'rgba(0,229,160,0.1)' : 'rgba(255,77,77,0.1)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
                }}>
                  {getCatIcon(tx.category)}
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', marginBottom: 3 }}>
                    {tx.category}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatDate(tx.date)}</span>
                    <Badge label={tx.reason} variant={reasonVariant[tx.reason] ?? 'muted'} />
                    {tx.regret && <Badge label="Regret" variant="red" />}
                  </div>
                </div>

                {/* Amount */}
                <div style={{
                  fontFamily: 'IBM Plex Mono, monospace',
                  fontSize: 14,
                  fontWeight: 600,
                  color: tx.type === 'income' ? 'var(--accent-green)' : 'var(--accent-red)',
                  flexShrink: 0,
                }}>
                  {tx.type === 'income' ? '+' : '−'}{formatINR(tx.amount)}
                </div>
              </div>
            ))}

            <Link
              to="/ledger"
              style={{
                marginTop: 12,
                fontSize: 12,
                color: 'var(--accent-green)',
                textDecoration: 'none',
                textAlign: 'center',
                padding: '8px 0',
                borderTop: '1px solid var(--border-light)',
                letterSpacing: '0.06em',
              }}
            >
              VIEW ALL TRANSACTIONS →
            </Link>
          </div>
        )}
      </Card>

      {/* ── Row 4: Savings + Budget Alerts ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 16,
      }}>

        {/* Savings Progress */}
        <Card title="Savings Goal">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Sk h={12} w="60%" />
              <Sk h={6} />
              <Sk h={10} w="40%" />
            </div>
          ) : stats ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {settings?.savingsGoal ?? 0}% monthly target
                </span>
                <span style={{
                  fontFamily: 'IBM Plex Mono, monospace',
                  fontSize: 22,
                  fontWeight: 700,
                  color: stats.savingsPct >= 100
                    ? 'var(--accent-green)'
                    : stats.savingsPct >= 50
                    ? 'var(--accent-amber)'
                    : 'var(--accent-red)',
                }}>
                  {Math.min(stats.savingsPct, 100)}%
                </span>
              </div>

              <ProgressBar
                value={stats.savingsPct}
                color={stats.savingsPct >= 100 ? 'green' : stats.savingsPct >= 50 ? 'amber' : 'red'}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                <span>{formatINR(stats.actualSaved)} saved</span>
                <span>target {formatINR(stats.targetSaved)}</span>
              </div>

              {/* Health pillars */}
              <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {[
                  { label: 'Savings Rate',   pts: stats.health.pillars.savingsRate,    max: 30, color: '#00e5a0' as const },
                  { label: 'Budget Control', pts: stats.health.pillars.budgetAdherence,max: 30, color: '#4d9fff' as const },
                  { label: 'Consistency',    pts: stats.health.pillars.consistency,    max: 20, color: '#c084fc' as const },
                  { label: 'Buffer',         pts: stats.health.pillars.impulseControl, max: 20, color: '#f5a623' as const },
                ].map(({ label, pts, max, color }) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-secondary)', width: 110, flexShrink: 0 }}>{label}</span>
                    <div style={{ flex: 1, height: 4, borderRadius: 4, background: 'var(--bg-input)' }}>
                      <div style={{
                        height: '100%', borderRadius: 4,
                        width: `${(pts / max) * 100}%`,
                        background: color,
                        transition: 'width 0.5s ease',
                      }} />
                    </div>
                    <span style={{
                      fontFamily: 'IBM Plex Mono, monospace',
                      fontSize: 11,
                      color: 'var(--text-muted)',
                      width: 44,
                      textAlign: 'right',
                    }}>
                      {pts}/{max}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Card>

        {/* Budget Alerts */}
        <Card title="Budget Alerts">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {[0, 1, 2].map((i) => <Sk key={i} h={52} r={8} />)}
            </div>
          ) : stats?.budgetAlerts.length === 0 ? (
            <div style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', gap: 8, padding: '24px 0',
            }}>
              <span style={{ fontSize: 28 }}>✓</span>
              <p style={{ color: 'var(--accent-green)', fontSize: 13, fontWeight: 600 }}>All budgets on track!</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center' }}>
                No category has exceeded 80% of its limit this month.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {stats?.budgetAlerts.map(({ cat, budget, spentAmt, pct }) => {
                const over = pct >= 100;
                const color = over ? 'var(--accent-red)' : 'var(--accent-amber)';
                const bg    = over ? 'rgba(255,77,77,0.07)' : 'rgba(245,166,35,0.07)';
                const border= over ? 'rgba(255,77,77,0.25)' : 'rgba(245,166,35,0.25)';
                return (
                  <div
                    key={cat}
                    style={{
                      background: bg,
                      border: `1px solid ${border}`,
                      borderRadius: 8,
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 7,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>{getCatIcon(cat)}</span> {cat}
                      </span>
                      <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 12, fontWeight: 700, color }}>
                        {pct}%
                      </span>
                    </div>
                    <ProgressBar
                      value={pct}
                      color={over ? 'red' : 'amber'}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)' }}>
                      <span>{formatINR(spentAmt)} spent</span>
                      <span>limit {formatINR(budget)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
