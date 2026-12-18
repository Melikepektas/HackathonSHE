import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { ErrorNote, Header, Section, SuccessNote } from '../../../src/components/restaurant/ui.tsx';
import { Button, Card, LanguageToggle, Screen } from '../../../src/components/shared/index.ts';
import { useAuth } from '../../../src/hooks/useAuth.tsx';
import { useI18n } from '../../../src/i18n/index.tsx';
import { api, isDemoMode } from '../../../src/services/index.ts';
import { typography } from '../../../src/theme/index.ts';

export default function AdminSettings() {
  const s = useAdminStrings();
  const { t } = useI18n();
  const { session, signOut } = useAuth();
  const [done, setDone] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const reset = () =>
    Alert.alert(s.settings.resetTitle, s.settings.resetBody, [
      { text: s.approvals.cancel, style: 'cancel' },
      {
        text: s.settings.reset,
        style: 'destructive',
        onPress: () => void api.resetDemoData().then((r) => { setDone(r.ok); setFailure(r.ok ? null : r.error); }),
      },
    ]);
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
      {isDemoMode ? (
        <Section title={s.settings.demo}>
          <Card>
            <Text style={typography.caption}>{s.settings.demoNote}</Text>
            <Button title={s.settings.reset} variant="ghost" onPress={reset} />
            <SuccessNote text={done ? s.settings.resetDone : null} />
            <ErrorNote error={failure} />
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}
