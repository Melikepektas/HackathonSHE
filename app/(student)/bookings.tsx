import { Icon } from '@/components/student/visual';
import { useRef } from 'react';
import { Badge } from '@/components/shared';
import { colors } from '@/theme';
import { statusInfo, waitFor } from '@/components/student/contracts';
import { Alert, View } from 'react-native';

import { api } from '@/services';
import { Card, Button } from '@/components/shared';

import { Page, H, Note, useStudent, useLoad } from '@/components/student/ui';
export default function Bookings() {
  const { id, l, t, act, locale } = useStudent();
  const history = useRef(new Map<string, { name: string; place: string }>());
  const q = useLoad(
    async () => {
      const rows = await api.listMyReservations(id);
      if (!rows.ok) return rows;
      return {
        ok: true as const,
        data: await Promise.all(
          rows.data.map(async (x) => {
            const info = statusInfo(x.status);
            const key = id + ':' + x.id;
            const previous = history.current.get(key);
            if (previous && !info.active)
              return { ...x, ...previous, info, wait: undefined };
            const [m, r] = await Promise.all([
              api.getMenuItem(x.menuItemId),
              api.getRestaurant(x.restaurantId),
            ]);
            if (m.ok && r.ok)
              history.current.set(key, {
                name: m.data.name,
                place: r.data.name,
              });
            return {
              ...x,
              info,
              wait: waitFor(
                m.ok ? m.data : undefined,
                r.ok ? r.data : undefined,
              ),
              name: m.ok ? m.data.name : (previous?.name ?? x.menuItemId),
              place: r.ok ? r.data.name : (previous?.place ?? x.restaurantId),
            };
          }),
        ),
      };
    },
    [id],
    15000,
  );
  return (
    <Page back title={l('Rezervasyonlarım', 'Reservations')}>
      <Note>{l('Ödeme restoranda', 'Pay at the restaurant')}</Note>
      <Button
        variant="ghost"
        title={l('Durumu yenile', 'Refresh status')}
        onPress={q.reload}
      />
      {q.state}
      {[true, false].map((active) => (
        <View key={String(active)} style={{ gap: 12 }}>
          <H>{active ? l('Aktif', 'Active') : l('Geçmiş', 'History')}</H>
          {q.data
            ?.filter((x) => x.info.active === active)
            .map((x) => (
              <Card key={x.id} style={{ borderRadius: 20, gap: 12 }}>
                <Badge
                  label={t(x.info.key)}
                  color={
                    x.status === 'confirmed'
                      ? colors.primary
                      : x.status === 'completed'
                        ? colors.secondary
                        : x.info.active
                          ? colors.warning
                          : colors.border
                  }
                  textColor={
                    x.status === 'confirmed' ? colors.onPrimary : colors.text
                  }
                />
                <H>{x.name}</H>
                {active && x.wait != null && (
                  <Note>
                    {l('Tahmini bekleme', 'Estimated wait')} · {x.wait}{' '}
                    {l('dk', 'min')}
                  </Note>
                )}
                <Note>
                  {x.place} · {new Date(x.createdAt).toLocaleDateString(locale)}
                </Note>
                <Note>
                  {t('portion.' + x.portionSize)} × {x.quantity} ·{' '}
                  {x.unitPrice * x.quantity} ₺
                </Note>
                {active && (
                  <>
                    <Icon name="ticket" />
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
