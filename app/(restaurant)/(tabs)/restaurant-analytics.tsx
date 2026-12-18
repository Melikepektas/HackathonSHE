import { Text, View } from 'react-native';
import { money, percent, riskRows, summarize } from '../../../src/components/restaurant/logic.ts';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Bar, Empty, ErrorNote, Header, LoadState, Row, Section, Stat, StatGrid, TrendBars } from '../../../src/components/restaurant/ui.tsx';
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
  const sum = summarize(data.reservations, data.menu, now);
  const highRisk = riskRows(data.menu, data.restaurant, data.reservations, data.offers, now).filter((r) => r.risk.category === 'high').length;
  const names = new Map(data.menu.map((m) => [m.id, m.name]));
  return (
    <Screen>
      <Header title={s.analytics.title} />
      <ErrorNote error={error} />
      <StatGrid>
        <Stat label={s.analytics.total} value={sum.total} />
        <Stat label={s.analytics.completed} value={sum.completed} />
        <Stat label={s.analytics.rescueSold} value={sum.rescuedMeals} />
        <Stat label={s.analytics.revenue} value={money(sum.rescueRevenue)} />
        <Stat label={s.dashboard.stock} value={data.menu.reduce((n, m) => n + m.inventory, 0)} />
        <Stat label={s.analytics.highRisk} value={highRisk} />
        <Stat label={t('impact.wasteAvoided')} value={`${sum.wasteKg.toFixed(1)} kg`} />
        <Stat label={t('impact.co2Avoided')} value={`${sum.co2Kg.toFixed(1)} kg`} />
      </StatGrid>
      <Text style={typography.caption}>{t('impact.estimateNote')}</Text>
      {sum.completionRate !== null ? (
        <Card>
          <Row label={s.analytics.completion} value={percent(sum.completionRate, locale)} />
          <Bar ratio={sum.completionRate} color={colors.primary} />
        </Card>
      ) : null}
      <Section title={s.analytics.trend}><Card><TrendBars days={sum.trend} /></Card></Section>
      <Section title={s.analytics.popular}>
        {sum.popular.length === 0 ? <Empty text={s.analytics.noPopular} /> : (
          <Card>
            {sum.popular.map((p) => (
              <View key={p.menuItemId} style={{ gap: spacing.xs }}>
                <Row label={names.get(p.menuItemId) ?? s.common.removedItem} value={interpolate(s.common.units, { count: p.quantity })} />
                <Bar ratio={p.quantity / sum.popular[0].quantity} />
              </View>
            ))}
          </Card>
        )}
      </Section>
    </Screen>
  );
}
