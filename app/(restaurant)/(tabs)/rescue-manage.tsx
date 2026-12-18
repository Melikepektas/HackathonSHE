import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { dateTime, money, percent } from '../../../src/components/restaurant/logic.ts';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Bar, Empty, ErrorNote, Header, LoadState, Row } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Badge, Button, Card, Screen } from '../../../src/components/shared/index.ts';
import { interpolate, useI18n } from '../../../src/i18n/index.tsx';
import { spacing, typography } from '../../../src/theme/index.ts';

export default function RescueManage() {
  const s = useRestaurantStrings();
  const { t, locale } = useI18n();
  const { data, error, reload } = useRestaurantData();
  const names = new Map(data?.menu.map((m) => [m.id, m.name]));
  return (
    <Screen>
      <Header title={s.rescue.title} />
      <Button title={s.rescue.create} onPress={() => router.push('/rescue-form')} />
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <ErrorNote error={error} />
          {data.offers.length === 0 ? <Empty text={s.rescue.empty} /> : null}
          {data.offers.map((o) => (
            <Card key={o.id}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Text style={[typography.subheading, { flex: 1 }]}>{`${names.get(o.menuItemId) ?? s.common.removedItem} · ${t(`portion.${o.portionSize}`)}`}</Text>
                <Badge label={s.rescue.active} />
              </View>
              <Row label={s.rescue.original} value={money(o.originalPrice)} />
              <Row label={s.rescue.price} value={money(o.rescuePrice)} />
              <Row label={s.rescue.discount} value={percent(1 - o.rescuePrice / o.originalPrice, locale)} />
              <Bar ratio={o.remaining / o.quantity} />
              <Text style={typography.caption}>
                {`${interpolate(s.rescue.remainingOf, { remaining: o.remaining, quantity: o.quantity })} · ${interpolate(s.rescue.until, { time: dateTime(o.pickupEnd) })}`}
              </Text>
            </Card>
          ))}
          <Text style={typography.caption}>{s.rescue.endsNote}</Text>
        </>
      )}
    </Screen>
  );
}
