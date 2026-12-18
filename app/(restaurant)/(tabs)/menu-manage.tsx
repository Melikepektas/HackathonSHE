import { router } from 'expo-router';
import { useState } from 'react';
import { promisedUnits } from '../../../src/components/restaurant/logic.ts';
import { MenuItemCard } from '../../../src/components/restaurant/MenuItemCard.tsx';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { Empty, ErrorNote, FormScreen, Header, LoadState } from '../../../src/components/restaurant/ui.tsx';
import { useRestaurantData } from '../../../src/components/restaurant/useRestaurantData.ts';
import { Button, TextField } from '../../../src/components/shared/index.ts';
import { useI18n } from '../../../src/i18n/index.tsx';

export default function MenuManage() {
  const s = useRestaurantStrings();
  const { locale } = useI18n();
  const { data, error, reload } = useRestaurantData();
  const [query, setQuery] = useState('');
  const q = query.trim().toLocaleLowerCase(locale);
  const items = (data?.menu ?? []).filter((m) => m.name.toLocaleLowerCase(locale).includes(q));
  return (
    <FormScreen inTabs>
      <Header title={s.menu.title} />
      <Button title={s.menu.add} onPress={() => router.push('/menu-form')} />
      {!data ? <LoadState error={error} reload={reload} /> : (
        <>
          <ErrorNote error={error} />
          {data.menu.length > 3 ? <TextField label={s.menu.search} value={query} onChangeText={setQuery} /> : null}
          {items.length === 0 ? <Empty icon="menu" text={data.menu.length ? s.menu.noMatch : s.menu.empty} /> : null}
          {items.map((item) => (
            <MenuItemCard key={item.id} item={item} restaurant={data.restaurant} promised={promisedUnits(item.id, data.offers)} onChanged={reload} />
          ))}
        </>
      )}
    </FormScreen>
  );
}
