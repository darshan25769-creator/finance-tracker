import { useState } from 'react';
import { Plus, Trash2, PiggyBank } from 'lucide-react';
import { useGoals, useAddGoal, useDeleteGoal, useAddToGoal } from '../hooks/useGoals';
import { formatINR } from '../utils/formatters';
import { showToast } from '../components/ui/Toast';
import Modal from '../components/ui/Modal';
import type { Goal } from '../types';

// ─── helpers ──────────────────────────────────────────────────────────────────
function daysLeft(deadline: string): number {
  const d = new Date(deadline);
  d.setHours(23, 59, 59, 999);
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}

function pct(saved: number, target: number) {
  return Math.min(100, Math.round((saved / target) * 100));
}

// ─── progress bar ─────────────────────────────────────────────────────────────
function ProgressBar({ value, color = 'var(--accent-green)' }: { value: number; color?: string }) {
  return (
    <div style={{ height: 6, background: 'var(--bg-input)', borderRadius: 3, overflow: 'hidden' }}>
      <div style={{ width: `${value}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 0.4s ease' }} />
    </div>
  );
}

// ─── label ────────────────────────────────────────────────────────────────────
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

// ─── page ─────────────────────────────────────────────────────────────────────
export default function Goals() {
  const { data: goals = [], isLoading } = useGoals();
  const { mutate: addGoal,  isPending: isAdding  } = useAddGoal();
  const { mutate: deleteGoal } = useDeleteGoal();
  const { mutate: addToGoal, isPending: isDepositing } = useAddToGoal();

  // Add Goal modal
  const [showAdd, setShowAdd] = useState(false);
  const [name,     setName]     = useState('');
  const [target,   setTarget]   = useState('');
  const [deadline, setDeadline] = useState('');
  const [addErr,   setAddErr]   = useState('');

  // Add Money modal
  const [depositGoal, setDepositGoal] = useState<Goal | null>(null);
  const [depositAmt,  setDepositAmt]  = useState('');
  const [depositErr,  setDepositErr]  = useState('');

  // Delete confirm
  const [deleteTgt, setDeleteTgt] = useState<Goal | null>(null);

  // ── handlers ──
  function openAdd() { setName(''); setTarget(''); setDeadline(''); setAddErr(''); setShowAdd(true); }

  function handleAdd() {
    const tgt = parseFloat(target);
    if (!name.trim())    { setAddErr('Enter a goal name.'); return; }
    if (!tgt || tgt <= 0){ setAddErr('Enter a valid target amount.'); return; }
    if (!deadline)       { setAddErr('Select a deadline.'); return; }
    setAddErr('');
    addGoal(
      { name: name.trim(), target: tgt, saved: 0, deadline },
      {
        onSuccess: () => { showToast(`Goal "${name.trim()}" created`); setShowAdd(false); },
        onError:   () => setAddErr('Failed to create goal.'),
      }
    );
  }

  function handleDeposit() {
    if (!depositGoal) return;
    const amt = parseFloat(depositAmt);
    if (!amt || amt <= 0) { setDepositErr('Enter a valid amount.'); return; }
    setDepositErr('');
    addToGoal(
      { id: depositGoal.id, amount: amt },
      {
        onSuccess: () => {
          showToast(`${formatINR(amt)} added to "${depositGoal.name}"`);
          setDepositGoal(null);
          setDepositAmt('');
        },
        onError: () => setDepositErr('Failed to add funds.'),
      }
    );
  }

  function handleDelete() {
    if (!deleteTgt) return;
    deleteGoal(deleteTgt.id, {
      onSuccess: () => { showToast(`Goal "${deleteTgt.name}" deleted`); setDeleteTgt(null); },
      onError:   () => showToast('Failed to delete goal', 'error'),
    });
  }

  // ── min date = tomorrow ──
  const minDate = new Date();
  minDate.setDate(minDate.getDate() + 1);
  const minDateStr = minDate.toISOString().split('T')[0];

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="page-title">Goals</h1>
          <p className="page-subtitle">Track your savings targets</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openAdd}>
          <Plus size={14} /> New Goal
        </button>
      </div>

      {/* Goal cards */}
      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 120, borderRadius: 12 }} />)}
        </div>
      ) : goals.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 24px', color: 'var(--text-muted)' }}>
          <PiggyBank size={48} style={{ opacity: 0.3, marginBottom: 16 }} />
          <div style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 12 }}>No goals yet</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>Create a savings goal and track your progress</div>
          <button className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={14} /> Create your first goal</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {goals.map(g => {
            const progress  = pct(g.saved, g.target);
            const days      = daysLeft(g.deadline);
            const remaining = g.target - g.saved;
            const done      = g.saved >= g.target;

            return (
              <div
                key={g.id}
                style={{
                  background: 'var(--bg-card)',
                  border: `1px solid ${done ? 'rgba(0,229,160,0.3)' : 'var(--border)'}`,
                  borderRadius: 12,
                  padding: '20px 24px',
                  transition: 'border-color 0.2s',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
                  {/* Left: name + badges */}
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{g.name}</span>
                      {done && (
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: 'rgba(0,229,160,0.15)', color: 'var(--accent-green)', fontWeight: 700, letterSpacing: '0.06em' }}>
                          ✓ COMPLETE
                        </span>
                      )}
                      {!done && days <= 7 && days >= 0 && (
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: 'rgba(255,77,77,0.12)', color: 'var(--accent-red)', fontWeight: 600 }}>
                          {days === 0 ? 'Due today' : `${days}d left`}
                        </span>
                      )}
                      {!done && days < 0 && (
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: 'rgba(245,166,35,0.12)', color: 'var(--accent-amber)', fontWeight: 600 }}>
                          Overdue
                        </span>
                      )}
                      {!done && days > 7 && (
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 10, background: 'var(--bg-input)', color: 'var(--text-muted)', fontWeight: 500 }}>
                          {days}d left
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      By {new Date(g.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </div>
                  </div>

                  {/* Right: amounts */}
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 700, fontSize: 18, color: done ? 'var(--accent-green)' : 'var(--text-primary)' }}>
                      {formatINR(g.saved)}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      of {formatINR(g.target)}
                    </div>
                  </div>
                </div>

                {/* Progress bar */}
                <div style={{ marginBottom: 14 }}>
                  <ProgressBar value={progress} color={done ? 'var(--accent-green)' : progress >= 70 ? 'var(--accent-green)' : progress >= 40 ? 'var(--accent-amber)' : 'var(--accent-blue)'} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{progress}% complete</span>
                    {!done && <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatINR(remaining)} remaining</span>}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: 8 }}>
                  {!done && (
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => { setDepositGoal(g); setDepositAmt(''); setDepositErr(''); }}
                    >
                      <Plus size={13} /> Add Money
                    </button>
                  )}
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ color: 'var(--accent-red)', borderColor: 'rgba(255,77,77,0.3)' }}
                    onClick={() => setDeleteTgt(g)}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Add Goal Modal ── */}
      <Modal
        isOpen={showAdd}
        onClose={() => setShowAdd(false)}
        title="New Savings Goal"
        width={420}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowAdd(false)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={handleAdd} disabled={isAdding}>
              {isAdding ? 'Creating…' : 'Create Goal'}
            </button>
          </div>
        }
      >
        <div>
          <div style={{ marginBottom: 14 }}>
            <FieldLabel>Goal Name</FieldLabel>
            <input style={inputStyle} type="text" placeholder="e.g. Emergency Fund, New Laptop…" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div style={{ marginBottom: 14 }}>
            <FieldLabel>Target Amount (₹)</FieldLabel>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
              <span style={{ padding: '0 12px', fontFamily: 'IBM Plex Mono, monospace', fontSize: 16, fontWeight: 700, color: 'var(--accent-green)' }}>₹</span>
              <input
                style={{ flex: 1, height: 40, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'IBM Plex Mono, monospace', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={target}
                onChange={e => setTarget(e.target.value.replace(/[^0-9.]/g, ''))}
              />
            </div>
          </div>
          <div style={{ marginBottom: 4 }}>
            <FieldLabel>Target Date</FieldLabel>
            <input style={inputStyle} type="date" min={minDateStr} value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>
          {addErr && (
            <div style={{ fontSize: 13, color: 'var(--accent-red)', marginTop: 12, padding: '8px 12px', background: 'rgba(255,77,77,0.08)', borderRadius: 6, borderLeft: '3px solid var(--accent-red)' }}>
              {addErr}
            </div>
          )}
        </div>
      </Modal>

      {/* ── Add Money Modal ── */}
      <Modal
        isOpen={!!depositGoal}
        onClose={() => setDepositGoal(null)}
        title={`Add Money — ${depositGoal?.name ?? ''}`}
        width={360}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setDepositGoal(null)}>Cancel</button>
            <button className="btn btn-primary btn-sm" onClick={handleDeposit} disabled={isDepositing}>
              {isDepositing ? 'Adding…' : 'Add Funds'}
            </button>
          </div>
        }
      >
        <div>
          {depositGoal && (
            <div style={{ marginBottom: 16, padding: '10px 14px', background: 'var(--bg-input)', borderRadius: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
              Current: <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600, color: 'var(--accent-green)' }}>{formatINR(depositGoal.saved)}</span>
              {' / '}
              <span style={{ fontFamily: 'IBM Plex Mono, monospace', fontWeight: 600, color: 'var(--text-primary)' }}>{formatINR(depositGoal.target)}</span>
              {' '}
              ({pct(depositGoal.saved, depositGoal.target)}%)
            </div>
          )}
          <FieldLabel>Amount to Add (₹)</FieldLabel>
          <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
            <span style={{ padding: '0 12px', fontFamily: 'IBM Plex Mono, monospace', fontSize: 16, fontWeight: 700, color: 'var(--accent-green)' }}>₹</span>
            <input
              style={{ flex: 1, height: 40, background: 'transparent', border: 'none', outline: 'none', fontFamily: 'IBM Plex Mono, monospace', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={depositAmt}
              onChange={e => setDepositAmt(e.target.value.replace(/[^0-9.]/g, ''))}
              autoFocus
            />
          </div>
          {depositErr && (
            <div style={{ fontSize: 13, color: 'var(--accent-red)', marginTop: 10, padding: '8px 12px', background: 'rgba(255,77,77,0.08)', borderRadius: 6, borderLeft: '3px solid var(--accent-red)' }}>
              {depositErr}
            </div>
          )}
        </div>
      </Modal>

      {/* ── Delete Confirm Modal ── */}
      <Modal
        isOpen={!!deleteTgt}
        onClose={() => setDeleteTgt(null)}
        title="Delete Goal"
        width={360}
        footer={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setDeleteTgt(null)}>Cancel</button>
            <button className="btn btn-danger btn-sm" onClick={handleDelete}>Delete</button>
          </div>
        }
      >
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          Delete{' '}
          <strong style={{ color: 'var(--text-primary)' }}>{deleteTgt?.name}</strong>?
          {' '}This will remove all progress data. This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
