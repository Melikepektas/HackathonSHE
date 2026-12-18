import { useState } from 'react';

import { Card, Button } from '@/components/shared';

import { Page, Field, useStudent } from '@/components/student/ui';
import { Hunger, Picks } from '@/components/student/food';
export default function Smart() {
  const { l } = useStudent(),
    [b, B] = useState(''),
    [time, T] = useState('30'),
    [show, S] = useState(false);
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
        <Button
          disabled={!+b || !+time}
          title={l('Önerileri göster', 'Show matches')}
          onPress={() => S(true)}
        />
      </Card>
      {show && +b > 0 && +time > 0 && <Picks budget={+b} time={+time} />}
    </Page>
  );
}
