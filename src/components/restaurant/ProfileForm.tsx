import { router } from 'expo-router';
import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth.tsx';
import { api } from '../../services/index.ts';
import type { Restaurant } from '../../types/index.ts';
import { Button, Card, TextField } from '../shared/index.ts';
import { isTime, parseWhole } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { ErrorNote } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';

export function ProfileForm({ restaurant }: { restaurant: Restaurant }) {
  const s = useRestaurantStrings();
  const { refresh } = useAuth();
  const [f, setF] = useState({
    name: restaurant.name, description: restaurant.description, cuisine: restaurant.cuisine, contact: restaurant.contact ?? '', location: restaurant.location,
    openTime: restaurant.openTime, closeTime: restaurant.closeTime, wait: String(restaurant.avgWaitMinutes), walk: String(restaurant.walkMinutes),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const { busy, run } = useSingleAction();
  const field = (key: keyof typeof f) => ({ value: f[key], onChangeText: (v: string) => setF((p) => ({ ...p, [key]: v })), error: errors[key] });

  const save = async () => {
    const wait = parseWhole(f.wait, 0, 240);
    const walk = parseWhole(f.walk, 0, 240);
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = s.common.required;
    if (!f.location.trim()) e.location = s.common.required;
    if (!isTime(f.openTime)) e.openTime = s.profile.errors.time;
    if (!isTime(f.closeTime)) e.closeTime = s.profile.errors.time;
    else if (f.openTime === f.closeTime) e.closeTime = s.profile.errors.sameTime;
    if (wait === null) e.wait = s.profile.errors.minutes;
    if (walk === null) e.walk = s.profile.errors.minutes;
    setErrors(e);
    if (Object.keys(e).length || wait === null || walk === null) return;
    const r = await api.updateRestaurant(restaurant.id, {
      name: f.name.trim(), description: f.description.trim(), cuisine: f.cuisine.trim(), location: f.location.trim(),
      openTime: f.openTime, closeTime: f.closeTime, avgWaitMinutes: wait, walkMinutes: walk,
      // Sent only when changed, so saving still works before the new column is migrated.
      ...(f.contact.trim() !== (restaurant.contact ?? '') ? { contact: f.contact.trim() || null } : {}),
    });
    if (!r.ok) return setFailure(r.error);
    await refresh();
    router.back();
  };

  return (
    <Card>
      <TextField label={s.profile.name} maxLength={80} {...field('name')} />
      <TextField label={s.profile.description} maxLength={300} multiline {...field('description')} />
      <TextField label={s.profile.cuisine} maxLength={40} {...field('cuisine')} />
      <TextField label={s.profile.location} maxLength={80} {...field('location')} />
      <TextField label={s.profile.contact} maxLength={80} autoCapitalize="none" {...field('contact')} />
      <TextField label={s.profile.open} maxLength={5} keyboardType="numbers-and-punctuation" {...field('openTime')} />
      <TextField label={s.profile.close} maxLength={5} keyboardType="numbers-and-punctuation" {...field('closeTime')} />
      <TextField label={s.profile.wait} maxLength={3} keyboardType="number-pad" {...field('wait')} />
      <TextField label={s.profile.walk} maxLength={3} keyboardType="number-pad" {...field('walk')} />
      <ErrorNote error={failure} />
      <Button title={s.common.save} onPress={() => void run(save)} loading={busy} />
    </Card>
  );
}
