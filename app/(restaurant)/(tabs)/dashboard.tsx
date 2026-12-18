import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { dateTime, openState, riskRows } from '../../../src/components/restaurant/logic.ts';
import { RiskCard } from '../../../src/components/restaurant/RiskCard.tsx';
import { STATUS_COLOR } from '../../../src/components/restaurant/ReservationCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Empty, ErrorNote, Header, Hero, LoadState, Pill, QuickAction, Section, Stat, StatGrid, Thumb } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { colors, spacing, typography } from '../../../src/theme/index.ts';

export default function RestaurantDashboard() {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const { data, error, reload } = useRestaurantData();
  if (!data) return <Screen><Header title={t('nav.dashboard')} /><LoadState error={error} reload={reload} /></Screen>;

  const now = new Date();
  const { restaurant, menu, reservations, offers, analytics } = data;
  const rows = riskRows(menu, restaurant, reservations, offers, now);
  const high = rows.filter((r) => r.risk.category === 'high');
  const items = new Map(menu.map((m) => [m.id, m]));
  const count = (status: 'pending' | 'confirmed') => reservations.filter((r) => r.status === status).length;
  const hours = {
    open: interpolate(s.dashboard.openUntil, { time: restaurant.closeTime }),
    before: interpolate(s.dashboard.opensAt, { time: restaurant.openTime }),
    closed: s.dashboard.closedNow,
  }[openState(restaurant, now)];

  return (
    <Screen>
      <Header title={restaurant.name} subtitle={hours} action={{ label: s.dashboard.profile, icon: 'store', onPress: () => router.push('/restaurant-profile') }} />
      <ErrorNote error={error} />

      <Hero
        icon="orders"
        label={s.dashboard.activeReservations}
        value={count('pending') + count('confirmed')}
        facts={[{ value: count('pending'), label: s.dashboard.toConfirm }, { value: count('confirmed'), label: s.dashboard.toPickUp }]}
        onPress={() => router.navigate('/reservations-manage')}
      />

      <StatGrid>
        <Stat icon="alert" color={high.length ? colors.error : undefined} label={s.dashboard.highRiskItems} value={high.length} onPress={() => router.push('/waste-risk')} />
        <Stat icon="box" label={s.dashboard.stock} value={menu.reduce((n, m) => n + m.inventory, 0)} onPress={() => router.navigate('/menu-manage')} />
        <Stat icon="tag" label={s.dashboard.activeOffers} value={offers.length} onPress={() => router.navigate('/rescue-manage')} />
        <Stat icon="rescue" label={s.dashboard.mealsRescued} value={analytics.rescuedMeals} onPress={() => router.navigate('/restaurant-analytics')} />
      </StatGrid>

      <Section title={s.dashboard.quickActions}>
        <StatGrid>
          <QuickAction icon="plus" label={s.dashboard.addItem} onPress={() => router.push('/menu-form')} />
          <QuickAction icon="box" label={s.dashboard.updateInventory} onPress={() => router.navigate('/menu-manage')} />
          <QuickAction icon="tag" label={s.dashboard.createOffer} onPress={() => router.push('/rescue-form')} />
          <QuickAction icon="orders" label={s.dashboard.manageReservations} onPress={() => router.navigate('/reservations-manage')} />
        </StatGrid>
      </Section>

      <Section title={s.dashboard.riskTitle} action={rows.length ? { label: s.common.seeAll, onPress: () => router.push('/waste-risk') } : undefined}>
        <Text style={typography.caption}>
          {high.length ? interpolate(s.dashboard.highRisk, { count: high.length }) : rows.length ? s.dashboard.allCalm : s.dashboard.noStock}
        </Text>
        {(high.length ? high.slice(0, 2) : rows.slice(0, 1)).map((row) => <RiskCard key={row.item.id} row={row} restaurant={restaurant} now={now} />)}
      </Section>

      <Section title={s.analytics.impact}>
        <Card>
          <Text style={[typography.title, { color: colors.primary }]}>{`${analytics.estimatedFoodWasteAvoidedKg.toFixed(1)} kg`}</Text>
          <Text style={typography.body}>{t('impact.wasteAvoided')}</Text>
          <Text style={typography.caption}>{t('impact.estimateNote')}</Text>
        </Card>
      </Section>

      <Section title={s.dashboard.activity}>
        {reservations.length === 0 ? <Empty icon="orders" text={s.dashboard.noActivity} /> : (
          <Card style={{ gap: spacing.lg }}>
            {reservations.slice(0, 4).map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <Thumb category={items.get(r.menuItemId)?.category} imageUrl={items.get(r.menuItemId)?.imageUrl} size={40} />
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <Text style={typography.subheading}>{`${r.quantity} × ${items.get(r.menuItemId)?.name ?? s.common.removedItem}`}</Text>
                  <Pill label={t(`reservationStatus.${r.status}`)} color={STATUS_COLOR[r.status]} />
                </View>
                <Text style={typography.caption}>{dateTime(r.createdAt)}</Text>
              </View>
            ))}
          </Card>
        )}
      </Section>
    </Screen>
  );
}
