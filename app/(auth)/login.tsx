import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, LanguageToggle, Screen, TextField } from '../../src/components/shared/index.ts';
import { DEMO_ACCOUNTS } from '../../src/data/seed.ts';
import { useAuth } from '../../src/hooks/useAuth.tsx';
import { useI18n } from '../../src/i18n/index.tsx';
import { isDemoMode } from '../../src/services/config.ts';
import { colors, spacing, typography } from '../../src/theme/index.ts';

export default function Login() {
  const { t } = useI18n();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e = email, p = password) => {
    setBusy(true);
    setError(null);
    const r = await signIn(e, p);
    setBusy(false);
    if (!r.ok) return setError(t(r.error));
    router.replace('/');
  };

  return (
    <Screen>
      <LanguageToggle />
      <View style={styles.header}>
        <Text style={typography.title}>{t('app.name')}</Text>
        <Text style={styles.slogan}>{t('app.slogan')}</Text>
      </View>
      <Card>
        <TextField label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={t('auth.login')} onPress={() => submit()} loading={busy} />
        <Link href="/register" style={styles.link}>{t('auth.noAccount')}</Link>
      </Card>
      {isDemoMode ? (
        <Card>
          <Text style={typography.subheading}>{t('auth.demoAccounts')}</Text>
          {DEMO_ACCOUNTS.map((a) => (
            <Pressable key={a.email} onPress={() => submit(a.email, a.password)} style={styles.demoRow} accessibilityRole="button">
              <Text style={typography.body}>{a.name}</Text>
              <Text style={typography.caption}>{a.role} · {a.email}</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.xs, marginVertical: spacing.lg },
  slogan: { ...typography.subheading, color: colors.primary },
  error: { color: colors.error },
  link: { color: colors.primary, textAlign: 'center', marginTop: spacing.sm, fontWeight: '600' },
  demoRow: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
