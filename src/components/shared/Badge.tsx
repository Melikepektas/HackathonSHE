import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { colors, radius, riskColor, spacing } from '../../theme/index.ts';
import type { RiskCategory } from '../../types/index.ts';

export function Badge({ label, color = colors.secondary, textColor = colors.text }: { label: string; color?: string; textColor?: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={[styles.text, { color: textColor }]}>{label}</Text>
    </View>
  );
}

export function RiskBadge({ category }: { category: RiskCategory }) {
  const { t } = useI18n();
  return <Badge label={t(`risk.${category}`)} color={riskColor(category)} textColor={category === 'high' ? colors.onPrimary : colors.text} />;
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  text: { fontSize: 12, fontWeight: '700' },
});
