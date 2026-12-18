import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Card, LanguageToggle, Screen, TextField } from '../../src/components/shared/index.ts';
import { useAuth } from '../../src/hooks/useAuth.tsx';
import { useI18n } from '../../src/i18n/index.tsx';
import { config } from '../../src/services/config.ts';
import { colors, radius, spacing, typography } from '../../src/theme/index.ts';
import type { SelfRegisterRole } from '../../src/types/index.ts';

export default function Register() {
  const { t } = useI18n();
  const { register } = useAuth();
  const params = useLocalSearchParams<{ role?: string }>();
  // Admin is intentionally NOT offered here.
  const [role, setRole] = useState<SelfRegisterRole>(params.role === 'restaurant' ? 'restaurant' : 'student');
  const [fullName, setFullName] = useState('');
  const [university, setUniversity] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const r = await register({
      email, password, fullName, role, university: university || undefined,
      restaurant: role === 'restaurant'
        ? { name: restaurantName, description: '', location, openTime: '08:00', closeTime: '22:00', cuisine: '' }
        : undefined,
    });
    setBusy(false);
    if (!r.ok) return setError(t(r.error, { domains: config.universityEmailDomains.join(', ') || '*' }));
    router.replace('/');
  };

  return (
    <Screen>
      <LanguageToggle />
      <Text style={typography.title}>{t('auth.register')}</Text>
      <Card>
        <Text style={typography.subheading}>{t('auth.role')}</Text>
        <View style={styles.roles}>
          {(['student', 'restaurant'] as SelfRegisterRole[]).map((r) => (
            <Pressable key={r} onPress={() => setRole(r)} style={[styles.role, role === r && styles.roleActive]} accessibilityRole="radio" accessibilityState={{ selected: role === r }}>
              <Text style={[styles.roleText, role === r && { color: colors.onPrimary }]}>
                {t(r === 'student' ? 'auth.roleStudent' : 'auth.roleRestaurant')}
              </Text>
            </Pressable>
          ))}
        </View>
        <TextField label={t('auth.fullName')} value={fullName} onChangeText={setFullName} />
        {role === 'student' ? <TextField label={t('auth.university')} value={university} onChangeText={setUniversity} /> : null}
        {role === 'restaurant' ? (
          <>
            <TextField label={t('auth.restaurantName')} value={restaurantName} onChangeText={setRestaurantName} />
            <TextField label={t('auth.restaurantLocation')} value={location} onChangeText={setLocation} />
          </>
        ) : null}
        <TextField label={t('auth.email')} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <TextField label={t('auth.password')} value={password} onChangeText={setPassword} secureTextEntry />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Button title={t('auth.register')} onPress={submit} loading={busy} />
        <Link href="/login" style={styles.link}>{t('auth.haveAccount')}</Link>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  roles: { flexDirection: 'row', gap: spacing.sm },
  role: { flex: 1, padding: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary, alignItems: 'center' },
  roleActive: { backgroundColor: colors.primary },
  roleText: { color: colors.primary, fontWeight: '700' },
  error: { color: colors.error },
  link: { color: colors.primary, textAlign: 'center', marginTop: spacing.sm, fontWeight: '600' },
});
