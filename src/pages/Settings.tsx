import { useState, useEffect } from 'react';
import { Download, Trash2, Smartphone, Save } from 'lucide-react';
import { useSettings } from '../hooks/useSettings';
import { useTransactions } from '../hooks/useTransactions';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { formatINR } from '../utils/formatters';
import { showToast } from '../components/ui/Toast';
import Modal from '../components/ui/Modal';

// ─── expense category list ─────────────────────────────────────────────────────
const EXPENSE_CATS = [
  'Food & Dining', 'Transport', 'Shopping', 'Entertainment',
  'Health & Wellness', 'Utilities & Bills', 'Education', 'Personal Care',
  'Social/Outing', 'Investment', 'Groceries', 'Other',
];

// ─── helpers ──────────────────────────────────────────────────────────────────
function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--accent-green)', fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600, marginBottom: 16 }}>
      {children}
    </div>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '20px 24px', marginBottom: 16, ...style }}>
      {children}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'IBM Plex Mono, monospace', marginBottom: 6 }}>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border)',
  borderRadius: 8, height: 40, padding: '0 12px', color: 'var(--text-primary)',
  fontFamily: 'DM Sans, sans-serif', fontSize: 14, outline: 'none',
};

function ToggleRow({
  label, sublabel, checked, onChange, accentColor = 'var(--accent-green)',
}: {
  label: string; sublabel?: string; checked: boolean;
  onChange: (v: boolean) => void; accentColor?: string;
}) {
  return (
    <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', padding: '12px 0', borderBottom: '1px solid var(--border-light)' }}>
      <div>
        <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>{label}</div>
        {sublabel && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{sublabel}</div>}
      </div>
      <div
        onClick={e => { e.preventDefault(); onChange(!checked); }}
        style={{ width: 40, height: 22, borderRadius: 11, position: 'relative', flexShrink: 0, marginLeft: 16, transition: 'background 0.2s', background: checked ? accentColor : 'var(--bg-input)', border: `1px solid ${checked ? accentColor : 'var(--border)'}`, cursor: 'pointer' }}
      >
        <div style={{ position: 'absolute', top: 2, left: checked ? 19 : 2, width: 16, height: 16, borderRadius: '50%', background: checked ? '#000' : 'var(--text-muted)', transition: 'left 0.2s' }} />
      </div>
    </label>
  );
}

// ─── page ─────────────────────────────────────────────────────────────────────
export default function Settings() {
  const { data: settings, isLoading, updateSettings, isUpdating } = useSettings();
  const { data: allTxs = [] } = useTransactions();
  const { canInstall, install, installed } = usePWAInstall();

  // Local form state (seeded from settings once loaded)
  const [name,          setName]          = useState('');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [savingsGoal,   setSavingsGoal]   = useState(20);    // percent 10-80
  const [impulseLimit,  setImpulseLimit]  = useState('');
  const [catBudgets,    setCatBudgets]    = useState<Record<string, string>>({});
  const [alerts,        setAlerts]        = useState({ overspend: true, impulse: true, goalMilestone: true });
  const [customRule,    setCustomRule]    = useState('');
  const [customRules,   setCustomRules]   = useState<string[]>([]);

  // Delete confirm modal
  const [showReset, setShowReset] = useState(false);

  // Seed form from loaded settings
  useEffect(() => {
    if (!settings) return;
    setName(settings.name ?? '');
    setMonthlyIncome(settings.monthlyIncome > 0 ? String(settings.monthlyIncome) : '');
    setSavingsGoal(Math.round((settings.savingsGoal ?? 0.2) * 100));
    setImpulseLimit(settings.impulseLimit > 0 ? String(settings.impulseLimit) : '');
    const budgetStrings: Record<string, string> = {};
    EXPENSE_CATS.forEach(cat => {
      budgetStrings[cat] = settings.categoryBudgets?.[cat] ? String(settings.categoryBudgets[cat]) : '';
    });
    setCatBudgets(budgetStrings);
    setAlerts(settings.alerts ?? { overspend: true, impulse: true, goalMilestone: true });
    setCustomRules(settings.customRules ?? []);
  }, [settings]);

  function handleSave() {
    const budgets: Record<string, number> = {};
    Object.entries(catBudgets).forEach(([cat, val]) => {
      const n = parseFloat(val);
      if (n > 0) budgets[cat] = n;
    });
    updateSettings({
      name: name.trim(),
      monthlyIncome: parseFloat(monthlyIncome) || 0,
      savingsGoal: savingsGoal / 100,
      impulseLimit: parseFloat(impulseLimit) || 0,
      categoryBudgets: budgets,
      alerts,
      customRules,
    }, {
      onSuccess: () => showToast('Settings saved'),
      onError:   () => showToast('Failed to save settings', 'error'),
    });
  }

  // ── Export CSV ──
  function exportCSV() {
    const header = 'Date,Time,Type,Amount,Category,Payment,Reason,Notes,Regret,RuleBreak';
    const rows = allTxs.map(t => [
      t.date, t.time, t.type, t.amount, `"${t.category}"`,
      t.paymentMode, t.reason, `"${t.notes ?? ''}"`,
      t.regret ? 'yes' : 'no', t.ruleBreak ? 'yes' : 'no',
    ].join(','));
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-tracker-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${allTxs.length} transactions`);
  }

  // ── Export JSON ──
  function exportJSON() {
    const blob = new Blob([JSON.stringify(allTxs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `finance-tracker-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${allTxs.length} transactions`);
  }

  // ── Reset ──
  function handleReset() {
    // Clear sessionStorage + localStorage caches
    Object.keys(sessionStorage).forEach(k => { if (k.startsWith('ft_')) sessionStorage.removeItem(k); });
    Object.keys(localStorage).forEach(k => { if (k.startsWith('ft_')) localStorage.removeItem(k); });
    setShowReset(false);
    showToast('App data cleared — reload to start fresh');
    setTimeout(() => window.location.reload(), 1200);
  }

  // ── Add custom rule ──
  function addRule() {
    const r = customRule.trim();
    if (!r) return;
    setCustomRules(prev => [...prev, r]);
    setCustomRule('');
  }

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><div><h1 className="page-title">Settings</h1></div></div>
        {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 80, borderRadius: 12, marginBottom: 16 }} />)}
      </div>
    );
  }

  const savingsAmount = monthlyIncome ? formatINR(parseFloat(monthlyIncome) * savingsGoal / 100) : null;

  return (
    <div style={{ maxWidth: 600 }}>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">S to open from anywhere</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave} disabled={isUpdating}>
          <Save size={14} /> {isUpdating ? 'Saving…' : 'Save Changes'}
        </button>
      </div>

      {/* ── Profile ── */}
      <Card>
        <SectionTitle>Profile</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
          <div>
            <FieldLabel>Your Name</FieldLabel>
            <input style={inputStyle} type="text" placeholder="e.g. Darshan" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div>
            <FieldLabel>Monthly Income (₹)</FieldLabel>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
              <span style={{ padding: '0 10px', fontFamily: 'IBM Plex Mono, monospace', fontSize: 14, fontWeight: 700, color: 'var(--accent-green)' }}>₹</span>
              <input
                style={{ flex: 1, height: 40, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'IBM Plex Mono, monospace', fontSize: 14, color: 'var(--text-primary)' }}
                type="text" inputMode="decimal" placeholder="0"
                value={monthlyIncome}
                onChange={e => setMonthlyIncome(e.target.value.replace(/[^0-9.]/g, ''))}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* ── Savings Goal ── */}
      <Card>
        <SectionTitle>Savings Goal</SectionTitle>
        <div style={{ marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Save <strong style={{ color: 'var(--accent-green)', fontFamily: 'IBM Plex Mono, monospace' }}>{savingsGoal}%</strong> of monthly income</span>
          {savingsAmount && <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 12, color: 'var(--text-muted)' }}>≈ {savingsAmount}/mo</span>}
        </div>
        <input
          type="range" min={10} max={80} step={5} value={savingsGoal}
          onChange={e => setSavingsGoal(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--accent-green)', cursor: 'pointer' }}
        />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', fontFamily: 'IBM Plex Mono, monospace', marginTop: 4 }}>
          <span>10%</span><span>80%</span>
        </div>
      </Card>

      {/* ── Impulse Limit ── */}
      <Card>
        <SectionTitle>Impulse Spending Limit</SectionTitle>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
          Get alerted when any single impulse purchase exceeds this amount.
        </p>
        <div>
          <FieldLabel>Max Impulse Purchase (₹)</FieldLabel>
          <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', maxWidth: 220 }}>
            <span style={{ padding: '0 10px', fontFamily: 'IBM Plex Mono, monospace', fontSize: 14, fontWeight: 700, color: 'var(--accent-amber)' }}>₹</span>
            <input
              style={{ flex: 1, height: 40, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'IBM Plex Mono, monospace', fontSize: 14, color: 'var(--text-primary)' }}
              type="text" inputMode="decimal" placeholder="0"
              value={impulseLimit}
              onChange={e => setImpulseLimit(e.target.value.replace(/[^0-9.]/g, ''))}
            />
          </div>
        </div>
      </Card>

      {/* ── Category Budgets ── */}
      <Card>
        <SectionTitle>Category Budgets</SectionTitle>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
          Set monthly spending limits per category. Leave blank to skip.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
          {EXPENSE_CATS.map(cat => (
            <div key={cat}>
              <FieldLabel>{cat}</FieldLabel>
              <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                <span style={{ padding: '0 8px', fontFamily: 'IBM Plex Mono, monospace', fontSize: 12, fontWeight: 600, color: 'var(--text-muted)' }}>₹</span>
                <input
                  style={{ flex: 1, height: 36, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'IBM Plex Mono, monospace', fontSize: 13, color: 'var(--text-primary)', paddingRight: 8 }}
                  type="text" inputMode="decimal" placeholder="no limit"
                  value={catBudgets[cat] ?? ''}
                  onChange={e => setCatBudgets(prev => ({ ...prev, [cat]: e.target.value.replace(/[^0-9.]/g, '') }))}
                />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Alerts ── */}
      <Card>
        <SectionTitle>Alerts & Notifications</SectionTitle>
        <ToggleRow
          label="Budget Overspend Alert"
          sublabel="Warn when a category hits 80% of its budget"
          checked={alerts.overspend}
          onChange={v => setAlerts(a => ({ ...a, overspend: v }))}
        />
        <ToggleRow
          label="Impulse Spend Alert"
          sublabel="Flag transactions marked as impulse"
          checked={alerts.impulse}
          onChange={v => setAlerts(a => ({ ...a, impulse: v }))}
          accentColor="var(--accent-amber)"
        />
        <ToggleRow
          label="Goal Milestone Alert"
          sublabel="Celebrate when you hit 50% and 100% of a goal"
          checked={alerts.goalMilestone}
          onChange={v => setAlerts(a => ({ ...a, goalMilestone: v }))}
        />
      </Card>

      {/* ── Custom Rules ── */}
      <Card>
        <SectionTitle>Custom Rules</SectionTitle>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14 }}>
          Personal finance rules you want to follow. Helps with self-accountability.
        </p>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            style={{ ...inputStyle, flex: 1 }}
            type="text"
            placeholder="e.g. No eating out more than 3x per week"
            value={customRule}
            onChange={e => setCustomRule(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addRule(); } }}
          />
          <button className="btn btn-secondary btn-sm" onClick={addRule} style={{ flexShrink: 0 }}>Add</button>
        </div>
        {customRules.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {customRules.map((rule, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 12px', background: 'var(--bg-input)', borderRadius: 8, border: '1px solid var(--border)' }}>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  <span style={{ color: 'var(--accent-green)', marginRight: 8, fontFamily: 'IBM Plex Mono, monospace', fontSize: 11 }}>{i + 1}.</span>
                  {rule}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomRules(prev => prev.filter((_, j) => j !== i))}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0 4px', lineHeight: 1, fontSize: 14 }}
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* ── App ── */}
      <Card>
        <SectionTitle>App</SectionTitle>

        {/* PWA Install */}
        {!installed && canInstall && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--border-light)' }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>Install App</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Add to home screen for offline access</div>
            </div>
            <button className="btn btn-primary btn-sm" onClick={install}>
              <Smartphone size={13} /> Install
            </button>
          </div>
        )}
        {installed && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 0', borderBottom: '1px solid var(--border-light)', color: 'var(--accent-green)', fontSize: 13 }}>
            <Smartphone size={16} /> App installed ✓
          </div>
        )}

        {/* Export */}
        <div style={{ padding: '14px 0', borderBottom: '1px solid var(--border-light)' }}>
          <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, marginBottom: 8 }}>Export Data</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={exportCSV}>
              <Download size={13} /> Export CSV
            </button>
            <button className="btn btn-secondary btn-sm" onClick={exportJSON}>
              <Download size={13} /> Export JSON
            </button>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>
            {allTxs.length} transactions on record
          </div>
        </div>

        {/* Reset */}
        <div style={{ paddingTop: 14 }}>
          <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, marginBottom: 6 }}>Reset App Data</div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 10 }}>Clears all cached AI responses and local state. Does not delete transactions.</div>
          <button className="btn btn-danger btn-sm" onClick={() => setShowReset(true)}>
            <Trash2 size={13} /> Reset Cache
          </button>
        </div>
      </Card>

      {/* ── Reset Confirm Modal ── */}
      <Modal
        isOpen={showReset}
        onClose={() => setShowReset(false)}
        title="Reset App Data"
        width={380}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowReset(false)}>Cancel</button>
            <button className="btn btn-danger btn-sm" onClick={handleReset}>Reset & Reload</button>
          </div>
        }
      >
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          This will clear all cached AI summaries, daily insights, and local state.
          Your transactions and settings data will <strong style={{ color: 'var(--text-primary)' }}>not</strong> be deleted.
          The page will reload after reset.
        </p>
      </Modal>
    </div>
  );
}
