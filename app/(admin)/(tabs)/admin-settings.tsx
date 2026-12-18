import { router } from 'expo-router';
import { Text } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { Header, Section } from '../../../src/components/restaurant/ui.tsx';
import { Button, Card, LanguageToggle, Screen } from '../../../src/components/shared/index.ts';
import { useAuth } from '../../../src/hooks/useAuth.tsx';
import { useI18n } from '../../../src/i18n/index.tsx';
import { typography } from '../../../src/theme/index.ts';

export default function AdminSettings() {
  const s = useAdminStrings();
  const { t } = useI18n();
  const { session, signOut } = useAuth();
  return (
    <Screen>
      <Header title={s.settings.title} />
      <Section title={t('app.language')}><Card><LanguageToggle /></Card></Section>
      <Section title={s.settings.account}>
        <Card>
          <Text style={typography.subheading}>{session?.user.fullName}</Text>
          <Text style={typography.body}>{session?.user.email}</Text>
          <Text style={typography.caption}>{s.settings.role}</Text>
          <Button title={t('auth.logout')} variant="ghost" onPress={async () => { await signOut(); router.replace('/login'); }} />
        </Card>
      </Section>
    </Screen>
  );
}
