import { router } from 'expo-router';
import { Text } from 'react-native';
import { Button, Card, Screen } from '../../src/components/shared/index.ts';
import { useAuth } from '../../src/hooks/useAuth.tsx';
import { useI18n } from '../../src/i18n/index.tsx';
import { typography } from '../../src/theme/index.ts';

/** Restaurant accounts land here until an admin approves them. */
export default function Pending() {
  const { t } = useI18n();
  const { restaurant, signOut, refresh } = useAuth();
  const rejected = restaurant?.approvalStatus === 'rejected';
  return (
    <Screen>
      <Card>
        <Text style={typography.heading}>{restaurant?.name ?? t('app.name')}</Text>
        <Text style={typography.body}>{t(rejected ? 'auth.rejected' : 'auth.pendingApproval')}</Text>
        <Button title={t('app.retry')} variant="secondary" onPress={async () => { await refresh(); router.replace('/'); }} />
        <Button title={t('auth.logout')} variant="ghost" onPress={async () => { await signOut(); router.replace('/login'); }} />
      </Card>
    </Screen>
  );
}
