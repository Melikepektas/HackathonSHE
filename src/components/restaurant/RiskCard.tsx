import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useI18n } from '../../i18n/index.tsx';
import { colors, riskColor, spacing, typography } from '../../theme/index.ts';
import type { Restaurant } from '../../types/index.ts';
import { Button, Card, RiskBadge } from '../shared/index.ts';
import { minutesToClosing, type RiskRow } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { Bar, Row } from './ui.tsx';

export function RiskCard({ row, restaurant, now }: { row: RiskRow; restaurant: Restaurant; now: Date }) {
  const s = useRestaurantStrings();
  const { reason, locale } = useI18n();
  const { item, risk, pending, offerable } = row;
  const left = minutesToClosing(restaurant, now);
  const h = locale === 'tr' ? 'sa' : 'h';
  const m = locale === 'tr' ? 'dk' : 'min';
  const action = { high: s.risk.actionHigh, medium: s.risk.actionMedium, low: s.risk.actionLow }[risk.category];
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text style={[typography.subheading, { flex: 1 }]}>{item.name}</Text>
        <RiskBadge category={risk.category} />
      </View>
      <Row label={s.risk.score} value={`${risk.score}/100`} />
      <Bar ratio={risk.score / 100} color={riskColor(risk.category)} />
      <Row label={s.risk.stock} value={item.inventory} />
      <Row label={s.risk.closing} value={left <= 0 ? s.risk.closed : left >= 60 ? `${Math.floor(left / 60)} ${h} ${left % 60} ${m}` : `${left} ${m}`} />
      <Row label={s.risk.demand} value={pending} />
      <Text style={typography.caption}>{risk.reasons.map(reason).join(' · ')}</Text>
      <Text style={[typography.body, { color: colors.primary, fontWeight: '600' }]}>{offerable > 0 ? action : s.risk.allOffered}</Text>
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
