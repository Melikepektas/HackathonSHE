import { Alert, View } from 'react-native';

import { api } from '@/services';
import { Card, Button } from '@/components/shared';

import {
  Page,
  H,
  Note,
  useStudent,
  useLoad,
  useLabels,
} from '@/components/student/ui';
export default function Bookings() {
  const { id, l, t, act, locale } = useStudent(),
    label = useLabels();
  const q = useLoad(async () => {
    const rows = await api.listMyReservations(id);
    if (!rows.ok) return rows;
    return {
      ok: true as const,
      data: await Promise.all(
        rows.data.map(async (x) => {
          const [m, r] = await Promise.all([
            api.getMenuItem(x.menuItemId),
            api.getRestaurant(x.restaurantId),
          ]);
          return {
            ...x,
            name: m.ok ? m.data.name : x.menuItemId,
            place: r.ok ? r.data.name : x.restaurantId,
          };
        }),
      ),
    };
  }, [id]);
  return (
    <Page back title={l('Rezervasyonlarım', 'Reservations')}>
      <Note>{l('Ödeme restoranda', 'Pay at the restaurant')}</Note>
      {q.state}
      {[true, false].map((active) => (
        <View key={String(active)} style={{ gap: 12 }}>
          <H>{active ? l('Aktif', 'Active') : l('Geçmiş', 'History')}</H>
          {q.data
            ?.filter((x) => (x.status === 'reserved') === active)
            .map((x) => (
              <Card key={x.id}>
                <H>{x.name}</H>
                <Note>
                  {x.place} · {label(x.status)} ·{' '}
                  {new Date(x.createdAt).toLocaleDateString(locale)}
                </Note>
                <Note>
                  {t('portion.' + x.portionSize)} × {x.quantity} ·{' '}
                  {x.unitPrice * x.quantity} ₺
                </Note>
                {active && (
                  <>
                    <H>
                      {l('Teslim kodu', 'Pickup code')} · {x.pickupCode}
                    </H>
                    <Button
                      variant="ghost"
                      title={l('İptal et', 'Cancel reservation')}
                      onPress={() =>
                        Alert.alert(
                          l('İptal edilsin mi?', 'Cancel reservation?'),
                          x.name,
                          [
                            { text: l('Geri', 'Back') },
                            {
                              text: l('Evet', 'Yes'),
                              onPress: () =>
                                act(api.cancelReservation(x.id), q.reload),
                            },
                          ],
                        )
                      }
                    />
                  </>
                )}
              </Card>
            ))}
        </View>
      ))}
    </Page>
  );
}
