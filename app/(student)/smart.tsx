import { router } from 'expo-router';
import { api } from '@/services';
import {
  Note,
  Row,
  Chip,
  Limits,
  useLoad,
  useLabels,
} from '@/components/student/ui';
import { useContext } from 'react';
import { useState } from 'react';

import { Card, Button } from '@/components/shared';

import { Page, Field, useStudent } from '@/components/student/ui';
import { Hunger, Picks } from '@/components/student/food';
export default function Smart() {
  const { l, id } = useStudent(),
    [b, B] = useState(''),
    [time, T] = useState('30'),
    [show, S] = useState(false);
  const prefs = useLoad(() => api.getPreferences(id), [id]),
    label = useLabels(),
    { wait } = useContext(Limits);
  return (
    <Page back title={l('Bana yemek öner', 'Find my meal')}>
      <Card>
        <Field num label={l('Bütçe (₺)', 'Budget (₺)')} value={b} set={B} />
        <Hunger />
        <Field
          num
          label={l(
            'Yürüyüş ve sıra için süre (dk)',
            'Walking and waiting time (min)',
          )}
          value={time}
          set={T}
        />
        <Row>
          {['15', '30', '45'].map((x) => (
            <Chip
              key={x}
              label={x + l(' dk', ' min')}
              active={time === x}
              on={() => T(x)}
            />
          ))}
        </Row>
        {prefs.state}
        {prefs.data && (
          <>
            <Note>
              {l('En fazla bekleme', 'Max wait')} · {wait} {l('dk', 'min')} ·{' '}
              {prefs.data.diets
                .filter((x) => x !== 'none')
                .map(label)
                .join(', ') || l('Tüm beslenme türleri', 'All diets')}
            </Note>
            <Note>
              {l('Alerjiler', 'Allergies')} ·{' '}
              {[
                ...prefs.data.allergies.map(label),
                ...prefs.data.otherAllergies,
              ].join(', ') || l('Belirtilmedi', 'Not specified')}
            </Note>
          </>
        )}
        <Chip
          label={l('Beslenme ve alerjileri düzenle', 'Edit diet and allergies')}
          on={() => router.navigate('/preferences')}
        />
        <Button
          disabled={!prefs.data || !+b || !+time}
          title={l('Önerileri göster', 'Show matches')}
          onPress={() => S(true)}
        />
      </Card>
      {show && +b > 0 && +time > 0 && <Picks budget={+b} time={+time} />}
    </Page>
  );
}
