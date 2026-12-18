import { router } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Screen } from '../../src/components/shared/index.ts';
import { useAuth } from '../../src/hooks/useAuth.tsx';
import { useI18n } from '../../src/i18n/index.tsx';
import { typography } from '../../src/theme/index.ts';

// PLACEHOLDER created by core backend so routing works. OWNER: Zeynep (feat/business-admin) — replace freely.
export default function RestaurantDashboard() {
  const { t } = useI18n();
  const { session, signOut } = useAuth();
  return (
    <Screen>
      <Card>
        <Text style={typography.heading}>{t('app.name')} · restaurant</Text>
        <Text style={typography.body}>{session?.user.fullName}</Text>
        <Button title={t('auth.logout')} variant="ghost" onPress={async () => { await signOut(); router.replace('/login'); }} />
      </Card>
    </Screen>
  );
}
