import { Page, useStudent } from '@/components/student/ui';
import { Deals } from '@/components/student/food';
export default function Rescue() {
  const { l } = useStudent();
  return (
    <Page title={l('Yemek kurtar', 'Rescue food')}>
      <Deals />
    </Page>
  );
}
