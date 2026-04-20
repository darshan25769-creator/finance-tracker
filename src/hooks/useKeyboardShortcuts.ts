import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export function useKeyboardShortcuts() {
  const navigate = useNavigate();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // Ignore when typing in inputs / textareas
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      // Ignore modified combos except Cmd/Ctrl+K (handled by AskAI)
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key.toLowerCase()) {
        case 'n': e.preventDefault(); navigate('/add');       break;
        case 'l': e.preventDefault(); navigate('/ledger');    break;
        case 'd': e.preventDefault(); navigate('/dashboard'); break;
        case 'g': e.preventDefault(); navigate('/goals');     break;
        case 's': e.preventDefault(); navigate('/settings');  break;
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);
}
