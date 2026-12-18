import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../../hooks/useAuth.tsx';
import { colors } from '../../theme/index.ts';
import type { UserRole } from '../../types/index.ts';

/**
 * Wrap a route group's layout with this. Redirects to the right place if the
 * signed-in user does not have `role` (or, for restaurants, is not approved yet).
 */
export function RoleGate({ role, children }: { role: UserRole; children: ReactNode }) {
  const { session, restaurant, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  if (!session) return <Redirect href="/login" />;
  if (session.user.role !== role) return <Redirect href="/" />;
  if (role === 'restaurant' && restaurant?.approvalStatus !== 'approved') return <Redirect href="/pending" />;
  return <>{children}</>;
}

/** Where each role lands after login. Keep in sync with route files. */
export const HOME_ROUTE = {
  student: '/home',
  restaurant: '/dashboard',
  admin: '/admin-dashboard', // app/(admin)/(tabs)/admin-dashboard.tsx; approvals stay at /approvals
} as const;
