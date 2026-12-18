import { StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { colors, radius, shadow, spacing, typography } from '../../theme/index.ts';
import { AppIcon, type IconName, type ICONS } from './AppIcon.tsx';

/** One KPI tile. Set `estimate` for environmental numbers so they are labelled as estimates. */
export function MetricCard({ label, value, unit, icon, estimate, hint }: {
  label: string; value: string | number; unit?: string; icon?: keyof typeof ICONS | IconName; estimate?: boolean; hint?: string;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.card} accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}${estimate ? `, ${t('impact.estimateLabel')}` : ''}`}>
      <View style={styles.top}>
        {icon ? <AppIcon name={icon} size={18} color={colors.primary} /> : null}
        <Text style={[typography.caption, { flex: 1 }]} numberOfLines={2}>{label}</Text>
      </View>
      <Text style={typography.metric}>
        {value}
        {unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>
      {estimate ? <Text style={styles.est}>{t('impact.estimateLabel')}</Text> : null}
      {hint ? <Text style={typography.caption}>{hint}</Text> : null}
    </View>
  );
}

/** Two-column grid that wraps on small screens. */
export function MetricGrid({ children }: { children: React.ReactNode }) {
  return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
  card: { flexGrow: 1, flexBasis: '45%', minWidth: 140, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, gap: spacing.xs, ...shadow },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  unit: { fontSize: 15, fontWeight: '600', color: colors.textMuted },
  est: { fontSize: 11, fontWeight: '700', color: colors.warning, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
});
