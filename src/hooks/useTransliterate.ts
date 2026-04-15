import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

/**
 * Hook to transliterate English names to Hindi using AI.
 * Call `transliterate(names)` with an array of English strings.
 * Returns the Hindi results in the same order.
 */
export function useTransliterate() {
  const [loading, setLoading] = useState(false);

  const transliterate = useCallback(async (names: string[]): Promise<string[]> => {
    const filtered = names.map(n => n?.trim() || '');
    if (filtered.every(n => !n)) return filtered.map(() => '');

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('transliterate-name', {
        body: { names: filtered },
      });

      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || 'Transliteration failed');

      return data.results as string[];
    } catch (err) {
      console.error('Transliteration error:', err);
      return filtered.map(() => '');
    } finally {
      setLoading(false);
    }
  }, []);

  return { transliterate, loading };
}
