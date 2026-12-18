import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { colors, radius, spacing } from '../../theme/index.ts';
import type { Locale } from '../../types/index.ts';

export function LanguageToggle() {
  const { locale, setLocale } = useI18n();
  return (
    <View style={styles.row}>
      {(['en', 'tr'] as Locale[]).map((l) => (
        <Pressable key={l} onPress={() => setLocale(l)} style={[styles.pill, locale === l && styles.active]} accessibilityRole="button">
          <Text style={[styles.text, locale === l && styles.activeText]}>{l.toUpperCase()}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs, alignSelf: 'flex-end' },
  pill: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.primary },
  active: { backgroundColor: colors.primary },
  text: { color: colors.primary, fontWeight: '700' },
  activeText: { color: colors.onPrimary },
});
