import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { dateTime, riskRows, summarize } from '../../../src/components/restaurant/logic.ts';
import { RiskCard } from '../../../src/components/restaurant/RiskCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Empty, ErrorNote, Header, LoadState, Section, Stat, StatGrid } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Badge, Button, Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { colors, spacing, typography } from '../../../src/theme/index.ts';

export default function RestaurantDashboard() {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const { data, error, reload } = useRestaurantData();
  if (!data) return <Screen><Header title={t('nav.dashboard')} /><LoadState error={error} reload={reload} /></Screen>;

  const now = new Date();
  const { restaurant, menu, reservations, offers } = data;
  const sum = summarize(reservations, menu, now);
  const rows = riskRows(menu, restaurant, reservations, offers, now);
  const high = rows.filter((r) => r.risk.category === 'high');
  const names = new Map(menu.map((m) => [m.id, m.name]));

  return (
    <Screen>
      <Header title={restaurant.name} action={{ label: s.dashboard.profile, onPress: () => router.push('/restaurant-profile') }} />
      <Badge label={s.profile[restaurant.approvalStatus]} />
      <ErrorNote error={error} />

      <StatGrid>
        <Stat label={s.dashboard.activeReservations} value={sum.active} />
        <Stat label={s.dashboard.stock} value={menu.reduce((n, m) => n + m.inventory, 0)} />
        <Stat label={s.dashboard.activeOffers} value={offers.length} />
        <Stat label={s.dashboard.mealsRescued} value={sum.rescuedMeals} />
        <Stat label={t('impact.wasteAvoided')} value={`${sum.wasteKg.toFixed(1)} kg`} note={t('impact.estimateNote')} />
      </StatGrid>

      <Section title={s.dashboard.quickActions}>
        <Button title={s.dashboard.createOffer} onPress={() => router.push('/rescue-form')} />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button style={{ flex: 1 }} variant="ghost" title={s.dashboard.addItem} onPress={() => router.push('/menu-form')} />
          <Button style={{ flex: 1 }} variant="ghost" title={s.dashboard.updateInventory} onPress={() => router.navigate('/menu-manage')} />
        </View>
        <Button variant="ghost" title={s.dashboard.manageReservations} onPress={() => router.navigate('/reservations-manage')} />
      </Section>

      <Section title={s.dashboard.riskTitle} action={rows.length ? { label: s.common.seeAll, onPress: () => router.push('/waste-risk') } : undefined}>
        <Text style={typography.caption}>
          {high.length ? interpolate(s.dashboard.highRisk, { count: high.length }) : rows.length ? s.dashboard.noHighRisk : s.dashboard.noStock}
        </Text>
        {(high.length ? high : rows).slice(0, 2).map((row) => <RiskCard key={row.item.id} row={row} restaurant={restaurant} now={now} />)}
      </Section>

      <Section title={s.dashboard.activity}>
        {reservations.length === 0 ? <Empty text={s.dashboard.noActivity} /> : (
          <Card>
            {reservations.slice(0, 5).map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, paddingVertical: spacing.xs }}>
                <View style={{ flex: 1 }}>
                  <Text style={typography.body}>{`${r.quantity} × ${names.get(r.menuItemId) ?? s.common.removedItem}`}</Text>
                  <Text style={typography.caption}>{dateTime(r.createdAt)}</Text>
                </View>
                <Text style={[typography.caption, { color: colors.primary }]}>{t(`reservationStatus.${r.status}`)}</Text>
              </View>
            ))}
          </Card>
        )}
      </Section>
    </Screen>
  );
}
