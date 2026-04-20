import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Pencil, Trash2, Plus, Search, X } from 'lucide-react';
import { useTransactions, useDeleteTransaction, useUpdateTransaction } from '../hooks/useTransactions';
import { formatINR, formatDate } from '../utils/formatters';
import { getCatIcon } from '../utils/categories';
import { showToast } from '../components/ui/Toast';
import Modal from '../components/ui/Modal';
import type { Transaction } from '../types';

// ─── constants ────────────────────────────────────────────────────────────────
const EXPENSE_CATS = [
  'Food & Dining', 'Transport', 'Shopping', 'Entertainment',
  'Health & Wellness', 'Utilities & Bills', 'Education', 'Personal Care',
  'Social/Outing', 'Investment', 'Groceries', 'Other',
];
const INCOME_CATS = [
  'Salary', 'Freelance Payment', 'Client Project', 'Investment Returns',
  'Gift/Transfer', 'Other Income',
];
const ALL_CATS = [...new Set([...EXPENSE_CATS, ...INCOME_CATS])];

function getMonths(txs: Transaction[]): string[] {
  const set = new Set<string>();
  txs.forEach(t => set.add(t.date.slice(0, 7)));
  return Array.from(set).sort().reverse();
}

function currentYYYYMM() {
  return new Date().toISOString().slice(0, 7);
}

// ─── row border colour ────────────────────────────────────────────────────────
function rowBorder(t: Transaction) {
  if (t.type === 'income') return 'var(--accent-green)';
  if (t.ruleBreak)         return 'var(--accent-amber)';
  if (t.regret)            return 'var(--accent-red)';
  return 'var(--accent-blue)';
}

// ─── inline edit form state ───────────────────────────────────────────────────
interface EditState {
  amount: string;
  category: string;
  paymentMode: string;
  reason: string;
  date: string;
  time: string;
  notes: string;
  regret: boolean;
  ruleBreak: boolean;
}

function toEditState(t: Transaction): EditState {
  return {
    amount:      String(t.amount),
    category:    t.category,
    paymentMode: t.paymentMode,
    reason:      t.reason,
    date:        t.date,
    time:        t.time,
    notes:       t.notes ?? '',
    regret:      t.regret ?? false,
    ruleBreak:   t.ruleBreak ?? false,
  };
}

// ─── small layout helpers ─────────────────────────────────────────────────────
function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'IBM Plex Mono, monospace', marginBottom: 6 }}>
      {children}
    </div>
  );
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <FieldLabel>{label}</FieldLabel>
      {children}
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: '100%', background: 'var(--bg-input)', border: '1px solid var(--border)',
  borderRadius: 8, height: 40, padding: '0 12px', color: 'var(--text-primary)',
  fontFamily: 'DM Sans, sans-serif', fontSize: 14, outline: 'none',
};

const selectStyle: React.CSSProperties = { ...inputStyle, cursor: 'pointer' };

// ─── page ─────────────────────────────────────────────────────────────────────
export default function Ledger() {
  const navigate = useNavigate();
  const { data: allTxs = [], isLoading } = useTransactions();
  const { mutate: deleteTx } = useDeleteTransaction();
  const { mutate: updateTx, isPending: isSaving } = useUpdateTransaction();

  // ── filter state ──
  const months    = useMemo(() => getMonths(allTxs), [allTxs]);
  const [month,   setMonth]   = useState(() => currentYYYYMM());
  const [typeF,   setTypeF]   = useState<'all' | 'income' | 'expense'>('all');
  const [catF,    setCatF]    = useState('');
  const [search,  setSearch]  = useState('');

  // ── modal state ──
  const [editTx,    setEditTx]    = useState<Transaction | null>(null);
  const [editForm,  setEditForm]  = useState<EditState | null>(null);
  const [editErr,   setEditErr]   = useState('');
  const [deleteTgt, setDeleteTgt] = useState<Transaction | null>(null);

  // ── filtered + sorted list ──
  const filtered = useMemo(() => {
    return allTxs
      .filter(t => {
        if (t.date.slice(0, 7) !== month)            return false;
        if (typeF !== 'all' && t.type !== typeF)     return false;
        if (catF && t.category !== catF)             return false;
        if (search) {
          const q = search.toLowerCase();
          if (
            !t.notes?.toLowerCase().includes(q) &&
            !t.category.toLowerCase().includes(q)
          ) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dt = (t: Transaction) => new Date(`${t.date}T${t.time}`).getTime();
        return dt(b) - dt(a);
      });
  }, [allTxs, month, typeF, catF, search]);

  // ── summary ──
  const totalIn  = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalOut = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const net      = totalIn - totalOut;

  // ── running balance map (across ALL transactions, sorted chronologically) ──
  const runningBalance = useMemo(() => {
    const sorted = [...allTxs].sort((a, b) =>
      new Date(`${a.date}T${a.time}`).getTime() - new Date(`${b.date}T${b.time}`).getTime()
    );
    const bal: Record<string, number> = {};
    let running = 0;
    sorted.forEach(t => {
      running += t.type === 'income' ? t.amount : -t.amount;
      bal[t.id] = running;
    });
    return bal;
  }, [allTxs]);

  // ── edit handlers ──
  function openEdit(t: Transaction) {
    setEditTx(t);
    setEditForm(toEditState(t));
    setEditErr('');
  }
  function closeEdit() { setEditTx(null); setEditForm(null); }

  function handleEditSave() {
    if (!editTx || !editForm) return;
    const amt = parseFloat(editForm.amount);
    if (!amt || amt <= 0) { setEditErr('Enter a valid amount.'); return; }
    if (!editForm.category) { setEditErr('Select a category.'); return; }
    setEditErr('');
    updateTx(
      { id: editTx.id, data: { ...editForm, amount: amt } },
      {
        onSuccess: () => { showToast('Transaction updated'); closeEdit(); },
        onError:   () => setEditErr('Failed to save. Please try again.'),
      }
    );
  }

  // ── delete handlers ──
  function handleDelete() {
    if (!deleteTgt) return;
    deleteTx(deleteTgt.id, {
      onSuccess: () => { showToast('Transaction deleted'); setDeleteTgt(null); },
      onError:   () => showToast('Failed to delete', 'error'),
    });
  }

  // ── edit form change helper ──
  function ef(field: keyof EditState) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setEditForm(f => f ? { ...f, [field]: e.target.value } : f);
  }

  const editCats = editTx?.type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  return (
    <div>
      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Ledger</h1>
          <p className="page-subtitle">L to open from anywhere</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/add')}>
          <Plus size={14} /> Add
        </button>
      </div>

      {/* ── Filter bar ── */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
        gap: 10,
        marginBottom: 20,
        padding: '14px 16px',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 12,
      }}>
        <div>
          <FieldLabel>Month</FieldLabel>
          <select style={selectStyle} value={month} onChange={e => setMonth(e.target.value)}>
            {months.length === 0 && <option value={currentYYYYMM()}>{currentYYYYMM()}</option>}
            {months.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Type</FieldLabel>
          <select style={selectStyle} value={typeF} onChange={e => setTypeF(e.target.value as typeof typeF)}>
            <option value="all">All</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
        </div>
        <div>
          <FieldLabel>Category</FieldLabel>
          <select style={selectStyle} value={catF} onChange={e => setCatF(e.target.value)}>
            <option value="">All categories</option>
            {ALL_CATS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <FieldLabel>Search</FieldLabel>
          <div style={{ position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
            <input
              style={{ ...inputStyle, paddingLeft: 30, paddingRight: search ? 30 : 12 }}
              placeholder="Notes, category…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, lineHeight: 1 }}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Summary row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 20 }}>
        {[
          { label: 'Total In',  val: formatINR(totalIn),  color: 'var(--accent-green)' },
          { label: 'Total Out', val: formatINR(totalOut), color: 'var(--accent-red)'   },
          { label: 'Net',       val: formatINR(net),      color: net >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' },
          { label: 'Count',     val: String(filtered.length), color: 'var(--text-primary)' },
        ].map(({ label, val, color }) => (
          <div key={label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '12px 16px' }}>
            <div style={{ fontSize: 10, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--text-muted)', fontFamily: 'IBM Plex Mono, monospace', marginBottom: 4 }}>{label}</div>
            <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, fontSize: 15, color }}>{val}</div>
          </div>
        ))}
      </div>

      {/* ── Transaction list ── */}
      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 56, borderRadius: 8 }} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 24px', color: 'var(--text-muted)' }}>
          <div style={{ fontSize: 40, marginBottom: 16 }}>📭</div>
          <div style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 12 }}>No transactions this month</div>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/add')}>
            Add your first one →
          </button>
        </div>
      ) : (
        <div>
          {/* Column header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '88px 1fr 115px 88px 72px 112px 72px',
            gap: 8,
            padding: '6px 16px 6px 19px',
            fontSize: 10,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--text-muted)',
            fontFamily: 'IBM Plex Mono, monospace',
          }}>
            <span>Date</span>
            <span>Category / Notes</span>
            <span>Amount</span>
            <span>Payment</span>
            <span>Reason</span>
            <span>Balance</span>
            <span>Actions</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filtered.map(t => (
              <div
                key={t.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '88px 1fr 115px 88px 72px 112px 72px',
                  gap: 8,
                  alignItems: 'center',
                  padding: '11px 16px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderLeft: `3px solid ${rowBorder(t)}`,
                  borderRadius: 8,
                }}
              >
                {/* Date */}
                <div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'IBM Plex Mono, monospace' }}>
                    {formatDate(t.date)}
                  </div>
                  <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>{t.time}</div>
                </div>

                {/* Category / Notes */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                    <span>{getCatIcon(t.category)}</span>
                    <span>{t.category}</span>
                    {t.regret    && <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 4, background: 'rgba(245,166,35,0.15)', color: 'var(--accent-amber)', fontWeight: 600, flexShrink: 0 }}>regret</span>}
                    {t.ruleBreak && <span style={{ fontSize: 9, padding: '1px 5px', borderRadius: 4, background: 'rgba(255,77,77,0.15)',  color: 'var(--accent-red)',   fontWeight: 600, flexShrink: 0 }}>rule</span>}
                  </div>
                  {t.notes && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t.notes}
                    </div>
                  )}
                </div>

                {/* Amount */}
                <div style={{
                  fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, fontSize: 14,
                  color: t.type === 'income' ? 'var(--accent-green)' : 'var(--accent-red)',
                }}>
                  {t.type === 'income' ? '+' : '−'}{formatINR(t.amount)}
                </div>

                {/* Payment */}
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{t.paymentMode}</div>

                {/* Reason */}
                <div style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--bg-input)', borderRadius: 4, padding: '2px 6px', display: 'inline-block', whiteSpace: 'nowrap' }}>
                  {t.reason}
                </div>

                {/* Running Balance */}
                <div style={{
                  fontFamily: 'IBM Plex Mono, monospace', fontSize: 12, fontWeight: 600,
                  color: (runningBalance[t.id] ?? 0) >= 0 ? 'var(--accent-green)' : 'var(--accent-red)',
                }}>
                  {formatINR(runningBalance[t.id] ?? 0)}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => openEdit(t)}
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-secondary)' }}
                    title="Edit"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTgt(t)}
                    style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 6, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--accent-red)' }}
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Edit Modal ── */}
      <Modal
        isOpen={!!editTx}
        onClose={closeEdit}
        title={`Edit ${editTx?.type === 'income' ? 'Income' : 'Expense'}`}
        width={480}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={closeEdit}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={handleEditSave} disabled={isSaving}>
              {isSaving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        }
      >
        {editForm && (
          <div>
            <FormRow label="Amount">
              <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                <span style={{ padding: '0 12px', fontFamily: 'IBM Plex Mono, monospace', fontSize: 18, fontWeight: 700, color: editTx?.type === 'expense' ? 'var(--accent-red)' : 'var(--accent-green)' }}>₹</span>
                <input
                  style={{ flex: 1, height: 40, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'IBM Plex Mono, monospace', fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}
                  type="text"
                  inputMode="decimal"
                  value={editForm.amount}
                  onChange={e => setEditForm(f => f ? { ...f, amount: e.target.value.replace(/[^0-9.]/g, '') } : f)}
                />
              </div>
            </FormRow>

            <FormRow label="Category">
              <select style={selectStyle} value={editForm.category} onChange={ef('category')}>
                <option value="">Select…</option>
                {editCats.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormRow>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <FormRow label="Payment Mode">
                <select style={selectStyle} value={editForm.paymentMode} onChange={ef('paymentMode')}>
                  {['Cash', 'UPI', 'Card', 'Bank Transfer', 'EMI'].map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </FormRow>
              <FormRow label="Reason">
                <select style={selectStyle} value={editForm.reason} onChange={ef('reason')}>
                  {['Need', 'Want', 'Impulse', 'Investment', 'Bill'].map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </FormRow>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <FormRow label="Date">
                <input style={inputStyle} type="date" value={editForm.date} onChange={ef('date')} />
              </FormRow>
              <FormRow label="Time">
                <input style={inputStyle} type="time" value={editForm.time} onChange={ef('time')} />
              </FormRow>
            </div>

            <FormRow label="Notes">
              <input style={inputStyle} type="text" value={editForm.notes} onChange={ef('notes')} placeholder="Optional notes…" />
            </FormRow>

            {editTx?.type === 'expense' && (
              <div style={{ display: 'flex', gap: 24, marginTop: 4 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={editForm.regret} onChange={e => setEditForm(f => f ? { ...f, regret: e.target.checked } : f)} />
                  I'll regret this
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: 'var(--text-secondary)' }}>
                  <input type="checkbox" checked={editForm.ruleBreak} onChange={e => setEditForm(f => f ? { ...f, ruleBreak: e.target.checked } : f)} />
                  Breaks my rules
                </label>
              </div>
            )}

            {editErr && (
              <div style={{ fontSize: 13, color: 'var(--accent-red)', marginTop: 12, padding: '8px 12px', background: 'rgba(255,77,77,0.08)', borderRadius: 6, borderLeft: '3px solid var(--accent-red)' }}>
                {editErr}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* ── Delete Confirm Modal ── */}
      <Modal
        isOpen={!!deleteTgt}
        onClose={() => setDeleteTgt(null)}
        title="Delete Transaction"
        width={380}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setDeleteTgt(null)}>Cancel</button>
            <button className="btn btn-danger btn-sm" onClick={handleDelete}>Delete</button>
          </div>
        }
      >
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Are you sure you want to delete this{' '}
          <strong style={{ color: 'var(--text-primary)' }}>{deleteTgt?.category}</strong> transaction of{' '}
          <strong style={{ color: deleteTgt?.type === 'income' ? 'var(--accent-green)' : 'var(--accent-red)' }}>
            {deleteTgt ? formatINR(deleteTgt.amount) : ''}
          </strong>?{' '}
          This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
