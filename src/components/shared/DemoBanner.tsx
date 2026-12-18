import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { isDemoMode } from '../../services/config.ts';
import { colors, spacing } from '../../theme/index.ts';

/** Shown on every Screen in demo mode so demo data is never confused with live data. */
export function DemoBanner() {
  const { t } = useI18n();
  if (!isDemoMode) return null;
  return (
    <View style={styles.bar} accessibilityRole="text">
      <Text style={styles.text}>{t('app.demoBadge')} · {t('app.demoNotice')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.warning, paddingVertical: spacing.xs, paddingHorizontal: spacing.md },
  text: { color: colors.text, fontSize: 12, fontWeight: '600', textAlign: 'center' },
});
