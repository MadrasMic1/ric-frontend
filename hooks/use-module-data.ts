import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { showApiError } from '../services/errors';
// Data-only hook: no screen, provider, style, navigation or layout changes.
export function useModuleData<T>(load: () => Promise<T>, initial: T) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(true);
  const version = useRef(0);
  const reload = useCallback(async () => {
    const current = ++version.current;
    setLoading(true);
    try { const result = await load(); if (current === version.current) setData(result); }
    catch (error) {
      if (current === version.current) {
        setData(initial);
        showApiError('Unable to load API data', error instanceof Error ? error.message : 'Request failed', () => { void reload(); });
      }
    } finally { if (current === version.current) setLoading(false); }
  // Initial values are placeholders, not changing business inputs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);
  useFocusEffect(useCallback(() => { void reload(); return () => { version.current++; }; }, [reload]));
  return { data, setData, loading, reload };
}
