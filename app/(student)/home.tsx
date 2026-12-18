import { Text } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/services';
import { Card, Button } from '@/components/shared';
import { colors as c, typography as f } from '@/theme';
import {
  Page,
  H,
  Note,
  Row,
  Chip,
  useStudent,
  useLoad,
} from '@/components/student/ui';
import { Deals, Picks } from '@/components/student/food';
export default function Home() {
  const { id, user, l, t } = useStudent(),
    impact = useLoad(() => api.getImpact(id), [id]),
    a = impact.data;
  return (
    <Page title="ReBite">
      <Row>
        <Chip
          label={'✦ ' + (a?.ecoPoints ?? '…') + ' EcoPoints'}
          on={() => router.navigate('/impact')}
        />
        <Chip
          label={l('Rezervasyonlarım', 'Reservations')}
          on={() => router.navigate('/bookings')}
        />
      </Row>
      <Card
        style={{
          backgroundColor: c.primary,
          padding: 22,
          borderRadius: 24,
          gap: 14,
        }}
      >
        <Text style={{ ...f.body, color: c.onPrimary }}>
          {l('Merhaba', 'Hello')}, {user?.fullName.split(' ')[0]}
        </Text>
        <Text style={{ ...f.title, color: c.onPrimary }}>
          {l('Bugün ne yesek?', 'What’s for lunch?')}
        </Text>
        <Text style={{ ...f.body, color: c.onPrimary }}>
          {l('Akıllı ye. Daha az israf et.', 'Eat Smart. Waste Less.')}
        </Text>
        <Chip
          label={l('Bana yemek öner  →', 'Find my meal  →')}
          on={() => router.navigate('/smart')}
        />
      </Card>
      <H>{l('Son porsiyonlar', 'Last portions')}</H>
      <Deals short />
      <Button
        variant="ghost"
        title={l('Tüm fırsatlar', 'All offers')}
        onPress={() => router.navigate('/rescue')}
      />
      {impact.state}
      {a && (
        <Card>
          <H>
            {a.rescuedMeals} · {t('impact.rescuedMeals')}
          </H>
          <Note>
            {a.estimatedFoodWasteAvoidedKg} kg · {t('impact.wasteAvoided')}
          </Note>
        </Card>
      )}
      <H>{l('Senin için', 'For you')}</H>
      <Picks short />
    </Page>
  );
}
