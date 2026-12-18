import { Text, View } from 'react-native';

import { api } from '@/services';
import { Card } from '@/components/shared';
import { colors as c, typography as f } from '@/theme';
import {
  Page,
  H,
  Note,
  useStudent,
  useLoad,
  useLabels,
} from '@/components/student/ui';
export default function Impact() {
  const { id, t, l, locale } = useStudent(),
    label = useLabels(),
    q = useLoad(() => api.getImpact(id), [id], 30000),
    a = q.data,
    tx = useLoad(() => api.listEcoTransactions(id), [id], 30000);
  return (
    <Page back title={l('Etkim', 'My impact')}>
      {q.state}
      {a && (
        <>
          <Card style={{ backgroundColor: c.primary, padding: 22 }}>
            <Text style={{ ...f.title, color: c.onPrimary }}>
              ✦ {a.ecoPoints} EcoPoints
            </Text>
            <Text style={{ ...f.body, color: c.onPrimary }}>
              {t('impact.rescuedMeals')} · {a.rescuedMeals}
            </Text>
          </Card>
          <Card>
            <H>{t('impact.estimateLabel')}</H>
            <Note>{t('impact.estimateNote')}</Note>
            <H>{a.estimatedFoodWasteAvoidedKg} kg</H>
            <Note>{t('impact.wasteAvoided')}</Note>
            <H>{a.estimatedCo2AvoidedKg} kg</H>
            <Note>{t('impact.co2Avoided')}</Note>
            <H>{a.moneySaved} ₺</H>
            <Note>{t('impact.moneySaved')}</Note>
          </Card>
          <Card>
            <H>{l('Örnek ödüller', 'Sample rewards')}</H>
            {[100, 250].map((x, j) => (
              <View key={x} style={{ gap: 6 }}>
                <Note>
                  {j ? l('Bez çanta', 'Tote bag') : l('Kahve', 'Coffee')} · {x}{' '}
                  EcoPoints
                </Note>
                <View style={{ backgroundColor: c.border, borderRadius: 6 }}>
                  <View
                    style={{
                      backgroundColor: c.secondary,
                      height: 8,
                      borderRadius: 6,
                      width: (Math.min(
                        100,
                        Math.max(0, (a.ecoPoints / x) * 100),
                      ) + '%') as `${number}%`,
                    }}
                  />
                </View>
              </View>
            ))}
          </Card>
        </>
      )}
      <H>{l('Puan geçmişi', 'Points history')}</H>
      {tx.state}
      {tx.data?.map((x) => (
        <Card key={x.id}>
          <H>
            {x.points > 0 ? '+' : ''}
            {x.points} · {label(x.reason)}
          </H>
          <Note>{new Date(x.createdAt).toLocaleDateString(locale)}</Note>
        </Card>
      ))}
    </Page>
  );
}
