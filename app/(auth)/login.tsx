import { Link, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppIcon, Button, Card, LanguageToggle, Screen, TextField } from '../../src/components/shared/index.ts';
import { DEMO_ACCOUNTS } from '../../src/data/seed.ts';
import { useAuth } from '../../src/hooks/useAuth.tsx';
import { useI18n } from '../../src/i18n/index.tsx';
import { isDemoMode } from '../../src/services/config.ts';
import { colors, radius, spacing, typography } from '../../src/theme/index.ts';
import type { SelfRegisterRole } from '../../src/types/index.ts';

export default function Login() {
  const { t } = useI18n();
  const { signIn, signOut } = useAuth();
  const [role, setRole] = useState<SelfRegisterRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e = email, p = password) => {
    setBusy(true);
    setError(null);
    const r = await signIn(e, p);
    // Admins have no tab of their own and may use either one.
    const actual = r.ok ? r.data.user.role : null;
    const wrongTab = actual !== null && actual !== 'admin' && actual !== role;
    if (wrongTab) await signOut();
    setBusy(false);
    if (!r.ok) return setError(t(r.error));
    if (wrongTab) return setError(t(actual === 'restaurant' ? 'auth.errors.useRestaurantLogin' : 'auth.errors.useStudentLogin'));
    router.replace('/');
  };

  return (
    <Screen>
      <LanguageToggle />
      <View style={styles.header}>
        <Text style={typography.title}>{t('app.name')}</Text>
        <Text style={styles.slogan}>{t('app.slogan')}</Text>
      </View>
      <View style={styles.roles}>
        {(['student', 'restaurant'] as const).map((r) => (
          <Pressable
            key={r}
            onPress={() => { setRole(r); setError(null); }}
            style={[styles.role, role === r && styles.roleActive]}
            accessibilityRole="tab"
            accessibilityState={{ selected: role === r }}
          >
            <AppIcon name={r === 'student' ? 'profile' : 'food'} size={20} color={role === r ? colors.onPrimary : colors.primary} />
            <Text style={[styles.roleText, role === r && { color: colors.onPrimary }]}>{t(r === 'student' ? 'auth.studentLogin' : 'auth.restaurantLogin')}</Text>
          </Pressable>
        ))}
      </View>
      <Card>
        <TextField label={t(role === 'student' ? 'auth.email' : 'auth.restaurantEmail')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
        <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={t('auth.login')} onPress={() => submit()} loading={busy} />
        <Link href={{ pathname: '/register', params: { role } }} style={styles.link}>{t('auth.noAccount')}</Link>
      </Card>
      {isDemoMode ? (
        <Card>
          <Text style={typography.subheading}>{t('auth.demoAccounts')}</Text>
          {DEMO_ACCOUNTS.filter((a) => a.role === role || a.role === 'admin').map((a) => (
            <Pressable key={a.email} onPress={() => submit(a.email, a.password)} style={styles.demoRow} accessibilityRole="button">
              <Text style={typography.body}>{a.name}</Text>
              <Text style={typography.caption}>{a.email}</Text>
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
  roles: { flexDirection: 'row', gap: spacing.sm },
  role: { flex: 1, minHeight: 56, padding: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  roleActive: { backgroundColor: colors.primary },
  roleText: { color: colors.primary, fontWeight: '700', textAlign: 'center' },
  error: { color: colors.error },
  link: { color: colors.primary, textAlign: 'center', marginTop: spacing.sm, fontWeight: '600' },
  demoRow: { paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border },
});
