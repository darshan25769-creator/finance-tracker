import { useState, useRef, useCallback } from 'react';
import { autoCategorise, type CategoryResult } from '../services/ai';

export interface AutoCategorySuggestion extends CategoryResult {
  autoFilled: boolean;   // true if confidence > 0.8
}

export function useAutoCategory() {
  const [suggestion, setSuggestion] = useState<AutoCategorySuggestion | null>(null);
  const [isLoading, setIsLoading]   = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const categorise = useCallback((description: string, amount: number) => {
    // Clear pending debounce
    if (timerRef.current) clearTimeout(timerRef.current);
    setSuggestion(null);

    if (!description.trim() || description.trim().length < 3) return;

    timerRef.current = setTimeout(async () => {
      setIsLoading(true);
      try {
        const result = await autoCategorise(description, amount);
        setSuggestion({
          ...result,
          autoFilled: result.confidence > 0.8,
        });
      } catch {
        // Silently ignore — autocategory is best-effort
        setSuggestion(null);
      } finally {
        setIsLoading(false);
      }
    }, 800);
  }, []);

  const clearSuggestion = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSuggestion(null);
  }, []);

  return { categorise, suggestion, isLoading, clearSuggestion };
}
