import { router } from 'expo-router';
import { Text } from 'react-native';
import { OfferCard } from '../../../src/components/restaurant/OfferCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Empty, ErrorNote, Header, LoadState, Section } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Button, Screen } from '../../../src/components/shared/index.ts';
import { typography } from '../../../src/theme/index.ts';

export default function RescueManage() {
  const s = useRestaurantStrings();
  const { data, error, reload } = useRestaurantData();
  const items = new Map(data?.menu.map((m) => [m.id, m]));
  return (
    <Screen>
      <Header title={s.rescue.title} />
      <Button title={s.rescue.create} onPress={() => router.push('/rescue-form')} />
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <ErrorNote error={error} />
          {data.offers.length === 0 ? <Empty text={s.rescue.empty} /> : null}
          {data.offers.map((o) => <OfferCard key={o.id} offer={o} name={items.get(o.menuItemId)?.name} stock={items.get(o.menuItemId)?.inventory} onChanged={reload} />)}
          <Text style={typography.caption}>{s.rescue.endsNote}</Text>
          {data.pastOffers.length ? (
            <Section title={s.rescue.past}>
              {data.pastOffers.slice(0, 20).map((o) => <OfferCard key={o.id} offer={o} name={items.get(o.menuItemId)?.name} stock={items.get(o.menuItemId)?.inventory} onChanged={reload} />)}
            </Section>
          ) : null}
        </>
      )}
    </Screen>
  );
}
