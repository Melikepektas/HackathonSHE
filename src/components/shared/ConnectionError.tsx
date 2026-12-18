import { Text } from 'react-native';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useI18n } from '../../i18n/index.tsx';
import { typography } from '../../theme/index.ts';
import { Button } from './Button.tsx';
import { Card } from './Card.tsx';
import { Screen } from './Screen.tsx';

/** Shown instead of a misleading redirect when the account could not be loaded. */
export function ConnectionError() {
  const { t } = useI18n();
  const { error, refresh, signOut } = useAuth();
  return (
    <Screen>
      <Card>
        <Text style={typography.body}>{t(error ?? 'errors.network')}</Text>
        <Button title={t('app.retry')} onPress={() => void refresh()} />
        <Button title={t('auth.logout')} variant="ghost" onPress={() => void signOut()} />
      </Card>
    </Screen>
  );
}
