import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { interpolate, useI18n } from '../../i18n/index.tsx';
import { api } from '../../services/index.ts';
import { colors, spacing, typography } from '../../theme/index.ts';
import type { MenuItem, RescueOffer, RescueOfferStatus } from '../../types/index.ts';
import { Card } from '../shared/index.ts';
import { dateTime, money, percent } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { ActionButton, ActionRow, Bar, Callout, ErrorNote, Meta, Pill, Thumb } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';

const OFFER_COLOR: Record<RescueOfferStatus, string> = {
  active: colors.success, sold_out: colors.primary, expired: colors.warning, closed: colors.textMuted, cancelled: colors.error,
};

export function OfferCard({ offer: o, item, onChanged }: { offer: RescueOffer; item?: MenuItem; onChanged: () => void }) {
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
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Thumb category={item?.category} imageUrl={item?.imageUrl} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={typography.subheading}>{`${item?.name ?? s.common.removedItem} · ${t(`portion.${o.portionSize}`)}`}</Text>
          <Pill label={t(`offerStatus.${state}`)} color={OFFER_COLOR[state]} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.sm }}>
        <Text style={[typography.title, { color: colors.primary }]}>{money(o.rescuePrice)}</Text>
        <Text style={[typography.body, { color: colors.textMuted, textDecorationLine: 'line-through' }]} accessibilityLabel={`${s.rescue.original} ${money(o.originalPrice)}`}>{money(o.originalPrice)}</Text>
        <Pill centered label={interpolate(s.rescue.off, { percent: percent(1 - o.rescuePrice / o.originalPrice, locale) })} />
      </View>
      <Bar ratio={o.remaining / o.quantity} color={state === 'active' ? colors.secondary : colors.textMuted} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <Meta icon="box" text={interpolate(s.rescue.remainingOf, { remaining: o.remaining, quantity: o.quantity })} />
        <Meta icon="clock" text={interpolate(s.rescue.until, { time: dateTime(o.pickupEnd) })} />
      </View>
      {state === 'active' && item && item.inventory < o.remaining ? <Callout icon="alert" color={colors.warning} text={interpolate(s.rescue.shortStock, { count: item.inventory })} /> : null}
      <ErrorNote error={error} />
      {state === 'active' ? (
        <ActionRow>
          <ActionButton icon="edit" title={s.common.edit} onPress={() => router.push({ pathname: '/rescue-edit', params: { offerId: o.id } })} />
          <ActionButton icon="close" variant="danger" title={s.rescue.close} onPress={close} />
        </ActionRow>
      ) : null}
    </Card>
  );
}
