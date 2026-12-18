import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { interpolate, useI18n } from '../../i18n/index.tsx';
import { api, type MenuItemInput } from '../../services/index.ts';
import { colors, radius, spacing, typography } from '../../theme/index.ts';
import { ALLERGENS, type Allergen, type FoodCategory, type MenuItem, type PortionSize } from '../../types/index.ts';
import { Button, TextField } from '../shared/index.ts';
import { dietConflicts, parseMoney, parseWhole } from './logic.ts';
import { closeOffers } from './offerActions.ts';
import { useRestaurantStrings } from './strings.ts';
import { Callout, Chips, ErrorNote, FormGroup, Meta, Toggle } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';

const SIZES: PortionSize[] = ['small', 'regular', 'large'];
const LABEL = { ...typography.subheading, fontSize: 14 };
type AllergenMode = 'unknown' | 'none' | 'some';
interface PortionDraft { on: boolean; price: string; calories: string; grams: string }
type Errors = Record<string, string | undefined>;

const draftPortion = (item: MenuItem | null, size: PortionSize): PortionDraft => {
  const p = item?.portions.find((x) => x.size === size);
  const removed = item?.inactivePortions?.find((x) => x.size === size);
  if (removed) return { on: false, price: String(removed.price), calories: String(removed.calories || ''), grams: String(removed.grams || '') };
  if (!p) return { on: !item && size === 'regular', price: '', calories: '', grams: '' };
  return { on: true, price: String(p.price), calories: p.calories ? String(p.calories) : '', grams: p.grams ? String(p.grams) : '' };
};

export function MenuForm({ restaurantId, item }: { restaurantId: string; item: MenuItem | null }) {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const [name, setName] = useState(item?.name ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [category, setCategory] = useState<FoodCategory>(item?.category ?? 'main');
  const [vegetarian, setVegetarian] = useState(item?.isVegetarian ?? false);
  const [vegan, setVegan] = useState(item?.isVegan ?? false);
  const [halal, setHalal] = useState(item?.isHalal ?? false);
  const [mode, setMode] = useState<AllergenMode>(!item || item.allergens === null ? 'unknown' : item.allergens.length ? 'some' : 'none');
  const [allergens, setAllergens] = useState<Allergen[]>(item?.allergens ?? []);
  const [ingredients, setIngredients] = useState((item?.ingredients ?? []).join(', '));
  const [portions, setPortions] = useState<Record<PortionSize, PortionDraft>>({
    small: draftPortion(item, 'small'), regular: draftPortion(item, 'regular'), large: draftPortion(item, 'large'),
  });
  const [stock, setStock] = useState('');
  const [wait, setWait] = useState(item?.waitMinutes == null ? '' : String(item.waitMinutes));
  const [available, setAvailable] = useState(item?.isAvailable ?? true);
  const [errors, setErrors] = useState<Errors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const { busy, run } = useSingleAction();

  const patchPortion = (size: PortionSize, patch: Partial<PortionDraft>) => setPortions((p) => ({ ...p, [size]: { ...p[size], ...patch } }));

  // Only portions students can choose right now need a confirmation.
  const togglePortion = (size: PortionSize, on: boolean) => {
    if (on || !item?.portions.some((p) => p.size === size)) return patchPortion(size, { on });
    Alert.alert(s.form.removeTitle, interpolate(s.form.removeBody, { size: t(`portion.${size}`) }), [
      { text: s.common.cancel, style: 'cancel' },
      { text: s.form.remove, style: 'destructive', onPress: () => patchPortion(size, { on: false }) },
    ]);
  };

  const submit = async () => {
    const e: Errors = {};
    const declared = mode === 'unknown' ? null : mode === 'none' ? [] : allergens;
    if (!name.trim()) e.name = s.form.errors.name;
    if (mode === 'some' && allergens.length === 0) e.allergens = s.form.errors.allergens;
    for (const [diet, on] of [['vegan', vegan], ['vegetarian', vegetarian && !vegan]] as const) {
      const clash = on ? dietConflicts(diet, declared) : [];
      if (clash.length) e.allergens = interpolate(s.form.errors[diet], { list: clash.map((a) => s.allergens[a]).join(', ') });
    }
    const parsed: MenuItemInput['portions'] = [];
    for (const size of SIZES) {
      const p = portions[size];
      if (!p.on) continue;
      const price = parseMoney(p.price);
      const calories = parseWhole(p.calories, 1, 9999);
      const grams = p.grams.trim() ? parseWhole(p.grams, 0, 9999) : 0;
      if (!price) e[`${size}.price`] = s.form.errors.price;
      if (calories === null) e[`${size}.calories`] = s.form.errors.calories;
      if (grams === null) e[`${size}.grams`] = s.form.errors.grams;
      if (price && calories !== null && grams !== null) parsed.push({ size, price, calories, grams });
    }
    if (!SIZES.some((size) => portions[size].on)) e.portions = s.form.errors.portions;
    if (item && available) {
      // A rescue offer must stay cheaper than the regular price.
      const offers = await api.listRestaurantOffers(restaurantId, 'active');
      if (!offers.ok) return setFailure(offers.error);
      for (const o of offers.data.filter((x) => x.menuItemId === item.id)) {
        const p = parsed.find((x) => x.size === o.portionSize);
        if (p && p.price <= o.rescuePrice) e[`${p.size}.price`] = interpolate(s.form.errors.offerPrice, { price: o.rescuePrice });
      }
    }
    const units = item ? 0 : parseWhole(stock, 0, 9999);
    if (units === null) e.stock = s.form.errors.stock;
    const waitMinutes = wait.trim() ? parseWhole(wait, 0, 240) : null;
    if (wait.trim() && waitMinutes === null) e.wait = s.profile.errors.minutes;
    setErrors(e);
    setFailure(Object.keys(e).length ? s.form.errors.fix : null);
    if (Object.keys(e).length || units === null) return;

    const fields = {
      name: name.trim(), description: description.trim(), category, isVegetarian: vegetarian || vegan, isVegan: vegan, isHalal: halal,
      allergens: declared, ingredients: ingredients.split(',').map((x) => x.trim()).filter(Boolean), portions: parsed, isAvailable: available,
      waitMinutes,
    };
    // Stock is edited on the menu screen, so saving this form never overwrites live stock.
    const r = item
      ? await api.updateMenuItem(item.id, fields)
      : await api.addMenuItem(restaurantId, { ...fields, inventory: units, preparedToday: units });
    if (!r.ok) return setFailure(r.error);
    if (item) {
      // Students cannot reserve a hidden item or a removed portion, so its offers must not stay open.
      const closed = await closeOffers(restaurantId, (o) => o.menuItemId === item.id && (!available || !parsed.some((p) => p.size === o.portionSize)));
      if (!closed.ok) return setFailure(closed.error);
    }
    router.back();
  };

  return (
    <>
      <FormGroup icon="menu" title={s.form.basics}>
        <TextField label={s.form.name} value={name} onChangeText={setName} maxLength={80} error={errors.name} />
        <TextField label={s.form.description} value={description} onChangeText={setDescription} maxLength={300} multiline />
        <Text style={LABEL}>{s.form.category}</Text>
        <Chips options={(Object.keys(s.categories) as FoodCategory[]).map((key) => ({ key, label: s.categories[key] }))} selected={[category]} onPress={setCategory} />
        <Toggle label={s.form.available} value={available} onChange={setAvailable} />
      </FormGroup>

      <FormGroup icon="tag" title={s.form.portions}>
        {errors.portions ? <ErrorNote error={errors.portions} /> : null}
        {SIZES.map((size) => {
          const p = portions[size];
          return (
            <View key={size} style={{ gap: spacing.sm, padding: spacing.md, borderRadius: radius.md, backgroundColor: colors.background }}>
              <Toggle label={t(`portion.${size}`)} value={p.on} onChange={(on) => togglePortion(size, on)} />
              {!p.on && item?.inactivePortions?.some((x) => x.size === size) ? <Text style={typography.caption}>{s.form.wasRemoved}</Text> : null}
              {p.on ? (
                <>
                  <TextField label={s.form.price} value={p.price} onChangeText={(price) => patchPortion(size, { price })} keyboardType="decimal-pad" error={errors[`${size}.price`]} />
                  <TextField label={s.form.calories} value={p.calories} onChangeText={(calories) => patchPortion(size, { calories })} keyboardType="number-pad" error={errors[`${size}.calories`]} />
                  <TextField label={s.form.grams} value={p.grams} onChangeText={(grams) => patchPortion(size, { grams })} keyboardType="number-pad" error={errors[`${size}.grams`]} />
                </>
              ) : null}
            </View>
          );
        })}
      </FormGroup>

      <FormGroup icon="box" title={s.form.inventory}>
        {item ? <Meta icon="info" text={interpolate(s.menu.inStock, { count: item.inventory })} /> : (
          <TextField label={s.form.stock} value={stock} onChangeText={setStock} keyboardType="number-pad" maxLength={4} error={errors.stock} />
        )}
        <TextField label={s.form.wait} value={wait} onChangeText={setWait} keyboardType="number-pad" maxLength={3} error={errors.wait} />
      </FormGroup>

      <FormGroup icon="salad" title={s.form.diet}>
        <Toggle label={s.menu.vegetarian} value={vegetarian || vegan} onChange={(v) => { setVegetarian(v); if (!v) setVegan(false); }} />
        <Toggle label={s.menu.vegan} value={vegan} onChange={(v) => { setVegan(v); if (v) setVegetarian(true); }} />
        <Toggle label={s.menu.halal} value={halal} onChange={setHalal} />
        <Text style={LABEL}>{s.form.allergens}</Text>
        <Chips<AllergenMode>
          options={[{ key: 'unknown', label: s.form.allergenUnknown }, { key: 'none', label: s.form.allergenNone }, { key: 'some', label: s.form.allergenSome }]}
          selected={[mode]}
          onPress={setMode}
        />
        {mode === 'unknown' ? <Callout icon="info" color={colors.warning} text={s.form.unknownNote} /> : null}
        {mode === 'some' ? (
          <Chips
            options={ALLERGENS.map((key) => ({ key, label: s.allergens[key] }))}
            selected={allergens}
            onPress={(a) => setAllergens((list) => (list.includes(a) ? list.filter((x) => x !== a) : [...list, a]))}
          />
        ) : null}
        <ErrorNote error={errors.allergens ?? null} />
        <TextField label={s.form.ingredients} value={ingredients} onChangeText={setIngredients} maxLength={400} multiline />
      </FormGroup>

      <ErrorNote error={failure} />
      <Button title={s.common.save} onPress={() => void run(submit)} loading={busy} />
    </>
  );
}
