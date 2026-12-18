import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, type RegisterInput } from '../services/index.ts';
import type { Restaurant, Result, Session } from '../types/index.ts';

interface AuthValue {
  session: Session | null;
  /** Restaurant owned by the signed-in restaurant user (null otherwise). */
  restaurant: Restaurant | null;
  loading: boolean;
  /**
   * i18n key of the last failed session/restaurant load (e.g. 'errors.network'), else null.
   * On failure the previous session/restaurant are KEPT, so a flaky connection never looks like a logout.
   */
  error: string | null;
  signIn: (email: string, password: string) => Promise<Result<Session>>;
  register: (input: RegisterInput) => Promise<Result<Session>>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback(async (s: Session | null) => {
    setSession(s);
    if (s?.user.role === 'restaurant') {
      const r = await api.getMyRestaurant(s.user.id);
      if (r.ok) {
        setRestaurant(r.data);
        setError(null);
      } else {
        setError(r.error); // keep the restaurant we already had
      }
    } else {
      setRestaurant(null);
      setError(null);
    }
  }, []);

  const refresh = useCallback(async () => {
    const r = await api.getSession();
    if (r.ok) await apply(r.data);
    else setError(r.error); // keep current session on network errors
  }, [apply]);

  useEffect(() => {
    refresh().finally(() => setLoading(false));
    return api.onAuthChange((s) => void apply(s));
  }, [refresh, apply]);

  const value = useMemo<AuthValue>(
    () => ({
      session,
      restaurant,
      loading,
      error,
      signIn: async (e, p) => {
        const r = await api.signIn(e, p);
        if (r.ok) await apply(r.data);
        return r;
      },
      register: async (input) => {
        const r = await api.register(input);
        if (r.ok) await apply(r.data);
        return r;
      },
      signOut: async () => {
        await api.signOut();
        await apply(null);
      },
      refresh,
    }),
    [session, restaurant, loading, error, apply, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
