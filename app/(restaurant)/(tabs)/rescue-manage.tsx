import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';
import { OfferCard } from '../../../src/components/restaurant/OfferCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Chips, Empty, ErrorNote, Header, LoadState, Section } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Button, Screen } from '../../../src/components/shared/index.ts';
import { useI18n } from '../../../src/i18n/index.tsx';
import { typography } from '../../../src/theme/index.ts';
import type { RescueOfferStatus } from '../../../src/types/index.ts';

type HistoryFilter = 'all' | Exclude<RescueOfferStatus, 'active'>;
const HISTORY: HistoryFilter[] = ['all', 'expired', 'closed', 'sold_out', 'cancelled'];

export default function RescueManage() {
  const s = useRestaurantStrings();
  const { data, error, reload } = useRestaurantData();
  const { t } = useI18n();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const count = (key: HistoryFilter) => (data?.pastOffers ?? []).filter((o) => key === 'all' || o.status === key).length;
  const filters = HISTORY.filter((key) => key === 'all' || count(key) > 0);
  const active = filters.includes(filter) ? filter : 'all';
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
              <Chips
                options={filters.map((key) => ({ key, label: `${key === 'all' ? s.rescue.all : t(`offerStatus.${key}`)} (${count(key)})` }))}
                selected={[active]}
                onPress={setFilter}
              />
              {data.pastOffers.filter((o) => active === 'all' || o.status === active).slice(0, 20).map((o) => <OfferCard key={o.id} offer={o} name={items.get(o.menuItemId)?.name} stock={items.get(o.menuItemId)?.inventory} onChanged={reload} />)}
            </Section>
          ) : null}
        </>
      )}
    </Screen>
  );
}
