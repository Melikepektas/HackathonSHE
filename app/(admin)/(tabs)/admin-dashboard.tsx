import { router } from 'expo-router';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { useCampus } from '../../../src/components/admin/useCampus.ts';
import { Callout, ErrorNote, Header, Hero, ListLink, LoadState, Section, Stat, StatGrid } from '../../../src/components/restaurant/ui.tsx';
import { Button, Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { colors } from '../../../src/theme/index.ts';

export default function AdminDashboard() {
  const s = useAdminStrings();
  const { t } = useI18n();
  const { data, error, reload } = useCampus();
  if (!data) return <Screen><Header title={s.dashboard.title} /><LoadState error={error} reload={reload} /></Screen>;
  const pending = data.restaurants.filter((r) => r.approvalStatus === 'pending').length;
  return (
    <Screen>
      <Header title={s.dashboard.title} subtitle={s.dashboard.subtitle} />
      <ErrorNote error={error} />
      <Hero
        icon="rescue"
        label={s.dashboard.heroLabel}
        value={`${data.analytics.estimatedFoodWasteAvoidedKg.toFixed(1)} kg`}
        facts={[{ value: data.analytics.rescuedMeals, label: t('impact.rescuedMeals') }, { value: `${data.analytics.estimatedCo2AvoidedKg.toFixed(1)} kg`, label: t('impact.co2Avoided') }]}
        note={t('impact.estimateNote')}
      />
      {pending ? (
        <Card>
          <Callout icon="store" color={colors.warning} text={interpolate(s.dashboard.waiting, { count: pending })} />
          <Button title={s.dashboard.review} onPress={() => router.navigate('/approvals')} />
        </Card>
      ) : null}

      <Section title={s.dashboard.numbers}>
        <StatGrid>
          <Stat icon="users" label={s.dashboard.totalStudents} value={data.analytics.users.students} />
          <Stat icon="user" label={s.dashboard.students} value={data.analytics.users.activeStudents} />
          <Stat icon="store" label={s.dashboard.restaurants} value={data.restaurants.length} />
          <Stat icon="clock" color={pending ? colors.warning : undefined} label={s.dashboard.pending} value={pending} />
          <Stat icon="orders" label={s.dashboard.reservations} value={data.analytics.totalReservations} />
          <Stat icon="star" label={s.dashboard.ecoPoints} value={data.analytics.ecoPointsAwarded} />
        </StatGrid>
      </Section>

      <Section title={s.dashboard.quick}>
        <ListLink icon="store" title={s.tabs.approvals} text={s.dashboard.restaurantsText} count={pending} onPress={() => router.navigate('/approvals')} />
        <ListLink icon="users" title={s.users.title} text={s.dashboard.usersText} onPress={() => router.navigate('/users-manage')} />
        <ListLink icon="chart" title={s.analytics.title} text={s.dashboard.analyticsText} onPress={() => router.navigate('/campus-analytics')} />
      </Section>
    </Screen>
  );
}
