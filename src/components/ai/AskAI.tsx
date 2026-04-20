import { useState, useEffect, useRef, useCallback } from 'react';
import { answerQuery } from '../../services/ai';
import { useTransactions } from '../../hooks/useTransactions';
import { useSettings } from '../../hooks/useSettings';

interface QAPair {
  question: string;
  answer: string;
}

export default function AskAI() {
  const [open, setOpen]       = useState(false);
  const [input, setInput]     = useState('');
  const [pairs, setPairs]     = useState<QAPair[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const inputRef              = useRef<HTMLInputElement>(null);
  const bottomRef             = useRef<HTMLDivElement>(null);

  const { data: txs = []   } = useTransactions();
  const { data: settings   } = useSettings();

  // ── Cmd / Ctrl + K global shortcut ──
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen(prev => !prev);
      }
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Focus input when panel opens
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 60);
  }, [open]);

  // Scroll to bottom when new pair added
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [pairs]);

  const submit = useCallback(async () => {
    const q = input.trim();
    if (!q || loading || !settings) return;
    setInput('');
    setLoading(true);
    setError(null);
    try {
      const answer = await answerQuery(q, txs, settings);
      setPairs(prev => [...prev.slice(-2), { question: q, answer }]);
    } catch {
      setError('Unable to answer right now. Try again.');
    } finally {
      setLoading(false);
    }
  }, [input, loading, settings, txs]);

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
  }

  const SUGGESTIONS = [
    'How much did I spend on food?',
    'What\'s my biggest expense?',
    'Am I on track for savings?',
    'How many impulse buys?',
  ];

  return (
    <>
      {/* ── Floating trigger button ── */}
      <button
        onClick={() => setOpen(o => !o)}
        title="Ask AI (⌘K)"
        style={{
          position: 'fixed',
          bottom: 28,
          right: 28,
          width: 52,
          height: 52,
          borderRadius: '50%',
          background: open ? 'var(--bg-card)' : 'var(--accent-green)',
          color: open ? 'var(--accent-green)' : '#000',
          border: open ? '1px solid var(--accent-green)' : 'none',
          fontSize: 22,
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 20px rgba(0,229,160,0.3)',
          transition: 'all 0.2s ease',
          zIndex: 1000,
        }}
      >
        {open ? '×' : '✦'}
      </button>

      {/* ── Slide-up panel ── */}
      {open && (
        <div
          style={{
            position: 'fixed',
            bottom: 92,
            right: 28,
            width: 320,
            maxHeight: 440,
            background: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
            zIndex: 999,
            animation: 'slideUp 0.2s ease',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '12px 16px',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexShrink: 0,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ color: 'var(--accent-green)', fontSize: 14 }}>✦</span>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                Ask AI
              </span>
            </div>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'IBM Plex Mono, monospace' }}>
              ⌘K
            </span>
          </div>

          {/* Q&A history */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {pairs.length === 0 && !loading && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                  Ask anything about your finances:
                </p>
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    onClick={() => { setInput(s); inputRef.current?.focus(); }}
                    style={{
                      background: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '6px 10px',
                      fontSize: 12,
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontFamily: 'DM Sans, sans-serif',
                      transition: 'border-color 0.15s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--accent-green)')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {pairs.map((pair, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {/* Question */}
                <div
                  style={{
                    background: 'var(--bg-input)',
                    borderRadius: '8px 8px 2px 8px',
                    padding: '8px 10px',
                    fontSize: 12,
                    color: 'var(--text-primary)',
                    alignSelf: 'flex-end',
                    maxWidth: '90%',
                  }}
                >
                  {pair.question}
                </div>
                {/* Answer */}
                <div
                  style={{
                    borderLeft: '3px solid var(--accent-green)',
                    paddingLeft: 10,
                    fontSize: 12,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.6,
                  }}
                >
                  {pair.answer}
                </div>
              </div>
            ))}

            {/* Loading indicator */}
            {loading && (
              <div style={{ display: 'flex', gap: 5, alignItems: 'center', padding: '4px 0' }}>
                {[0, 1, 2].map(i => (
                  <div
                    key={i}
                    style={{
                      width: 6, height: 6, borderRadius: '50%',
                      background: 'var(--accent-green)',
                      animation: `bounce 1s ease ${i * 0.15}s infinite`,
                    }}
                  />
                ))}
              </div>
            )}

            {/* Error */}
            {error && (
              <p style={{ fontSize: 12, color: 'var(--accent-red)', margin: 0 }}>{error}</p>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div
            style={{
              padding: '10px 12px',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Ask anything about your money…"
              disabled={loading}
              style={{
                flex: 1,
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderRadius: 7,
                padding: '7px 10px',
                fontSize: 12,
                color: 'var(--text-primary)',
                outline: 'none',
                fontFamily: 'DM Sans, sans-serif',
              }}
              onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-green)')}
              onBlur={e  => (e.currentTarget.style.borderColor = 'var(--border)')}
            />
            <button
              onClick={submit}
              disabled={!input.trim() || loading}
              style={{
                width: 34,
                height: 34,
                borderRadius: 7,
                border: 'none',
                background: input.trim() && !loading ? 'var(--accent-green)' : 'var(--bg-input)',
                color: input.trim() && !loading ? '#000' : 'var(--text-muted)',
                cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
                fontSize: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s',
                flexShrink: 0,
              }}
            >
              ↑
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0.6); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </>
  );
}
