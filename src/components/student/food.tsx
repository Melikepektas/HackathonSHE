import { Photo, Icon } from './visual';
import { Badge } from '@/components/shared';
import { View, Pressable } from 'react-native';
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
  const [expanded, expand] = useState(false);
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
                t(info.key),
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
    <Card style={{ padding: 13, gap: 10, borderRadius: 22 }}>
      <View>
        <Photo item={m} />
        {deal && (
          <View style={{ position: 'absolute', top: 10, left: 10 }}>
            <Badge label={'−' + deal.discountPercent + '%'} color={c.warning} />
          </View>
        )}
      </View>
      <Row>
        <View style={{ flexGrow: 1, flexBasis: 150 }}>
          <H>{m.name}</H>
          <Note>{r.name}</Note>
        </View>
        <Text style={{ ...f.heading, color: c.primary }}>{price} ₺</Text>
      </Row>
      <Row>
        <Icon name="footprints" size={16} />
        <Note>
          {r.walkMinutes} {l('dk yürüyüş', 'min walk')}
        </Note>
        <Icon name="clock" size={16} />
        <Note>
          {waitFor(m, r)} {l('dk sıra', 'min wait')}
        </Note>
      </Row>
      {(m.isVegetarian || m.isVegan || m.isHalal) && (
        <Row>
          {(m.isVegan || m.isVegetarian) && (
            <Badge
              color={c.background}
              label={label(m.isVegan ? 'vegan' : 'vegetarian')}
            />
          )}
          {m.isHalal && <Badge color={c.background} label={label('halal')} />}
        </Row>
      )}
      {deal && o && (
        <>
          <Row>
            <Text style={{ ...f.subheading, color: c.primary }}>
              {o.originalPrice - price} ₺ {l('tasarruf', 'saved')}
            </Text>
            <Text style={{ ...f.caption, textDecorationLine: 'line-through' }}>
              {o.originalPrice} ₺
            </Text>
            <RiskBadge category={deal.wasteRisk.category} />
          </Row>
          <Text
            style={{
              ...f.caption,
              fontWeight: '600',
              color: c.text,
              backgroundColor:
                end - now <= 900000 || o.remaining <= 2
                  ? c.warning
                  : c.background,
              padding: 9,
              borderRadius: 12,
            }}
          >
            {o.remaining} {l('adet kaldı', 'left')} ·{' '}
            {Math.max(0, Math.ceil((end - now) / 60000))}{' '}
            {l('dk kaldı', 'min left')} ·{' '}
            {new Date(o.pickupStart).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}{' '}
            –{' '}
            {new Date(end).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
            })}
          </Text>
        </>
      )}
      {why?.slice(0, 2).map((x, j) => (
        <Note key={j}>{reason(x)}</Note>
      ))}
      <Row>
        {options.map((x) => (
          <Pressable
            key={x.id}
            accessibilityRole="button"
            accessibilityState={{ selected: x === p }}
            onPress={() => pick(x.id)}
            style={({ pressed }) => ({
              flexGrow: 1,
              flexBasis: 70,
              paddingVertical: 10,
              paddingHorizontal: 3,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: x.size === best ? c.primary : c.border,
              backgroundColor: x === p ? c.primary : c.card,
              opacity: pressed ? 0.7 : 1,
              alignItems: 'center',
            })}
          >
            <Text
              style={{
                fontWeight: '600',
                color: x === p ? c.onPrimary : c.text,
                fontSize: 13,
              }}
            >
              {t('portion.' + x.size)}
            </Text>
            <Text
              style={{
                ...f.caption,
                color: x === p ? c.onPrimary : c.textMuted,
              }}
            >
              {o?.rescuePrice ?? x.price} ₺
            </Text>
          </Pressable>
        ))}
      </Row>
      <Note>
        {p.grams} g {p.calories != null ? ' · ' + p.calories + ' kcal' : ''}
        {options.some((x) => x.size === best)
          ? ' · ' + l('Öneri', 'Suggested') + ' · ' + t('portion.' + best)
          : ''}
      </Note>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => expand(!expanded)}
        style={{ paddingVertical: 8 }}
      >
        <Text style={{ ...f.subheading, color: c.primary }}>
          {expanded
            ? l('Ayrıntıları gizle −', 'Hide details −')
            : l('Yemek ayrıntıları +', 'Meal details +')}
        </Text>
      </Pressable>
      {expanded && <Note>{m.description}</Note>}
      {expanded && best && (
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
      {q.state}
      {q.data?.slice(0, short ? 1 : undefined).map((x) => (
        <Meal refresh={q.reload} key={x.offer.id} {...x} deal={x} />
      ))}
      {!!q.data?.length && <Note>{t('app.allergyDisclaimer')}</Note>}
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
      {q.state}
      {!!list?.length && <Note>{t('app.allergyDisclaimer')}</Note>}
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
