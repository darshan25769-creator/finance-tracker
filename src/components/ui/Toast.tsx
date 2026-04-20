import { useState, useEffect } from 'react';

interface ToastItem { id: number; msg: string; type: 'success' | 'error' }

// Singleton fn — set by ToastContainer on mount
let _show: ((msg: string, type?: 'success' | 'error') => void) | null = null;

export function showToast(msg: string, type: 'success' | 'error' = 'success') {
  _show?.(msg, type);
}

export function ToastContainer() {
  const [list, setList] = useState<ToastItem[]>([]);

  useEffect(() => {
    _show = (msg, type = 'success') => {
      const id = Date.now();
      setList(p => [...p.slice(-4), { id, msg, type }]);
      setTimeout(() => setList(p => p.filter(t => t.id !== id)), 3200);
    };
    return () => { _show = null; };
  }, []);

  if (!list.length) return null;

  return (
    <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 9999, display: 'flex', flexDirection: 'column', gap: 8 }}>
      {list.map(t => (
        <div
          key={t.id}
          style={{
            background: t.type === 'success' ? 'var(--bg-card)' : '#2a1010',
            border: `1px solid ${t.type === 'success' ? 'var(--accent-green)' : 'var(--accent-red)'}`,
            borderLeft: `4px solid ${t.type === 'success' ? 'var(--accent-green)' : 'var(--accent-red)'}`,
            borderRadius: 8,
            padding: '10px 16px',
            fontSize: 13,
            color: 'var(--text-primary)',
            minWidth: 240,
            maxWidth: 360,
            boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
            animation: 'slideInRight 0.2s ease',
          }}
        >
          {t.type === 'success' ? '✓ ' : '✕ '}{t.msg}
        </div>
      ))}
      <style>{`
        @keyframes slideInRight {
          from { opacity:0; transform: translateX(20px); }
          to   { opacity:1; transform: translateX(0); }
        }
      `}</style>
    </div>
  );
}
