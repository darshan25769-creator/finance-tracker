import { useState, useEffect } from 'react';
import { analyzeTransactions } from '../../services/ai';
import type { Transaction, Settings } from '../../types';

interface Props {
  transactions: Transaction[];
  settings: Settings;
}

function todayKey(): string {
  return new Date().toISOString().split('T')[0];
}

export default function InsightBanner({ transactions, settings }: Props) {
  const [insight, setInsight]   = useState<string | null>(null);
  const [visible, setVisible]   = useState(false);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(false);

  useEffect(() => {
    const today     = todayKey();
    const dismissed = localStorage.getItem(`ft_insight_dismissed_${today}`);
    if (dismissed) return; // user already dismissed today

    const cached = localStorage.getItem(`ft_insight_cache_${today}`);
    if (cached) {
      setInsight(cached);
      setVisible(true);
      return;
    }

    // Fetch once per day
    if (!transactions.length) return;
    setLoading(true);
    analyzeTransactions(transactions, settings)
      .then(result => {
        const text = result.topInsight;
        localStorage.setItem(`ft_insight_cache_${today}`, text);
        setInsight(text);
        setVisible(true);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);            // intentionally run once on mount

  function dismiss() {
    const today = todayKey();
    localStorage.setItem(`ft_insight_dismissed_${today}`, '1');
    setVisible(false);
  }

  async function retry() {
    const today = todayKey();
    setError(false);
    setLoading(true);
    try {
      const result = await analyzeTransactions(transactions, settings);
      localStorage.setItem(`ft_insight_cache_${today}`, result.topInsight);
      setInsight(result.topInsight);
      setVisible(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderLeft: '4px solid var(--accent-green)',
          borderRadius: 10,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <span style={{ fontSize: 16 }}>💡</span>
        <div className="skeleton" style={{ height: 13, flex: 1, borderRadius: 4 }} />
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          background: 'rgba(255,77,77,0.06)',
          border: '1px solid rgba(255,77,77,0.18)',
          borderLeft: '4px solid var(--accent-red)',
          borderRadius: 10,
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Unable to generate insights right now.
        </span>
        <button
          onClick={retry}
          style={{
            padding: '4px 12px',
            borderRadius: 5,
            border: '1px solid var(--accent-red)',
            background: 'transparent',
            color: 'var(--accent-red)',
            fontSize: 12,
            cursor: 'pointer',
            fontFamily: 'DM Sans, sans-serif',
            flexShrink: 0,
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!visible || !insight) return null;

  return (
    <div
      style={{
        background: 'rgba(0,229,160,0.04)',
        border: '1px solid rgba(0,229,160,0.15)',
        borderLeft: '4px solid var(--accent-green)',
        borderRadius: 10,
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        animation: 'slideDown 0.25s ease',
      }}
    >
      <span style={{ fontSize: 16, flexShrink: 0, marginTop: 1 }}>💡</span>
      <p style={{ flex: 1, fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)', margin: 0 }}>
        {insight}
      </p>
      <button
        onClick={dismiss}
        aria-label="Dismiss insight"
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--text-muted)',
          cursor: 'pointer',
          fontSize: 16,
          padding: '0 4px',
          flexShrink: 0,
          lineHeight: 1,
          marginTop: -1,
        }}
      >
        ×
      </button>
      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
