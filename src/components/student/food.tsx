import { useState, useContext, useEffect } from 'react';
import { Alert, Text } from 'react-native';
import { router } from 'expo-router';
import { api } from '@/services';
import { Card, Button, RiskBadge } from '@/components/shared';
import { colors as c, typography as f } from '@/theme';
import {
  H,
  Note,
  Row,
  Chip,
  useStudent,
  useLoad,
  useLabels,
  Limits,
} from '@/components/student/ui';
import type { Restaurant, MenuItem, Recommendation } from '@/types';
import type { RankedRescueOffer } from '@/services/contracts';
export function Hunger() {
  const { hunger, setHunger } = useContext(Limits),
    { l } = useStudent();
  return (
    <>
      <Note>{l('Ne kadar açsın?', 'How hungry are you?')}</Note>
      <Row>
        {(['low', 'medium', 'high'] as const).map((v, j) => (
          <Chip
            key={v}
            active={hunger === v}
            on={() => setHunger(v)}
            label={
              [l('Biraz', 'Light'), l('Orta', 'Moderate'), l('Çok', 'Very')][j]
            }
          />
        ))}
      </Row>
    </>
  );
}
export function Meal({
  menuItem: m,
  restaurant: r,
  best,
  deal,
  why,
  limit,
}: {
  menuItem: MenuItem;
  restaurant: Restaurant;
  best?: string;
  deal?: RankedRescueOffer;
  why?: Recommendation['reasons'];
  limit?: number;
}) {
  const { l, t, id, act, reason } = useStudent(),
    label = useLabels(),
    o = deal?.offer;
  const [choice, pick] = useState(''),
    [busy, setBusy] = useState(false),
    [now, tick] = useState(Date.now);
  useEffect(() => {
    if (o) {
      const timer = setInterval(() => tick(Date.now()), 15000);
      return () => clearInterval(timer);
    }
  }, [o]);
  const options = m.portions.filter((p) =>
    o ? p.size === o.portionSize : !limit || p.price <= limit,
  );
  const p = options.find((x) => x.size === (choice || best)) ?? options[0];
  if (!p) return null;
  const price = o?.rescuePrice ?? p.price,
    end = o ? Date.parse(o.pickupEnd) : Infinity;
  const pay = l('Ödeme restoranda', 'Pay at the restaurant');
  const disabled =
    !m.isAvailable ||
    m.inventory < 1 ||
    (!!o && (o.remaining < 1 || o.status !== 'active' || end <= now));
  function reserve() {
    Alert.alert(
      l('Rezervasyonu onayla', 'Confirm reservation'),
      [m.name, r.name, t('portion.' + p.size) + ' · ' + price + ' ₺', pay].join(
        '\n',
      ),
      [
        { text: l('Vazgeç', 'Back'), style: 'cancel' },
        {
          text: l('Onayla', 'Confirm'),
          onPress: async () => {
            if (Date.now() >= end)
              return Alert.alert(t('errors.offerUnavailable'));
            setBusy(true);
            await act(
              api.createReservation(id, {
                menuItemId: m.id,
                portionSize: p.size,
                rescueOfferId: o?.id,
              }),
              () => router.navigate('/bookings'),
            );
            setBusy(false);
          },
        },
      ],
    );
  }
  return (
    <Card>
      <Note>
        {r.name} · {r.walkMinutes} {l('dk yürüyüş', 'min walk')} ·{' '}
        {r.avgWaitMinutes} {l('dk sıra', 'min wait')}
      </Note>
      <H>{m.name}</H>
      {deal && o && (
        <>
          <Row>
            <Text style={{ ...f.subheading, color: c.primary }}>
              −{deal.discountPercent}%
            </Text>
            <Text style={{ ...f.caption, textDecorationLine: 'line-through' }}>
              {o.originalPrice} ₺
            </Text>
            <RiskBadge category={deal.wasteRisk.category} />
          </Row>
          <Note>
            {o.remaining} {l('adet kaldı', 'left')} ·{' '}
            {Math.max(0, Math.ceil((end - now) / 60000))}{' '}
            {l('dk kaldı', 'min left')} ·{' '}
            {new Date(o.pickupStart).toLocaleTimeString().slice(0, 5)} –{' '}
            {new Date(end).toLocaleTimeString().slice(0, 5)}
          </Note>
        </>
      )}
      {why?.slice(0, 2).map((x, j) => (
        <Note key={j}>{reason(x)}</Note>
      ))}
      <Row>
        {options.map((x) => (
          <Chip
            key={x.id}
            label={t('portion.' + x.size) + (best === x.size ? ' ★' : '')}
            active={x === p}
            on={() => pick(x.size)}
          />
        ))}
      </Row>
      <Note>
        {p.grams} g · {p.calories} kcal{' '}
        {best ? ' · ★ ' + l('Önerilen', 'Suggested') : ''}
      </Note>
      {best && (
        <Note>
          {p.grams > (options.find((x) => x.size === best)?.grams ?? Infinity)
            ? l(
                'Tahmini artan yemek riski daha yüksek',
                'Estimated leftover risk is higher',
              )
            : l(
                'Daha küçük porsiyonlar artıkları azaltabilir.',
                'Smaller portions may reduce leftovers.',
              )}
        </Note>
      )}
      <Text style={{ ...f.caption, color: c.text }}>
        {m.allergens === null
          ? reason({ key: 'warn.allergenUnknown' })
          : l('Bildirilen alerjenler', 'Reported allergens') +
            ' · ' +
            (m.allergens.map(label).join(', ') || '—')}
      </Text>
      <Button
        loading={busy}
        disabled={disabled}
        title={
          disabled
            ? t('errors.offerUnavailable')
            : l('Ayırt', 'Reserve') + '  ·  ' + price + ' ₺'
        }
        onPress={reserve}
      />
    </Card>
  );
}
export function Deals({ short = false }) {
  const { id, t } = useStudent(),
    q = useLoad(() => api.listRescueOffers(id), [id]);
  return (
    <>
      <Note>{t('app.allergyDisclaimer')}</Note>
      {q.state}
      {q.data?.slice(0, short ? 1 : undefined).map((x) => (
        <Meal key={x.offer.id} {...x} deal={x} />
      ))}
    </>
  );
}
export function Picks({
  budget,
  time,
  short = false,
}: {
  budget?: number;
  time?: number;
  short?: boolean;
}) {
  const { id, t, l } = useStudent(),
    { hunger, wait } = useContext(Limits);
  const q = useLoad(
    () => api.getRecommendations(id, { hunger, budget }),
    [id, hunger, budget],
  );
  const list = q.data?.recommendations.filter(
    (x) =>
      x.restaurant.avgWaitMinutes <= Number(wait) &&
      (!time ||
        x.restaurant.walkMinutes + x.restaurant.avgWaitMinutes <= time) &&
      (!budget || x.portion.price <= budget),
  );
  return (
    <>
      <Note>{t('app.allergyDisclaimer')}</Note>
      {q.state}
      {list?.length === 0 && (
        <Note>{l('Uygun yemek bulunamadı', 'No matching meals')}</Note>
      )}
      {list?.slice(0, short ? 2 : undefined).map((x) => (
        <Meal
          key={x.menuItem.id}
          {...x}
          best={x.portion.size}
          why={x.reasons}
          limit={budget}
        />
      ))}
    </>
  );
}
