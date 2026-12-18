import { useState } from 'react';
import { Card } from '@/components/shared';
import type { ActivityLevel, StudentHealth, WeightGoal } from '@/types';
import { Chip, Field, H, Note, Row, useStudent } from './ui';

const GOALS: WeightGoal[] = ['lose', 'maintain', 'gain'];
const LEVELS: ActivityLevel[] = ['low', 'moderate', 'active', 'very_active'];

/** Students already sent to profile setup since the app started, so skipping it never causes a loop. */
export const setupShown = new Set<string>();

/** Empty text = not given (null). Out of range = undefined, which blocks saving. */
const inRange = (text: string, min: number, max: number) => {
  if (!text) return null;
  const n = Number(text);
  return n >= min && n <= max ? n : undefined;
};

/** Optional, owner-only body information. Recommendations do not use it. */
export function useHealthForm(initial: StudentHealth) {
  const [height, setHeight] = useState(String(initial.heightCm ?? ''));
  const [weight, setWeight] = useState(String(initial.weightKg ?? ''));
  const [goal, setGoal] = useState(initial.weightGoal ?? null);
  const [activity, setActivity] = useState(initial.activityLevel ?? null);
  const heightCm = inRange(height, 100, 250);
  const weightKg = inRange(weight, 30, 300);
  const valid = heightCm !== undefined && weightKg !== undefined;
  return {
    valid,
    patch: { heightCm, weightKg, weightGoal: goal, activityLevel: activity },
    fields: { height, setHeight, weight, setWeight, goal, setGoal, activity, setActivity, heightCm, weightKg },
  };
}

export function HealthCard({ fields: f }: { fields: ReturnType<typeof useHealthForm>['fields'] }) {
  const { l, t } = useStudent();
  const goals = { lose: l('Kilo vermek', 'Lose weight'), maintain: l('Kilomu korumak', 'Maintain'), gain: l('Kilo almak', 'Gain weight') };
  const levels = { low: l('Az', 'Low'), moderate: l('Orta', 'Moderate'), active: l('Aktif', 'Active'), very_active: l('Çok aktif', 'Very active') };
  return (
    <Card>
      <H>{l('Vücut bilgilerim', 'Body information')}</H>
      <Note>
        {l(
          'İsteğe bağlı ve özel: arkadaşların, restoranlar ve yöneticiler göremez. Öneriler bu bilgileri değil, öğün hedefini kullanır.',
          'Optional and private: friends, restaurants and admins cannot see it. Suggestions use your meal target, not this information.',
        )}
      </Note>
      <Field num label={l('Boy (cm)', 'Height (cm)')} value={f.height} set={f.setHeight} />
      {f.heightCm === undefined ? <Note>{t('profile.errors.heightRange')}</Note> : null}
      <Field num label={l('Kilo (kg)', 'Weight (kg)')} value={f.weight} set={f.setWeight} />
      {f.weightKg === undefined ? <Note>{t('profile.errors.weightRange')}</Note> : null}
      <Note>{l('Hedefim', 'My goal')}</Note>
      <Row>
        {GOALS.map((x) => (
          <Chip key={x} label={goals[x]} active={f.goal === x} on={() => f.setGoal(f.goal === x ? null : x)} />
        ))}
      </Row>
      <Note>{l('Günlük hareketim', 'Daily activity')}</Note>
      <Row>
        {LEVELS.map((x) => (
          <Chip key={x} label={levels[x]} active={f.activity === x} on={() => f.setActivity(f.activity === x ? null : x)} />
        ))}
      </Row>
    </Card>
  );
}
