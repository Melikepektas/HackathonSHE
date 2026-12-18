import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text } from 'react-native';
import { clock, money, offerableStock, parseMoney, parseWhole, percent, pickupOptions } from '../../src/components/restaurant/logic.ts';
import { useRestaurantStrings } from '../../src/components/restaurant/strings.ts';
import { Chips, Empty, ErrorNote, FormScreen, Header, LoadState, Row } from '../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../src/components/restaurant/useRestaurantData.ts';
import { Button, Card, TextField } from '../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../src/i18n/index.tsx';
import { api } from '../../src/services/index.ts';
import { typography } from '../../src/theme/index.ts';
import type { PortionSize } from '../../src/types/index.ts';

const DISCOUNTS = ['30', '40', '50', '60'];

export default function RescueForm() {
  const s = useRestaurantStrings();
  const { t, locale } = useI18n();
  const params = useLocalSearchParams<{ itemId?: string }>();
  const { data, error, reload } = useRestaurantData();
  const [itemId, setItemId] = useState(params.itemId ?? '');
  const [size, setSize] = useState<PortionSize | null>(null);
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [pickupKey, setPickupKey] = useState('');
  const [tried, setTried] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!data) return <FormScreen><Header back title={s.rescue.formTitle} /><LoadState error={error} reload={reload} /></FormScreen>;

  const pickups = pickupOptions(data.restaurant, new Date());
  const items = data.menu.filter((m) => m.isAvailable && m.portions.length > 0 && offerableStock(m, data.offers) > 0);
  const blocked = pickups.length === 0 ? s.rescue.closed : items.length === 0 ? s.rescue.noItems : null;
  if (blocked) return <FormScreen><Header back title={s.rescue.formTitle} /><Empty text={blocked} /></FormScreen>;

  const item = items.find((m) => m.id === itemId) ?? null;
  const portion = item ? item.portions.find((p) => p.size === size) ?? item.portions.find((p) => p.size === 'regular') ?? item.portions[0] : null;
  const max = item ? offerableStock(item, data.offers) : 0;
  const pickup = pickups.find((p) => p.key === pickupKey) ?? null;
  const rescuePrice = parseMoney(price);
  const units = parseWhole(quantity, 1, max);
  const priceOk = portion !== null && rescuePrice !== null && rescuePrice > 0 && rescuePrice < portion.price;
  const discounted = (pct: string) => (portion ? String(Math.round(portion.price * (100 - Number(pct))) / 100) : '');

  const publish = async () => {
    setTried(true);
    if (!item || !portion || !priceOk || rescuePrice === null || units === null || !pickup) return;
    setBusy(true);
    const r = await api.createRescueOffer(data.restaurant.id, {
      menuItemId: item.id, portionSize: portion.size, rescuePrice, quantity: units,
      pickupStart: new Date().toISOString(), pickupEnd: pickup.end.toISOString(),
    });
    setBusy(false);
    if (!r.ok) return setFailure(r.error);
    router.back();
    Alert.alert(s.rescue.published, s.rescue.publishedBody);
  };

  return (
    <FormScreen>
      <Header back title={s.rescue.formTitle} />
      <Card>
        <Text style={typography.subheading}>{s.rescue.item}</Text>
        <Chips
          options={items.map((m) => ({ key: m.id, label: `${m.name} (${offerableStock(m, data.offers)})` }))}
          selected={item ? [item.id] : []}
          onPress={(id) => { setItemId(id); setSize(null); setPrice(''); }}
        />
        {tried && !item ? <ErrorNote error={s.rescue.errors.item} /> : null}
      </Card>

      {item && portion ? (
        <>
          <Card>
            <Text style={typography.subheading}>{s.rescue.portion}</Text>
            <Chips
              options={item.portions.map((p) => ({ key: p.size, label: `${t(`portion.${p.size}`)} · ${money(p.price)}` }))}
              selected={[portion.size]}
              onPress={(v) => { setSize(v); setPrice(''); }}
            />
            <Text style={typography.subheading}>{s.rescue.quickDiscount}</Text>
            <Chips
              options={DISCOUNTS.map((key) => ({ key, label: percent(Number(key) / 100, locale) }))}
              selected={DISCOUNTS.filter((d) => discounted(d) === price)}
              onPress={(d) => setPrice(discounted(d))}
            />
            <TextField
              label={`${s.rescue.price} (₺)`} value={price} onChangeText={setPrice} keyboardType="decimal-pad"
              error={(tried || price) && !priceOk ? interpolate(s.rescue.errors.price, { price: portion.price }) : null}
            />
            {priceOk && rescuePrice !== null ? (
              <>
                <Row label={s.rescue.original} value={money(portion.price)} />
                <Row label={s.rescue.discount} value={percent(1 - rescuePrice / portion.price, locale)} />
              </>
            ) : null}
          </Card>

          <Card>
            <TextField
              label={interpolate(s.rescue.quantity, { max })} value={quantity} onChangeText={setQuantity} keyboardType="number-pad" maxLength={4}
              error={units === null ? interpolate(s.rescue.errors.quantity, { max }) : null}
            />
            <Text style={typography.subheading}>{s.rescue.pickup}</Text>
            <Chips
              options={pickups.map((p) => ({ key: p.key, label: p.hours ? interpolate(s.rescue.hours, { count: p.hours }) : interpolate(s.rescue.closing, { time: clock(p.end) }) }))}
              selected={pickup ? [pickup.key] : []}
              onPress={setPickupKey}
            />
            {tried && !pickup ? <ErrorNote error={s.rescue.errors.pickup} /> : null}
          </Card>
        </>
      ) : null}

      <ErrorNote error={failure} />
      <Button title={s.rescue.publish} onPress={publish} loading={busy} />
    </FormScreen>
  );
}
