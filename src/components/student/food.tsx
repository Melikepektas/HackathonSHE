import { available, selectable, waitFor, statusInfo } from './contracts';
import { checkItemSafety } from '@/algorithms/recommendation';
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
  refresh,
}: {
  menuItem: MenuItem;
  restaurant: Restaurant;
  best?: string;
  deal?: RankedRescueOffer;
  why?: Recommendation['reasons'];
  limit?: number;
  refresh: () => void;
}) {
  const { l, t, id, reason } = useStudent(),
    label = useLabels(),
    o = deal?.offer;
  const [choice, pick] = useState(''),
    [busy, setBusy] = useState(false),
    [now, tick] = useState(Date.now);
  useEffect(() => {
    if (o) {
      const update = () => tick(Date.now());
      update();
      const timer = setInterval(update, 15000);
      const cutoff = setTimeout(
        update,
        Math.max(0, Math.min(2147483647, Date.parse(o.pickupEnd) - Date.now())),
      );
      return () => {
        clearInterval(timer);
        clearTimeout(cutoff);
      };
    }
  }, [o]);
  const options = m.portions
    .filter(selectable)
    .filter((p) => (o ? p.size === o.portionSize : !limit || p.price <= limit));
  const p = choice
    ? options.find((x) => x.id === choice)
    : (options.find((x) => x.size === best) ?? options[0]);
  if (!p)
    return choice ? (
      <Card>
        <H>{m.name}</H>
        <Note>{t('errors.portionUnavailable')}</Note>
        <Button
          title={l('Yeniden seç', 'Choose again')}
          onPress={() => pick('')}
        />
      </Card>
    ) : null;
  const selected = p;
  const price = o?.rescuePrice ?? p.price,
    end = o ? Date.parse(o.pickupEnd) : Infinity;
  const pay = l('Ödeme restoranda', 'Pay at the restaurant');
  const disabled = !available(m, o, now);
  async function submit() {
    const [item, prefs, offers] = await Promise.all([
      api.getMenuItem(m.id),
      api.getPreferences(id),
      o ? api.listRescueOffers(id) : undefined,
    ]);
    if (!item.ok) return item;
    if (!prefs.ok) return prefs;
    if (offers && !offers.ok) return offers;
    const current = offers?.data.find((x) => x.offer.id === o?.id)?.offer;
    const portion = item.data.portions.find(
      (x) => x.id === selected.id && x.size === selected.size && selectable(x),
    );
    if (!portion || (current && current.portionSize !== selected.size))
      return { ok: false as const, error: 'errors.portionUnavailable' };
    if (!checkItemSafety(item.data, prefs.data).safe)
      return { ok: false as const, error: 'app.allergyDisclaimer' };
    if ((o && !current) || !available(item.data, current))
      return {
        ok: false as const,
        error: o ? 'errors.offerUnavailable' : 'errors.soldOut',
      };
    if ((current?.rescuePrice ?? portion.price) !== price)
      return { ok: false as const, error: 'student.changed' };
    return api.createReservation(id, {
      menuItemId: m.id,
      portionSize: selected.size,
      rescueOfferId: o?.id,
    });
  }
  function reserve() {
    Alert.alert(
      l('Rezervasyonu onayla', 'Confirm reservation'),
      [
        m.name,
        r.name,
        t('portion.' + selected.size) + ' · ' + price + ' ₺',
        pay,
      ].join('\n'),
      [
        { text: l('Vazgeç', 'Back'), style: 'cancel' },
        {
          text: l('Onayla', 'Confirm'),
          onPress: async () => {
            setBusy(true);
            try {
              const result = await submit();
              if (!result.ok) {
                Alert.alert(
                  result.error === 'student.changed'
                    ? l(
                        'Fiyat değişti. Yeni fiyatı kontrol et.',
                        'Price changed. Review the new price.',
                      )
                    : t(result.error),
                );
                refresh();
                return;
              }
              const info = statusInfo(result.data.status);
              router.navigate('/bookings');
              Alert.alert(
                l(info.tr, info.en),
                m.name + ' · ' + result.data.unitPrice + ' ₺',
              );
            } catch {
              Alert.alert(
                l(
                  'İşlem doğrulanamadı. Rezervasyonlarını kontrol et.',
                  'Could not verify the request. Check your reservations.',
                ),
              );
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }
  return (
    <Card>
      <Note>
        {r.name} · {r.walkMinutes} {l('dk yürüyüş', 'min walk')} ·{' '}
        {waitFor(m, r)} {l('dk sıra', 'min wait')}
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
            on={() => pick(x.id)}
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
            ? t(o ? 'errors.offerUnavailable' : 'errors.soldOut')
            : l('Ayırt', 'Reserve') + '  ·  ' + price + ' ₺'
        }
        onPress={reserve}
      />
    </Card>
  );
}
export function Deals({ short = false }) {
  const { id, t } = useStudent(),
    q = useLoad(
      async () => {
        const rows = await api.listRescueOffers(id);
        return rows.ok
          ? {
              ok: true as const,
              data: rows.data.filter((x) => available(x.menuItem, x.offer)),
            }
          : rows;
      },
      [id],
      15000,
    );
  return (
    <>
      <Note>{t('app.allergyDisclaimer')}</Note>
      {q.state}
      {q.data?.slice(0, short ? 1 : undefined).map((x) => (
        <Meal refresh={q.reload} key={x.offer.id} {...x} deal={x} />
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
  const q = useLoad(() => {
    const context = { hunger, budget, maxWaitMinutes: Number(wait) };
    return api.getRecommendations(id, context);
  }, [id, hunger, budget, wait]);
  const list = q.data?.recommendations.filter(
    (x) =>
      (waitFor(x.menuItem, x.restaurant) ?? 0) <= Number(wait) &&
      (!time ||
        x.restaurant.walkMinutes + (waitFor(x.menuItem, x.restaurant) ?? 0) <=
          time) &&
      available(x.menuItem) &&
      selectable(x.portion) &&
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
          refresh={q.reload}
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
