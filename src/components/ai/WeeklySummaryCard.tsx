import { useState, useEffect } from 'react';
import { generateWeeklySummary } from '../../services/ai';
import type { Transaction, Settings } from '../../types';

interface Props {
  transactions: Transaction[];
  settings: Settings;
}

interface Cache {
  text: string;
  generatedAt: number;
}

const SESSION_KEY = 'ft_weekly_summary';

export default function WeeklySummaryCard({ transactions, settings }: Props) {
  const [summary, setSummary]   = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [elapsed, setElapsed]   = useState<number | null>(null);

  // Rehydrate from sessionStorage on mount
  useEffect(() => {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      try {
        const cache: Cache = JSON.parse(raw);
        setSummary(cache.text);
        setElapsed(cache.generatedAt);
      } catch { /* ignore corrupt cache */ }
    }
  }, []);

  async function generate() {
    setLoading(true);
    setError(null);
    try {
      const text = await generateWeeklySummary(transactions, settings);
      const now  = Date.now();
      setSummary(text);
      setElapsed(now);
      const cache: Cache = { text, generatedAt: now };
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(cache));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }

  function relativeTime(ts: number): string {
    const diffSec = Math.floor((Date.now() - ts) / 1000);
    if (diffSec < 10)  return 'just now';
    if (diffSec < 60)  return `${diffSec}s ago`;
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    return `${Math.floor(diffSec / 3600)}h ago`;
  }

  return (
    <div
      style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: 20,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>✦</span>
          <span
            style={{
              fontSize: 11,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--text-muted)',
              fontFamily: 'IBM Plex Mono, monospace',
            }}
          >
            This Week
          </span>
        </div>

        <button
          onClick={generate}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '0 14px',
            height: 32,
            borderRadius: 6,
            border: `1px solid ${loading ? 'var(--border)' : 'var(--accent-green)'}`,
            background: 'transparent',
            color: loading ? 'var(--text-muted)' : 'var(--accent-green)',
            fontSize: 12,
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s',
            fontFamily: 'DM Sans, sans-serif',
          }}
        >
          {loading ? (
            <>
              <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite', fontSize: 12 }}>◌</span>
              Analysing your week…
            </>
          ) : summary ? 'Regenerate' : '✦ Generate AI Summary'}
        </button>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[85, 100, 70, 90, 60].map((w, i) => (
            <div key={i} className="skeleton" style={{ height: 13, width: `${w}%`, borderRadius: 4 }} />
          ))}
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div
          style={{
            background: 'rgba(255,77,77,0.07)',
            border: '1px solid rgba(255,77,77,0.2)',
            borderRadius: 8,
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 13, color: 'var(--accent-red)' }}>
            Unable to generate insights right now.
          </span>
          <button
            onClick={generate}
            style={{
              padding: '4px 12px',
              borderRadius: 5,
              border: '1px solid var(--accent-red)',
              background: 'transparent',
              color: 'var(--accent-red)',
              fontSize: 12,
              cursor: 'pointer',
              fontFamily: 'DM Sans, sans-serif',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary text */}
      {summary && !loading && (
        <div>
          <div
            style={{
              borderLeft: '3px solid var(--accent-green)',
              paddingLeft: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {summary.split('\n').filter(p => p.trim()).map((para, i) => (
              <p
                key={i}
                style={{
                  fontSize: 13,
                  lineHeight: 1.65,
                  color: i === 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
                  margin: 0,
                }}
              >
                {para}
              </p>
            ))}
          </div>

          {elapsed && (
            <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 10, fontFamily: 'IBM Plex Mono, monospace' }}>
              Generated {relativeTime(elapsed)}
            </p>
          )}
        </div>
      )}

      {/* Empty state */}
      {!summary && !loading && !error && (
        <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
          Get a personalised AI summary of your spending patterns, wins, and one action for next week.
        </p>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
