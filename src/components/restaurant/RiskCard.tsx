import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { WASTE_RISK } from '../../algorithms/index.ts';
import { useI18n } from '../../i18n/index.tsx';
import { colors, riskColor, spacing, typography } from '../../theme/index.ts';
import type { Restaurant, RiskCategory } from '../../types/index.ts';
import { Button, Card, RiskBadge } from '../shared/index.ts';
import type { IconName } from './Icon.tsx';
import { Icon } from './Icon.tsx';
import { minutesToClosing, type RiskRow } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { Callout, Thumb } from './ui.tsx';

const ZONES: { category: RiskCategory; width: number }[] = [
  { category: 'low', width: WASTE_RISK.mediumFrom },
  { category: 'medium', width: WASTE_RISK.highFrom - WASTE_RISK.mediumFrom },
  { category: 'high', width: 100 - WASTE_RISK.highFrom },
];

/** 0-100 scale with the three shared risk zones and a marker at the score. */
function RiskScale({ score, category }: { score: number; category: RiskCategory }) {
  const { t } = useI18n();
  return (
    <View accessibilityLabel={`${score}/100, ${t(`risk.${category}`)}`} style={{ paddingTop: 12 }}>
      <View style={[styles.marker, { left: `${Math.min(97, Math.max(1, score))}%` }]} />
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {ZONES.map((z) => (
          <View key={z.category} style={{ flex: z.width, height: 10, borderRadius: 5, backgroundColor: riskColor(z.category), opacity: z.category === category ? 1 : 0.3 }} />
        ))}
      </View>
    </View>
  );
}

function Fact({ icon, value, label }: { icon: IconName; value: string | number; label: string }) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={16} color={colors.textMuted} />
      <Text style={styles.factValue}>{value}</Text>
      <Text style={styles.factLabel}>{label}</Text>
    </View>
  );
}

export function RiskCard({ row, restaurant, now }: { row: RiskRow; restaurant: Restaurant; now: Date }) {
  const s = useRestaurantStrings();
  const { reason, locale } = useI18n();
  const { item, risk, pending, offerable } = row;
  const left = minutesToClosing(restaurant, now);
  const [h, m] = locale === 'tr' ? ['sa', 'dk'] : ['h', 'min'];
  const closing = left <= 0 ? s.risk.closed : left >= 60 ? `${Math.floor(left / 60)} ${h} ${left % 60} ${m}` : `${left} ${m}`;
  const action = { high: s.risk.actionHigh, medium: s.risk.actionMedium, low: s.risk.actionLow }[risk.category];
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Thumb category={item.category} imageUrl={item.imageUrl} size={48} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={typography.subheading}>{item.name}</Text>
          <RiskBadge category={risk.category} />
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.score}>{risk.score}</Text>
          <Text style={styles.factLabel}>{s.risk.outOf}</Text>
        </View>
      </View>
      <RiskScale score={risk.score} category={risk.category} />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Fact icon="box" value={item.inventory} label={s.risk.stock} />
        <Fact icon="clock" value={closing} label={s.risk.closing} />
        <Fact icon="orders" value={pending} label={s.risk.demand} />
      </View>
      <Text style={typography.caption}>{risk.reasons.map(reason).join(' · ')}</Text>
      <Callout icon={risk.category === 'low' || offerable === 0 ? 'check' : 'alert'} color={riskColor(risk.category)} text={offerable === 0 ? s.risk.allOffered : left <= 0 ? s.risk.actionClosed : action} />
      {offerable > 0 && left > 0 ? (
        <Button
          title={s.risk.createOffer}
          variant={risk.category === 'high' ? 'primary' : 'ghost'}
          onPress={() => router.push({ pathname: '/rescue-form', params: { itemId: item.id } })}
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  score: { fontSize: 32, fontWeight: '700', color: colors.text },
  marker: { position: 'absolute', top: 0, width: 10, height: 10, marginLeft: -5, borderRadius: 5, backgroundColor: colors.text },
  fact: { flex: 1, gap: 2, padding: spacing.sm, borderRadius: 10, backgroundColor: colors.background },
  factValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  factLabel: { fontSize: 12, color: colors.textMuted },
});
