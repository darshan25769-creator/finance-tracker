import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAddTransaction, useTransactions } from '../hooks/useTransactions';
import { useAutoCategory } from '../hooks/useAutoCategory';
import { formatINR } from '../utils/formatters';
import { showToast } from '../components/ui/Toast';

// ─── constants ────────────────────────────────────────────────────────────────
const EXPENSE_CATS = [
  { v: 'Food & Dining',   i: '🍽' }, { v: 'Transport',       i: '🚗' },
  { v: 'Shopping',        i: '🛍' }, { v: 'Entertainment',   i: '🎬' },
  { v: 'Health & Wellness', i: '💊' }, { v: 'Utilities & Bills', i: '⚡' },
  { v: 'Education',       i: '📚' }, { v: 'Personal Care',   i: '💆' },
  { v: 'Social/Outing',  i: '🥂' }, { v: 'Investment',      i: '💹' },
  { v: 'Groceries',      i: '🛒' }, { v: 'Other',           i: '💼' },
];
const INCOME_CATS = [
  { v: 'Salary',          i: '💰' }, { v: 'Freelance Payment', i: '💼' },
  { v: 'Client Project',  i: '📋' }, { v: 'Investment Returns', i: '📈' },
  { v: 'Gift/Transfer',   i: '🎁' }, { v: 'Other Income',    i: '₹' },
];
const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank Transfer', 'EMI'];
const REASONS       = ['Need', 'Want', 'Impulse', 'Investment', 'Bill'];

function today() {
  return new Date().toISOString().split('T')[0];
}
function nowTime() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

// ─── chip row / grid ──────────────────────────────────────────────────────────
function ChipGroup({ options, value, onChange }: {
  options: { v: string; i?: string }[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="chip-group">
      {options.map(o => (
        <button
          key={o.v}
          type="button"
          className={`chip${value === o.v ? ' selected' : ''}`}
          onClick={() => onChange(o.v)}
        >
          {o.i && <span>{o.i}</span>}
          {o.v}
        </button>
      ))}
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'IBM Plex Mono, monospace', marginBottom: 8 }}>
      {children}
    </div>
  );
}

// ─── page ─────────────────────────────────────────────────────────────────────
export default function AddTransaction() {
  const navigate = useNavigate();
  const { mutate: addTx, isPending } = useAddTransaction();
  const { data: allTxs = [] } = useTransactions();
  const { categorise, suggestion, isLoading: aiLoading, clearSuggestion } = useAutoCategory();

  const amountRef = useRef<HTMLInputElement>(null);

  // Form state
  const [type,        setType]        = useState<'expense' | 'income'>('expense');
  const [amount,      setAmount]      = useState('');
  const [category,    setCategory]    = useState('');
  const [payment,     setPayment]     = useState('UPI');
  const [reason,      setReason]      = useState('Need');
  const [date,        setDate]        = useState(today());
  const [time,        setTime]        = useState(nowTime());
  const [notes,       setNotes]       = useState('');
  const [regret,      setRegret]      = useState(false);
  const [ruleBreak,   setRuleBreak]   = useState(false);
  const [aiOverridden, setAiOverridden] = useState(false);
  const [error,       setError]       = useState('');

  // Auto-focus amount on mount
  useEffect(() => { amountRef.current?.focus(); }, []);

  // AI auto-category when notes >= 3 chars
  useEffect(() => {
    if (notes.length >= 3) categorise(notes, parseFloat(amount) || 0);
    else clearSuggestion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notes, amount]);

  // Auto-fill category when AI is highly confident
  useEffect(() => {
    if (suggestion?.autoFilled && !aiOverridden) {
      setCategory(suggestion.category);
    }
  }, [suggestion, aiOverridden]);

  // Reset category when type switches
  useEffect(() => { setCategory(''); setAiOverridden(false); clearSuggestion(); }, [type]);

  // Running balance
  const currentBalance = allTxs.reduce(
    (s, t) => t.type === 'income' ? s + t.amount : s - t.amount, 0
  );
  const parsedAmt = parseFloat(amount) || 0;
  const newBalance = type === 'income'
    ? currentBalance + parsedAmt
    : currentBalance - parsedAmt;

  const cats = type === 'expense' ? EXPENSE_CATS : INCOME_CATS;

  function handleCategorySelect(v: string) {
    setCategory(v);
    setAiOverridden(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!amount || parsedAmt <= 0) { setError('Enter a valid amount.'); return; }
    if (!category)                 { setError('Select a category.'); return; }

    addTx(
      { type, amount: parsedAmt, category, paymentMode: payment, reason, date, time, notes, regret, ruleBreak },
      {
        onSuccess: () => {
          showToast(`${type === 'income' ? 'Income' : 'Expense'} logged — ${formatINR(parsedAmt)}`);
          navigate('/ledger');
        },
        onError: () => setError('Failed to save transaction. Please try again.'),
      }
    );
  }

  return (
    <form onSubmit={handleSubmit} style={{ maxWidth: 560 }}>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Add Transaction</h1>
          <p className="page-subtitle">N to open from anywhere</p>
        </div>
      </div>

      {/* ── Income / Expense toggle ── */}
      <div style={{ display: 'flex', background: 'var(--bg-secondary)', borderRadius: 10, padding: 4, marginBottom: 24, border: '1px solid var(--border)' }}>
        {(['expense','income'] as const).map(t => (
          <button
            key={t}
            type="button"
            onClick={() => setType(t)}
            style={{
              flex: 1, height: 40, borderRadius: 7, border: 'none', cursor: 'pointer',
              fontWeight: 600, fontSize: 13, fontFamily: 'DM Sans, sans-serif',
              transition: 'all 0.15s',
              background: type === t
                ? t === 'expense' ? 'var(--accent-red)' : 'var(--accent-green)'
                : 'transparent',
              color: type === t ? (t === 'expense' ? '#fff' : '#000') : 'var(--text-secondary)',
            }}
          >
            {t === 'expense' ? '↓ Expense' : '↑ Income'}
          </button>
        ))}
      </div>

      {/* ── Amount ── */}
      <div style={{ marginBottom: 24 }}>
        <Label>Amount</Label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
          <span style={{ padding: '0 16px', fontFamily: 'IBM Plex Mono, monospace', fontSize: 26, fontWeight: 700, color: type === 'expense' ? 'var(--accent-red)' : 'var(--accent-green)' }}>₹</span>
          <input
            ref={amountRef}
            type="text"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={e => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
            style={{
              flex: 1, height: 60, background: 'transparent', border: 'none', outline: 'none',
              fontFamily: 'IBM Plex Mono, monospace', fontSize: 28, fontWeight: 700,
              color: 'var(--text-primary)',
            }}
          />
        </div>
      </div>

      {/* ── Notes (triggers AI) ── */}
      <div style={{ marginBottom: 20 }}>
        <Label>Notes / Description{notes.length >= 3 && ' (AI categorising…)'}</Label>
        <input
          className="form-input"
          type="text"
          placeholder="e.g. Swiggy dinner, Ola cab to work…"
          value={notes}
          onChange={e => { setNotes(e.target.value); setAiOverridden(false); }}
        />
        {/* AI suggestion badge */}
        {(suggestion || aiLoading) && (
          <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
            {aiLoading ? (
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>✦ AI thinking…</span>
            ) : suggestion && (
              <>
                <span style={{
                  fontSize: 11, padding: '2px 8px', borderRadius: 10, fontWeight: 600,
                  background: suggestion.confidence > 0.8 ? 'rgba(0,229,160,0.15)' : 'rgba(74,74,94,0.3)',
                  color: suggestion.confidence > 0.8 ? 'var(--accent-green)' : 'var(--text-secondary)',
                }}>
                  {suggestion.confidence > 0.8 ? `AI: ${suggestion.category} ✓` : `AI suggests: ${suggestion.category}`}
                </span>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {Math.round(suggestion.confidence * 100)}% confident
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── Category ── */}
      <div style={{ marginBottom: 20 }}>
        <Label>Category</Label>
        <ChipGroup options={cats} value={category} onChange={handleCategorySelect} />
      </div>

      {/* ── Payment Mode ── */}
      <div style={{ marginBottom: 20 }}>
        <Label>Payment Mode</Label>
        <ChipGroup options={PAYMENT_MODES.map(v => ({ v }))} value={payment} onChange={setPayment} />
      </div>

      {/* ── Reason ── */}
      <div style={{ marginBottom: 20 }}>
        <Label>Reason</Label>
        <ChipGroup options={REASONS.map(v => ({ v }))} value={reason} onChange={setReason} />
      </div>

      {/* ── Date & Time ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 20 }}>
        <div>
          <Label>Date</Label>
          <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>
        <div>
          <Label>Time</Label>
          <input className="form-input" type="time" value={time} onChange={e => setTime(e.target.value)} />
        </div>
      </div>

      {/* ── Toggles ── */}
      {type === 'expense' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>I'll probably regret this</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Mark for impulse analysis</div>
            </div>
            <div
              onClick={() => setRegret(r => !r)}
              style={{ width: 40, height: 22, borderRadius: 11, position: 'relative', flexShrink: 0, transition: 'background 0.2s', background: regret ? 'var(--accent-amber)' : 'var(--bg-input)', border: `1px solid ${regret ? 'var(--accent-amber)' : 'var(--border)'}` }}
            >
              <div style={{ position: 'absolute', top: 2, left: regret ? 19 : 2, width: 16, height: 16, borderRadius: '50%', background: regret ? '#000' : 'var(--text-muted)', transition: 'left 0.2s' }} />
            </div>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
            <div>
              <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500 }}>This breaks my rules</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>Flags rule compliance violations</div>
            </div>
            <div
              onClick={() => setRuleBreak(r => !r)}
              style={{ width: 40, height: 22, borderRadius: 11, position: 'relative', flexShrink: 0, transition: 'background 0.2s', background: ruleBreak ? 'var(--accent-red)' : 'var(--bg-input)', border: `1px solid ${ruleBreak ? 'var(--accent-red)' : 'var(--border)'}` }}
            >
              <div style={{ position: 'absolute', top: 2, left: ruleBreak ? 19 : 2, width: 16, height: 16, borderRadius: '50%', background: ruleBreak ? '#fff' : 'var(--text-muted)', transition: 'left 0.2s' }} />
            </div>
          </label>
        </div>
      )}

      {/* ── Live Preview ── */}
      {parsedAmt > 0 && category && (
        <div style={{ background: 'rgba(0,229,160,0.04)', border: '1px solid rgba(0,229,160,0.15)', borderRadius: 10, padding: '14px 16px', marginBottom: 20 }}>
          <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'IBM Plex Mono, monospace', marginBottom: 10 }}>Preview</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{category} · {payment} · {reason}</span>
            <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, fontSize: 16, color: type === 'income' ? 'var(--accent-green)' : 'var(--accent-red)' }}>
              {type === 'income' ? '+' : '−'}{formatINR(parsedAmt)}
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            This will bring your balance to{' '}
            <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600, color: newBalance >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}>
              {formatINR(newBalance)}
            </span>
          </div>
        </div>
      )}

      {/* ── Error ── */}
      {error && (
        <div style={{ fontSize: 13, color: 'var(--accent-red)', marginBottom: 16, padding: '10px 14px', background: 'rgba(255,77,77,0.08)', borderRadius: 8, borderLeft: '3px solid var(--accent-red)' }}>
          {error}
        </div>
      )}

      {/* ── Submit ── */}
      <div style={{ display: 'flex', gap: 10 }}>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="btn btn-secondary"
          style={{ flex: '0 0 auto' }}
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="btn btn-primary"
          style={{ flex: 1, opacity: isPending ? 0.7 : 1 }}
        >
          {isPending ? 'Saving…' : `Log ${type === 'income' ? 'Income' : 'Expense'}`}
        </button>
      </div>
    </form>
  );
}
