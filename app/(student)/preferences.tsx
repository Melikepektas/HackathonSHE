import { useState, useContext } from 'react';

import { router } from 'expo-router';
import { api } from '@/services';
import { Card, Button } from '@/components/shared';

import {
  Page,
  H,
  Row,
  Chip,
  Field,
  useStudent,
  useLoad,
  useLabels,
  toggle,
  Limits,
} from '@/components/student/ui';
import { ALLERGENS, DIETS, type StudentPreferences } from '@/types';
import { Hunger } from '@/components/student/food';
export default function Preferences() {
  const { id, l } = useStudent(),
    q = useLoad(() => api.getPreferences(id), [id]);
  return (
    <Page back title={l('Yemek tercihlerim', 'Food preferences')}>
      {q.state}
      {q.data && <Form initial={q.data} />}
    </Page>
  );
}
function Form({ initial: p }: { initial: StudentPreferences }) {
  const { id, l, act } = useStudent(),
    label = useLabels(),
    { wait, setWait } = useContext(Limits);
  const [budget, B] = useState(String(p.dailyBudget)),
    [walk, W] = useState(String(p.maxWalkMinutes)),
    [cal, K] = useState(String(p.calorieTarget ?? '')),
    [foods, F] = useState(p.favoriteFoods.join(', ')),
    [diets, D] = useState(p.diets.filter((x) => x !== 'none')),
    [allergies, A] = useState(p.allergies),
    [w, Q] = useState(wait);
  return (
    <>
      <Card>
        <Field
          num
          label={l('Günlük bütçe (₺)', 'Daily budget (₺)')}
          value={budget}
          set={B}
        />
        <Field
          num
          label={l('En fazla yürüyüş (dk)', 'Max walk (min)')}
          value={walk}
          set={W}
        />
        <Field
          num
          label={l('Öğün hedefi (kcal)', 'Meal target (kcal)')}
          value={cal}
          set={K}
        />
        <Field
          label={l(
            'Sevdiğin yemekler (virgülle ayır)',
            'Favorite meals (comma separated)',
          )}
          value={foods}
          set={F}
        />
      </Card>
      <H>{l('Beslenme', 'Diet')}</H>
      <Row>
        {DIETS.filter((x) => x !== 'none').map((x) => (
          <Chip
            key={x}
            active={diets.includes(x)}
            label={label(x)}
            on={() => D(toggle(diets, x))}
          />
        ))}
      </Row>
      <H>{l('Alerjiler', 'Allergies')}</H>
      <Row>
        {ALLERGENS.map((x) => (
          <Chip
            key={x}
            active={allergies.includes(x)}
            label={label(x)}
            on={() => A(toggle(allergies, x))}
          />
        ))}
      </Row>
      <Card>
        <H>{l('Bu cihazda saklanır', 'Saved on this device')}</H>
        <Hunger />
        <Field
          num
          label={l('En fazla bekleme (dk)', 'Max wait (min)')}
          value={w}
          set={Q}
        />
      </Card>
      <Button
        disabled={!+budget || +budget > 10000 || !walk || !w}
        title={l('Kaydet', 'Save')}
        onPress={() =>
          act(
            api.updatePreferences(id, {
              dailyBudget: +budget,
              maxWalkMinutes: +walk,
              calorieTarget: +cal || null,
              favoriteFoods: foods
                .split(',')
                .map((x) => x.trim())
                .filter(Boolean),
              diets,
              allergies,
              completed: true,
            }),
            () => {
              setWait(w);
              router.navigate('/home');
            },
          )
        }
      />
    </>
  );
}
