import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { interpolate, useI18n } from '../../i18n/index.tsx';
import { api } from '../../services/index.ts';
import { typography } from '../../theme/index.ts';
import type { RescueOffer } from '../../types/index.ts';
import { Button, Card, TextField } from '../shared/index.ts';
import { clock, dateTime, money, offerableStock, parseMoney, parseWhole, pickupOptions } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { Chips, ErrorNote, Row } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';
import type { RestaurantData } from './useRestaurantData.ts';

export function OfferEditForm({ offer, data }: { offer: RescueOffer; data: RestaurantData }) {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const [price, setPrice] = useState(String(offer.rescuePrice));
  const [units, setUnits] = useState<string | null>(null); // null = untouched, follows live reservations
  const [pickupKey, setPickupKey] = useState('keep');
  const [failure, setFailure] = useState<string | null>(null);
  const { busy, run } = useSingleAction();

  const item = data.menu.find((m) => m.id === offer.menuItemId);
  const max = item ? offerableStock(item, data.offers.filter((o) => o.id !== offer.id)) : 0;
  const rescuePrice = parseMoney(price);
  const priceOk = rescuePrice !== null && rescuePrice > 0 && rescuePrice < offer.originalPrice;
  const remaining = parseWhole(units ?? String(offer.remaining), 1, max);
  const pickups = pickupOptions(data.restaurant, new Date());
  const pickup = pickups.find((p) => p.key === pickupKey);

  const save = async () => {
    if (!priceOk || rescuePrice === null || remaining === null) return;
    const r = await api.updateRescueOffer(offer.id, {
      rescuePrice,
      // The service works with the total, so add the units students already took.
      ...(units !== null ? { quantity: offer.quantity - offer.remaining + remaining } : {}),
      ...(pickup ? { pickupEnd: pickup.end.toISOString() } : {}),
    });
    if (!r.ok) return setFailure(r.error);
    router.back();
  };

  return (
    <>
      <Card>
        <Text style={typography.subheading}>{`${item?.name ?? s.common.removedItem} · ${t(`portion.${offer.portionSize}`)}`}</Text>
        <Row label={s.rescue.original} value={money(offer.originalPrice)} />
        <TextField
          label={`${s.rescue.price} (₺)`} value={price} onChangeText={setPrice} keyboardType="decimal-pad"
          error={priceOk ? null : interpolate(s.rescue.errors.price, { price: offer.originalPrice })}
        />
        <TextField
          label={interpolate(s.rescue.quantity, { max })} value={units ?? String(offer.remaining)} onChangeText={setUnits} keyboardType="number-pad" maxLength={4}
          error={remaining !== null ? null : max > 0 ? interpolate(s.rescue.errors.quantity, { max }) : interpolate(s.rescue.shortStock, { count: 0 })}
        />
        <Text style={typography.subheading}>{s.rescue.pickup}</Text>
        <Chips
          options={[
            { key: 'keep', label: interpolate(s.rescue.keepPickup, { time: dateTime(offer.pickupEnd) }) },
            ...pickups.map((p) => ({ key: p.key, label: p.hours ? interpolate(s.rescue.hours, { count: p.hours }) : interpolate(s.rescue.closing, { time: clock(p.end) }) })),
          ]}
          selected={[pickupKey]}
          onPress={setPickupKey}
        />
      </Card>
      <ErrorNote error={failure} />
      <Button title={s.common.save} onPress={() => void run(save)} loading={busy} />
    </>
  );
}
