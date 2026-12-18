import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { useApi } from '../../hooks/useApi.ts';
import { api } from '../../services/index.ts';
import { loadCampus } from './campus.ts';

const REFRESH_MS = 30000;

/** Campus totals. Refreshes on focus and every 30 s while focused. */
export function useCampus() {
  const state = useApi(() => loadCampus(api), []);
  const { reload } = state;
  useFocusEffect(
    useCallback(() => {
      void reload();
      const timer = setInterval(() => void reload(), REFRESH_MS);
      return () => clearInterval(timer);
    }, [reload]),
  );
  return state;
}
