import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { interpolate, useI18n } from '../../i18n/index.tsx';
import { api } from '../../services/index.ts';
import { spacing, typography } from '../../theme/index.ts';
import type { MenuItem, Result } from '../../types/index.ts';
import { Badge, Button, Card, TextField } from '../shared/index.ts';
import { money, parseWhole, pendingFor } from './logic.ts';
import { closeOffers } from './offerActions.ts';
import { useRestaurantStrings } from './strings.ts';
import { Link, Row } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';

export function MenuItemCard({ item, promised, onChanged }: { item: MenuItem; promised: number; onChanged: () => void }) {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const [stock, setStock] = useState(String(item.inventory));
  const { busy, run: once } = useSingleAction();
  const [error, setError] = useState<string | null>(null);
  // Follow stock changes caused by reservations.
  useEffect(() => setStock(String(item.inventory)), [item.inventory]);

  const run = (action: () => Promise<Result<unknown>>) =>
    once(async () => {
      const r = await action();
      setError(r.ok ? null : t(r.error));
      if (r.ok) onChanged();
    });

  const saveStock = () => {
    const next = parseWhole(stock, 0, 9999);
    if (next === null) return setError(s.menu.invalidStock);
    if (next < promised && next < item.inventory) return setError(interpolate(s.menu.promised, { count: promised }));
    // Newly added units also count as prepared today, so the risk score stays meaningful.
    // Restocking from zero starts a new batch, which also covers the first stock entry of a new day.
    const prepared = item.inventory === 0 ? next : item.preparedToday + Math.max(0, next - item.inventory);
    return run(() => api.updateInventory(item.id, next, prepared));
  };

  const setVisible = (isAvailable: boolean) =>
    run(async () => {
      if (!isAvailable) {
        const closed = await closeOffers(item.restaurantId, (o) => o.menuItemId === item.id);
        if (!closed.ok) return closed;
      }
      return api.updateMenuItem(item.id, { isAvailable });
    });
  const toggleVisible = () => {
    if (!item.isAvailable || promised === 0) return void setVisible(!item.isAvailable);
    Alert.alert(s.menu.hideTitle, interpolate(s.menu.hideBody, { name: item.name }), [
      { text: s.common.cancel, style: 'cancel' },
      { text: s.menu.hide, style: 'destructive', onPress: () => void setVisible(false) },
    ]);
  };

  // Checked at the last moment: a student may have reserved since the list was loaded.
  const deleteItem = async (): Promise<Result<void>> => {
    const reservations = await api.listRestaurantReservations(item.restaurantId);
    if (!reservations.ok) return reservations;
    if (pendingFor(item.id, reservations.data) > 0) return { ok: false, error: s.menu.inUse };
    return api.deleteMenuItem(item.id);
  };
  const remove = () =>
    Alert.alert(s.menu.deleteTitle, interpolate(s.menu.deleteBody, { name: item.name }), [
      { text: s.common.cancel, style: 'cancel' },
      { text: s.menu.delete, style: 'destructive', onPress: () => void run(deleteItem) },
    ]);

  const diet = item.isVegan ? s.menu.vegan : item.isVegetarian ? s.menu.vegetarian : null;
  const allergens = item.allergens === null
    ? s.menu.allergensUnknown
    : item.allergens.length === 0
      ? s.menu.allergensNone
      : interpolate(s.menu.allergensList, { list: item.allergens.map((a) => s.allergens[a]).join(', ') });

  return (
    <Card>
      <Text style={typography.subheading}>{item.name}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
        <Badge label={s.categories[item.category]} />
        {diet ? <Badge label={diet} /> : null}
        {item.isHalal ? <Badge label={s.menu.halal} /> : null}
        {!item.isAvailable ? <Badge label={s.menu.hidden} color="transparent" /> : null}
      </View>
      {item.portions.map((p) => <Row key={p.size} label={t(`portion.${p.size}`)} value={`${money(p.price)} · ${p.calories} kcal`} />)}
      <Text style={typography.caption}>{allergens}</Text>
      <TextField label={s.menu.stock} value={stock} onChangeText={setStock} keyboardType="number-pad" maxLength={4} error={error} />
      {stock !== String(item.inventory) ? <Button title={s.menu.updateStock} onPress={saveStock} loading={busy} /> : null}
      <View style={{ flexDirection: 'row', gap: spacing.xl, flexWrap: 'wrap' }}>
        <Link label={s.common.edit} onPress={() => router.push({ pathname: '/menu-form', params: { id: item.id } })} />
        <Link
          label={item.isAvailable ? s.menu.hide : s.menu.show}
          onPress={toggleVisible}
        />
        <Link danger label={s.menu.delete} onPress={remove} />
      </View>
    </Card>
  );
}
