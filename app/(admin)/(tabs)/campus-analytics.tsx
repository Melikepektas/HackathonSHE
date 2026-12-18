import { Text, View } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { useCampus } from '../../../src/components/admin/useCampus.ts';
import { percent } from '../../../src/components/restaurant/logic.ts';
import { Bar, Empty, ErrorNote, Header, LoadState, Row, Section, Stat, StatGrid, TrendBars } from '../../../src/components/restaurant/ui.tsx';
import { Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { colors, spacing, typography } from '../../../src/theme/index.ts';

export default function CampusAnalytics() {
  const s = useAdminStrings();
  const { t, locale } = useI18n();
  const { data, error, reload } = useCampus();
  if (!data) return <Screen><Header title={s.analytics.title} /><LoadState error={error} reload={reload} /></Screen>;

  const { summary, reservations } = data;
  const approved = data.perRestaurant.filter((p) => p.restaurant.approvalStatus === 'approved');
  const active = approved.filter((p) => p.reservations > 0).length;
  const rescuedOrders = reservations.filter((r) => r.status === 'completed' && r.rescueOfferId).length;
  const ranked = data.perRestaurant.filter((p) => p.rescuedMeals > 0).sort((a, b) => b.rescuedMeals - a.rescuedMeals);
  const students = data.users.activeStudents;
  const ratios = [
    { label: s.analytics.participation, ratio: approved.length ? active / approved.length : 0, note: interpolate(s.analytics.participationNote, { active, total: approved.length }) },
    { label: s.analytics.sustainability, ratio: summary.completed ? rescuedOrders / summary.completed : 0 },
    ...(summary.completionRate === null ? [] : [{ label: s.analytics.completion, ratio: summary.completionRate }]),
  ];
  return (
    <Screen>
      <Header title={s.analytics.title} />
      <ErrorNote error={error} />
      <StatGrid>
        <Stat label={t('impact.rescuedMeals')} value={summary.rescuedMeals} />
        <Stat label={s.dashboard.ecoPoints} value={data.ecoPoints} />
        <Stat label={t('impact.wasteAvoided')} value={`${summary.wasteKg.toFixed(1)} kg`} />
        <Stat label={t('impact.co2Avoided')} value={`${summary.co2Kg.toFixed(1)} kg`} />
        <Stat label={s.dashboard.students} value={`${students} / ${data.users.students}`} />
        <Stat label={s.analytics.perStudent} value={students ? (reservations.filter((r) => r.status !== 'cancelled').length / students).toFixed(1) : 0} />
      </StatGrid>
      <Text style={typography.caption}>{t('impact.estimateNote')}</Text>
      <Section title={s.analytics.trend}><Card><TrendBars days={summary.trend} /></Card></Section>
      {ratios.map((r) => (
        <Card key={r.label}>
          <Row label={r.label} value={percent(r.ratio, locale)} />
          <Bar ratio={r.ratio} color={colors.primary} />
          {'note' in r && r.note ? <Text style={typography.caption}>{r.note}</Text> : null}
        </Card>
      ))}
      <Section title={s.analytics.byRestaurant}>
        {ranked.length === 0 ? <Empty text={s.analytics.none} /> : (
          <Card>
            {ranked.map((p) => (
              <View key={p.restaurant.id} style={{ gap: spacing.xs }}>
                <Row label={p.restaurant.name} value={p.rescuedMeals} />
                <Bar ratio={p.rescuedMeals / ranked[0].rescuedMeals} />
              </View>
            ))}
          </Card>
        )}
      </Section>
    </Screen>
  );
}
