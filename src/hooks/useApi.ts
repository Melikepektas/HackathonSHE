import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';
import type { Result } from '../types/index.ts';

/**
 * Load data from the service layer.
 *   const { data, error, loading, reload } = useApi(() => api.listRestaurants(), []);
 * `error` is an i18n key (e.g. 'errors.notFound'); render it with t(error).
 */
export function useApi<T>(fn: () => Promise<Result<T>>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const reload = useCallback(async () => {
    setLoading(true);
    const r = await fnRef.current();
    if (r.ok) {
      setData(r.data);
      setError(null);
    } else {
      setError(r.error);
    }
    setLoading(false);
  }, []);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void reload(), deps);

  return { data, error, loading, reload };
}
