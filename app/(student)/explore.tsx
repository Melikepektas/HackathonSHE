import { FoodImage } from '@/components/shared';
import { Photo } from '@/components/student/visual';
import {
  contacts,
  selectable,
  available,
} from '@/components/student/contracts';
import { useState, useContext } from 'react';
import { View } from 'react-native';

import { api } from '@/services';
import { Card, Button } from '@/components/shared';

import {
  Page,
  H,
  Note,
  Row,
  Chip,
  Field,
  useStudent,
  useLoad,
  Limits,
} from '@/components/student/ui';
import { Meal } from '@/components/student/food';
import { checkItemSafety } from '@/algorithms/recommendation';
import { recommendPortion } from '@/algorithms/portion';
export default function Explore() {
  const { id, l, t, locale } = useStudent(),
    { hunger } = useContext(Limits);
  const [search, S] = useState(''),
    [budget, B] = useState(''),
    [diet, D] = useState(''),
    [category, C] = useState(''),
    [open, O] = useState('');
  const q = useLoad(async () => {
    const p = await api.getPreferences(id);
    if (!p.ok) return p;
    const rs = await api.listRestaurants();
    if (!rs.ok) return rs;
    const data = [];
    for (const r of rs.data) {
      const items = await api.listMenu(r.id);
      if (!items.ok) return items;
      data.push({
        r,
        items: items.data
          .map((m) => ({ ...m, portions: m.portions.filter(selectable) }))
          .filter((m) => available(m) && checkItemSafety(m, p.data).safe),
        prefs: p.data,
      });
    }
    return { ok: true as const, data };
  }, [id]);
  const places = q.data
    ?.filter(
      ({ r }) =>
        (!category || category === r.cuisine) &&
        r.name
          .toLocaleLowerCase(locale)
          .includes(search.toLocaleLowerCase(locale)),
    )
    .map((x) => ({
      ...x,
      items: x.items.filter(
        (m) =>
          (!diet || (diet === 'v' ? m.isVegan : m.isVegetarian)) &&
          m.portions.some((p) => !budget || p.price <= +budget),
      ),
    }))
    .filter((x) => x.items.length);
  return (
    <Page title={l('Keşfet', 'Explore')}>
      <Field
        label={l('Restoran ara', 'Search restaurants')}
        value={search}
        set={S}
      />
      <Field
        num
        label={l('En fazla (₺)', 'Max price (₺)')}
        value={budget}
        set={B}
      />
      <Row>
        {Array.from(new Set(q.data?.map((x) => x.r.cuisine))).map((x) => (
          <Chip
            key={x}
            label={x}
            active={category === x}
            on={() => C(category === x ? '' : x)}
          />
        ))}
      </Row>
      <Row>
        <Chip
          label="Vegan"
          active={diet === 'v'}
          on={() => D(diet === 'v' ? '' : 'v')}
        />
        <Chip
          label={l('Vejetaryen', 'Vegetarian')}
          active={diet === 'veg'}
          on={() => D(diet === 'veg' ? '' : 'veg')}
        />
      </Row>
      <Note>{t('app.allergyDisclaimer')}</Note>
      {q.state}
      {!!q.data?.length && !places?.length && (
        <Note>{l('Eşleşme yok', 'No matches')}</Note>
      )}
      {places?.map(({ r, items, prefs }) => (
        <View key={r.id} style={{ gap: 10 }}>
          <Card>
            {r.imageUrl?.trim().startsWith('https://') ? (
              <FoodImage
                key={r.imageUrl}
                uri={r.imageUrl.trim()}
                label={r.name}
                category={items[0]?.category}
                height={112}
              />
            ) : (
              items[0] && <Photo compact item={items[0]} />
            )}
            <H>{r.name}</H>
            <Note>
              {r.cuisine} · {r.location} · {r.walkMinutes}{' '}
              {l('dk yürüyüş', 'min walk')}
            </Note>
            {open === r.id && (
              <>
                <Note>
                  {r.description} · {r.openTime} – {r.closeTime}
                </Note>
                {contacts(r).phone && (
                  <Note>
                    {l('Telefon', 'Phone')} · {contacts(r).phone}
                  </Note>
                )}
                {contacts(r).email && (
                  <Note>
                    {l('E-posta', 'Email')} · {contacts(r).email}
                  </Note>
                )}
              </>
            )}
            <Button
              variant="ghost"
              title={
                open === r.id
                  ? l('Kapat', 'Close')
                  : l('Menüyü aç', 'Open menu')
              }
              onPress={() => O(open === r.id ? '' : r.id)}
            />
          </Card>
          {open === r.id &&
            items.map((m) => (
              <Meal
                refresh={q.reload}
                key={m.id}
                restaurant={r}
                menuItem={m}
                limit={+budget}
                best={
                  recommendPortion({
                    item: m,
                    hunger,
                    budget: +budget || prefs.dailyBudget,
                    calorieTarget: prefs.calorieTarget,
                  })?.size
                }
              />
            ))}
        </View>
      ))}
    </Page>
  );
}
