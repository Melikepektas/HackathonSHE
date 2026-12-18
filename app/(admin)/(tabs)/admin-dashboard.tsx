import { router } from 'expo-router';
import { Text } from 'react-native';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { useCampus } from '../../../src/components/admin/useCampus.ts';
import { ErrorNote, Header, LoadState, Stat, StatGrid } from '../../../src/components/restaurant/ui.tsx';
import { Button, Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { typography } from '../../../src/theme/index.ts';

export default function AdminDashboard() {
  const s = useAdminStrings();
  const { t } = useI18n();
  const { data, error, reload } = useCampus();
  if (!data) return <Screen><Header title={s.dashboard.title} /><LoadState error={error} reload={reload} /></Screen>;
  const pending = data.restaurants.filter((r) => r.approvalStatus === 'pending').length;
  return (
    <Screen>
      <Header title={s.dashboard.title} />
      <ErrorNote error={error} />
      <Card>
        <Text style={typography.subheading}>{pending ? interpolate(s.dashboard.waiting, { count: pending }) : s.dashboard.allDone}</Text>
        {pending ? <Button title={s.dashboard.review} onPress={() => router.navigate('/approvals')} /> : null}
      </Card>
      <StatGrid>
        <Stat label={s.dashboard.restaurants} value={data.restaurants.length} />
        <Stat label={s.dashboard.pending} value={pending} />
        <Stat label={s.dashboard.totalStudents} value={data.users.students} />
        <Stat label={s.dashboard.students} value={data.users.activeStudents} />
        <Stat label={s.dashboard.reservations} value={data.summary.total} />
        <Stat label={t('impact.rescuedMeals')} value={data.summary.rescuedMeals} />
        <Stat label={s.dashboard.ecoPoints} value={data.ecoPoints} />
        <Stat label={t('impact.wasteAvoided')} value={`${data.summary.wasteKg.toFixed(1)} kg`} />
        <Stat label={t('impact.co2Avoided')} value={`${data.summary.co2Kg.toFixed(1)} kg`} />
      </StatGrid>
      <Text style={typography.caption}>{t('impact.estimateNote')}</Text>
      <Button title={s.dashboard.analytics} variant="ghost" onPress={() => router.navigate('/campus-analytics')} />
    </Screen>
  );
}
