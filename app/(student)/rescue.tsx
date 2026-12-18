import { Card } from '@/components/shared';
import { Icon } from '@/components/student/visual';
import { Note, H } from '@/components/student/ui';
import { Page, useStudent } from '@/components/student/ui';
import { Deals } from '@/components/student/food';
export default function Rescue() {
  const { l } = useStudent();
  return (
    <Page title={l('Yemek kurtar', 'Rescue food')}>
      <Card>
        <Icon name="leaf" />
        <H>
          {l('Son porsiyonlara şans ver', 'Give surplus food a second chance')}
        </H>
        <Note>
          {l(
            'Kalan porsiyonları indirimle ayırt. Teslim saatini kontrol etmeyi unutma.',
            'Reserve surplus portions for less. Check the pickup window before you book.',
          )}
        </Note>
      </Card>
      <Deals />
    </Page>
  );
}
