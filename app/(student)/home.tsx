import { Icon } from '@/components/student/visual';
import { Text, Image, View, useWindowDimensions } from 'react-native';
import { useEffect } from 'react';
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
import { setupShown } from '@/components/student/health';
export default function Home() {
  const { id, user, l, t } = useStudent(),
    impact = useLoad(() => api.getImpact(id), [id], 30000),
    a = impact.data,
    prefs = useLoad(() => api.getPreferences(id), [id]);
  // New students start with allergies and preferences, once per app start.
  useEffect(() => {
    if (!prefs.data || prefs.data.completed || setupShown.has(id)) return;
    setupShown.add(id);
    router.navigate('/preferences');
  }, [prefs.data, id]);
  const { width } = useWindowDimensions();
  return (
    <Page title="ReBite">
      <Row>
        <Chip
          label={(a?.ecoPoints ?? '…') + ' EcoPoints'}
          on={() => router.navigate('/impact')}
        />
        <Chip
          label={l('Rezervasyonlar', 'Reservations')}
          on={() => router.navigate('/bookings')}
        />
        <Chip
          label={l('Spor programım', 'Sport plan')}
          on={() => router.navigate('/sport')}
        />
      </Row>
      <Text style={{ ...f.subheading, marginTop: 4 }}>
        {l('Merhaba', 'Hello')}, {user?.fullName.split(' ')[0]}
      </Text>
      <Card
        style={{
          backgroundColor: c.primary,
          padding: 22,
          borderRadius: 24,
          gap: 14,
        }}
      >
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Text
            style={{
              ...f.title,
              flex: 1,
              letterSpacing: -0.6,
              fontSize: width < 350 ? 24 : 27,
              color: c.onPrimary,
            }}
          >
            {l('Sana uygun yemeği bul.', 'Find your perfect meal.')}
          </Text>
          <Image
            accessible={false}
            source={require('@/components/student/art/1640777.jpg')}
            style={{
              width: width < 350 ? 68 : 90,
              height: width < 350 ? 68 : 90,
              borderRadius: 60,
              borderWidth: 3,
              borderColor: c.secondary,
            }}
          />
        </View>
        <Text style={{ ...f.body, color: c.onPrimary }}>
          {l(
            'Senin için iyi. Gezegen için daha iyi.',
            'Good for you. Better for the planet.',
          )}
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
          <Icon name="leaf" />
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
