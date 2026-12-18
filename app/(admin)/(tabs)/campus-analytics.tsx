import { Text, View } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { useCampus } from '../../../src/components/admin/useCampus.ts';
import { percent, weekTrend } from '../../../src/components/restaurant/logic.ts';
import { Bar, Empty, ErrorNote, Header, Hero, LoadState, Row, Section, Stat, StatGrid, TrendBars } from '../../../src/components/restaurant/ui.tsx';
import { Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { colors, spacing, typography } from '../../../src/theme/index.ts';

export default function CampusAnalytics() {
  const s = useAdminStrings();
  const { t, locale } = useI18n();
  const { data, error, reload } = useCampus();
  if (!data) return <Screen><Header title={s.analytics.title} /><LoadState error={error} reload={reload} /></Screen>;

  const { analytics, reservations } = data;
  const approved = data.perRestaurant.filter((p) => p.restaurant.approvalStatus === 'approved');
  const active = approved.filter((p) => p.reservations > 0).length;
  const rescuedOrders = reservations.filter((r) => r.status === 'completed' && r.rescueOfferId).length;
  const ranked = data.perRestaurant.filter((p) => p.rescuedMeals > 0).sort((a, b) => b.rescuedMeals - a.rescuedMeals);
  const students = data.analytics.users.activeStudents;
  const ratios: { label: string; ratio: number; note?: string }[] = [
    { label: s.analytics.studentParticipation, ratio: data.analytics.users.students ? students / data.analytics.users.students : 0, note: interpolate(s.analytics.studentNote, { active: students, total: data.analytics.users.students }) },
    { label: s.analytics.participation, ratio: approved.length ? active / approved.length : 0, note: interpolate(s.analytics.participationNote, { active, total: approved.length }) },
    { label: s.analytics.sustainability, ratio: analytics.reservationsByStatus.completed ? rescuedOrders / analytics.reservationsByStatus.completed : 0 },
    ...(analytics.completionRate === null ? [] : [{ label: s.analytics.completion, ratio: analytics.completionRate }]),
  ];
  return (
    <Screen>
      <Header title={s.analytics.title} />
      <ErrorNote error={error} />
      <Hero
        icon="rescue"
        label={s.analytics.heroLabel}
        value={analytics.rescuedMeals}
        facts={[{ value: `${analytics.estimatedFoodWasteAvoidedKg.toFixed(1)} kg`, label: t('impact.wasteAvoided') }, { value: `${analytics.estimatedCo2AvoidedKg.toFixed(1)} kg`, label: t('impact.co2Avoided') }]}
        note={t('impact.estimateNote')}
      />
      <StatGrid>
        <Stat icon="star" label={s.dashboard.ecoPoints} value={data.analytics.ecoPointsAwarded} />
        <Stat icon="orders" label={s.analytics.perStudent} value={students ? (reservations.filter((r) => r.status !== 'cancelled').length / students).toFixed(1) : 0} />
      </StatGrid>
      <Section title={s.analytics.progress}>
        {ratios.map((r) => (
          <Card key={r.label}>
            <Row label={r.label} value={percent(r.ratio, locale)} />
            <Bar ratio={r.ratio} color={colors.primary} />
            {r.note ? <Text style={typography.caption}>{r.note}</Text> : null}
          </Card>
        ))}
      </Section>
      <Section title={s.analytics.trend}><Card><TrendBars days={weekTrend(reservations, new Date())} /></Card></Section>
      <Section title={s.analytics.byRestaurant}>
        {ranked.length === 0 ? <Empty icon="rescue" text={s.analytics.none} /> : (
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
