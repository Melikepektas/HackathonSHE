import { Text, View } from 'react-native';
import { money, percent, riskRows, weekTrend } from '../../../src/components/restaurant/logic.ts';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Bar, Empty, ErrorNote, Header, Hero, LoadState, Row, Section, Stat, StatGrid, TrendBars } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { colors, spacing, typography } from '../../../src/theme/index.ts';

export default function RestaurantAnalytics() {
  const s = useRestaurantStrings();
  const { t, locale } = useI18n();
  const { data, error, reload } = useRestaurantData();
  if (!data) return <Screen><Header title={s.analytics.title} /><LoadState error={error} reload={reload} /></Screen>;
  const now = new Date();
  const { analytics } = data;
  const highRisk = riskRows(data.menu, data.restaurant, data.reservations, data.offers, now).filter((r) => r.risk.category === 'high').length;
  return (
    <Screen>
      <Header title={s.analytics.title} />
      <ErrorNote error={error} />
      <Hero
        icon="rescue"
        label={s.analytics.rescueSold}
        value={analytics.rescuedMeals}
        facts={[{ value: money(analytics.rescueRevenue), label: s.analytics.revenue }]}
      />
      <Section title={s.analytics.results}>
        <StatGrid>
          <Stat icon="orders" label={s.analytics.total} value={analytics.totalReservations} />
          <Stat icon="check" label={s.analytics.completed} value={analytics.reservationsByStatus.completed} />
          <Stat icon="box" label={s.dashboard.stock} value={data.menu.reduce((n, m) => n + m.inventory, 0)} />
          <Stat icon="alert" color={highRisk ? colors.error : undefined} label={s.analytics.highRisk} value={highRisk} />
        </StatGrid>
        {analytics.completionRate !== null ? (
          <Card>
            <Row label={s.analytics.completion} value={percent(analytics.completionRate, locale)} />
            <Bar ratio={analytics.completionRate} color={colors.primary} />
          </Card>
        ) : null}
      </Section>
      <Section title={s.analytics.impact}>
        <StatGrid>
          <Stat icon="rescue" label={t('impact.wasteAvoided')} value={`${analytics.estimatedFoodWasteAvoidedKg.toFixed(1)} kg`} />
          <Stat icon="cloud" label={t('impact.co2Avoided')} value={`${analytics.estimatedCo2AvoidedKg.toFixed(1)} kg`} />
        </StatGrid>
        <Text style={typography.caption}>{t('impact.estimateNote')}</Text>
      </Section>
      <Section title={s.analytics.trend}><Card><TrendBars days={weekTrend(data.reservations, now)} /></Card></Section>
      <Section title={s.analytics.popular}>
        {analytics.topItems.length === 0 ? <Empty icon="chart" text={s.analytics.noPopular} /> : (
          <Card>
            {analytics.topItems.map((p) => (
              <View key={p.menuItemId} style={{ gap: spacing.xs }}>
                <Row label={p.name || s.common.removedItem} value={interpolate(s.common.units, { count: p.quantity })} />
                <Bar ratio={p.quantity / analytics.topItems[0].quantity} />
              </View>
            ))}
          </Card>
        )}
      </Section>
    </Screen>
  );
}
