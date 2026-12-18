import { router } from 'expo-router';
import { useState } from 'react';
import { isValidEmail, isValidPhone } from '../../algorithms/index.ts';
import { useAuth } from '../../hooks/useAuth.tsx';
import { useI18n } from '../../i18n/index.tsx';
import { api } from '../../services/index.ts';
import type { Restaurant } from '../../types/index.ts';
import { Button, TextField } from '../shared/index.ts';
import { isTime, parseWhole } from './logic.ts';
import { useRestaurantStrings } from './strings.ts';
import { ErrorNote, FormGroup } from './ui.tsx';
import { useSingleAction } from './useSingleAction.ts';

export function ProfileForm({ restaurant }: { restaurant: Restaurant }) {
  const s = useRestaurantStrings();
  const { t } = useI18n();
  const { refresh } = useAuth();
  const [f, setF] = useState({
    name: restaurant.name, description: restaurant.description, cuisine: restaurant.cuisine, phone: restaurant.phone ?? '', contactEmail: restaurant.contactEmail ?? '', location: restaurant.location,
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
    if (f.phone.trim() && !isValidPhone(f.phone)) e.phone = t('errors.invalidPhone');
    if (f.contactEmail.trim() && !isValidEmail(f.contactEmail.trim())) e.contactEmail = t('auth.errors.invalidEmail');
    if (wait === null) e.wait = s.profile.errors.minutes;
    if (walk === null) e.walk = s.profile.errors.minutes;
    setErrors(e);
    if (Object.keys(e).length || wait === null || walk === null) return;
    const r = await api.updateRestaurant(restaurant.id, {
      name: f.name.trim(), description: f.description.trim(), cuisine: f.cuisine.trim(), location: f.location.trim(),
      openTime: f.openTime, closeTime: f.closeTime, avgWaitMinutes: wait, walkMinutes: walk,
      phone: f.phone.trim() || null, contactEmail: f.contactEmail.trim() || null,
    });
    if (!r.ok) return setFailure(r.error);
    await refresh();
    router.back();
  };

  return (
    <>
      <FormGroup icon="store" title={s.form.basics}>
        <TextField label={s.profile.name} maxLength={80} {...field('name')} />
        <TextField label={s.profile.description} maxLength={300} multiline {...field('description')} />
        <TextField label={s.profile.cuisine} maxLength={40} {...field('cuisine')} />
        <TextField label={s.profile.location} maxLength={80} {...field('location')} />
      </FormGroup>
      <FormGroup icon="clock" title={s.profile.hours}>
        <TextField label={s.profile.open} maxLength={5} keyboardType="numbers-and-punctuation" {...field('openTime')} />
        <TextField label={s.profile.close} maxLength={5} keyboardType="numbers-and-punctuation" {...field('closeTime')} />
      </FormGroup>
      <FormGroup icon="phone" title={s.profile.contact}>
        <TextField label={s.profile.phone} maxLength={20} keyboardType="phone-pad" {...field('phone')} />
        <TextField label={s.profile.contactEmail} maxLength={80} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} {...field('contactEmail')} />
      </FormGroup>
      <FormGroup icon="pin" title={s.profile.times}>
        <TextField label={s.profile.wait} maxLength={3} keyboardType="number-pad" {...field('wait')} />
        <TextField label={s.profile.walk} maxLength={3} keyboardType="number-pad" {...field('walk')} />
      </FormGroup>
      <ErrorNote error={failure} />
      <Button title={s.common.save} onPress={() => void run(save)} loading={busy} />
    </>
  );
}
