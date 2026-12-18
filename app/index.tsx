import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { ConnectionError } from '../src/components/shared/ConnectionError.tsx';
import { HOME_ROUTE } from '../src/components/shared/RoleGate.tsx';
import { useAuth } from '../src/hooks/useAuth.tsx';
import { colors } from '../src/theme/index.ts';

/** Role-based entry: sends each user to their own area. */
export default function Index() {
  const { session, restaurant, loading, error } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  // A failed load is not a logout: offer retry instead of redirecting to login/pending.
  if (!session) return error ? <ConnectionError /> : <Redirect href="/login" />;
  const role = session.user.role;
  if (role === 'restaurant' && !restaurant && error) return <ConnectionError />;
  if (role === 'restaurant' && restaurant?.approvalStatus !== 'approved') return <Redirect href="/pending" />;
  return <Redirect href={HOME_ROUTE[role]} />;
}
