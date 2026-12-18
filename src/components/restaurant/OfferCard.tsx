import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { interpolate, useI18n } from '../../i18n/index.tsx';
import { api } from '../../services/index.ts';
import { colors, spacing, typography } from '../../theme/index.ts';
import type { RescueOffer } from '../../types/index.ts';
import { Badge, Card } from '../shared/index.ts';
import { dateTime, money, percent } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { Bar, ErrorNote, Link, Row } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';

export function OfferCard({ offer: o, name, stock, onChanged }: { offer: RescueOffer; name?: string; stock?: number; onChanged: () => void }) {
  const s = useRestaurantStrings();
  const { t, locale } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const { run } = useSingleAction();
  const state = o.status;

  const close = () =>
    Alert.alert(s.rescue.closeTitle, s.rescue.closeBody, [
      { text: s.common.cancel, style: 'cancel' },
      {
        text: s.rescue.close,
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            const r = await api.closeRescueOffer(o.id);
            setError(r.ok ? null : r.error);
            onChanged();
          }),
      },
    ]);

  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Text style={[typography.subheading, { flex: 1 }]}>{`${name ?? s.common.removedItem} · ${t(`portion.${o.portionSize}`)}`}</Text>
        <Badge label={t(`offerStatus.${state}`)} color={state === 'active' ? colors.secondary : colors.border} />
      </View>
      <Row label={s.rescue.original} value={money(o.originalPrice)} />
      <Row label={s.rescue.price} value={money(o.rescuePrice)} />
      <Row label={s.rescue.discount} value={percent(1 - o.rescuePrice / o.originalPrice, locale)} />
      <Bar ratio={o.remaining / o.quantity} />
      <Text style={typography.caption}>
        {`${interpolate(s.rescue.remainingOf, { remaining: o.remaining, quantity: o.quantity })} · ${interpolate(s.rescue.until, { time: dateTime(o.pickupEnd) })}`}
      </Text>
      {state === 'active' && stock !== undefined && stock < o.remaining ? <ErrorNote error={interpolate(s.rescue.shortStock, { count: stock })} /> : null}
      <ErrorNote error={error} />
      {state === 'active' ? (
        <View style={{ flexDirection: 'row', gap: spacing.xl }}>
          <Link label={s.common.edit} onPress={() => router.push({ pathname: '/rescue-edit', params: { offerId: o.id } })} />
          <Link danger label={s.rescue.close} onPress={close} />
        </View>
      ) : null}
    </Card>
  );
}
