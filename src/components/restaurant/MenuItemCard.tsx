import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { effectiveWaitMinutes } from '../../algorithms/index.ts';
import { interpolate, useI18n } from '../../i18n/index.tsx';
import { api } from '../../services/index.ts';
import { colors, spacing, typography } from '../../theme/index.ts';
import type { MenuItem, Restaurant, Result } from '../../types/index.ts';
import { Card, TextField } from '../shared/index.ts';
import { money, parseWhole, pendingFor } from './logic.ts';
import { closeOffers } from './offerActions.ts';
import { useRestaurantStrings } from './strings.ts';
import { ActionButton, ActionRow, Meta, Pill, Thumb } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';

/** At or below this the stock badge turns amber. Display only; risk comes from the shared algorithm. */
const LOW_STOCK = 5;

export function MenuItemCard({ item, restaurant, promised, onChanged }: { item: MenuItem; restaurant: Restaurant; promised: number; onChanged: () => void }) {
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

  const tags = [s.categories[item.category], diet, item.isHalal ? s.menu.halal : null].filter(Boolean).join(' · ');
  const wait = interpolate(item.waitMinutes == null ? s.menu.waitAverage : s.menu.wait, { count: effectiveWaitMinutes(item, restaurant) });

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <Thumb category={item.category} imageUrl={item.imageUrl} size={64} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={typography.subheading}>{item.name}</Text>
          <Text style={typography.caption}>{tags}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            <Pill
              label={item.inventory > 0 ? interpolate(s.menu.inStock, { count: item.inventory }) : s.menu.soldOut}
              color={item.inventory === 0 ? colors.error : item.inventory <= LOW_STOCK ? colors.warning : colors.success}
            />
            {!item.isAvailable ? <Pill label={s.menu.hidden} color={colors.textMuted} /> : null}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {item.portions.map((p) => (
          <View key={p.size} style={{ flexGrow: 1, flexBasis: 84, padding: spacing.sm, borderRadius: 10, backgroundColor: colors.background }}>
            <Text style={typography.caption}>{t(`portion.${p.size}`)}</Text>
            <Text style={typography.subheading}>{money(p.price)}</Text>
            <Text style={{ fontSize: 12, color: colors.textMuted }}>{`${p.calories} kcal`}</Text>
          </View>
        ))}
      </View>
      <Meta icon="clock" text={wait} />
      <Meta icon={item.allergens === null ? 'alert' : 'info'} text={allergens} />
      <TextField label={s.menu.stock} value={stock} onChangeText={setStock} keyboardType="number-pad" maxLength={4} error={error} />
      {stock !== String(item.inventory) ? <ActionButton variant="primary" icon="check" title={s.menu.updateStock} onPress={saveStock} loading={busy} /> : null}
      <ActionRow>
        <ActionButton icon="edit" title={s.common.edit} onPress={() => router.push({ pathname: '/menu-form', params: { id: item.id } })} />
        <ActionButton icon={item.isAvailable ? 'eyeOff' : 'eye'} title={item.isAvailable ? s.menu.hide : s.menu.show} onPress={toggleVisible} />
        <ActionButton variant="danger" icon="trash" title={s.menu.delete} onPress={remove} />
      </ActionRow>
    </Card>
  );
}
