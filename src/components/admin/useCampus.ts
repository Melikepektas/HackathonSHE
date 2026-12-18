import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { useApi } from '../../hooks/useApi.ts';
import { api } from '../../services/index.ts';
import { loadCampus } from './campus.ts';

export function useCampus() {
  const state = useApi(() => loadCampus(api), []);
  const { reload } = state;
  useFocusEffect(useCallback(() => void reload(), [reload]));
  return state;
}
