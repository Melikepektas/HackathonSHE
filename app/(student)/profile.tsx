import { router } from 'expo-router';
import { Card, LanguageToggle } from '@/components/shared';
import { Page, H, Note, useStudent, Row } from '@/components/student/ui';
import { Icon, LinkRow } from '@/components/student/visual';
export default function Profile() {
  const { user, l, signOut } = useStudent();
  return (
    <Page title={l('Profil', 'Profile')}>
      <Card>
        <Row>
          <Icon name="user-round" />
          <Note>{l('Hesap', 'Account')}</Note>
        </Row>
        <H>{user?.fullName}</H>
        <Note>{user?.email}</Note>
      </Card>
      <Card>
        <LinkRow
          name="sliders-horizontal"
          title={l('Alerji ve tercihlerim', 'Allergies & preferences')}
          onPress={() => router.navigate('/preferences')}
        />
        <LinkRow
          name="trophy"
          title={l('Spor ve beslenme', 'Sport & nutrition')}
          onPress={() => router.navigate('/sport')}
        />
        <LinkRow
          name="ticket"
          title={l('Rezervasyonlarım', 'Reservations')}
          onPress={() => router.navigate('/bookings')}
        />
        <LinkRow
          name="leaf"
          title={l('Etkim ve EcoPoints', 'My impact & EcoPoints')}
          onPress={() => router.navigate('/impact')}
        />
      </Card>
      <Card>
        <Row>
          <Icon name="languages" />
          <H>{l('Dil', 'Language')}</H>
        </Row>
        <LanguageToggle />
      </Card>
      <LinkRow
        name="log-out"
        title={l('Çıkış yap', 'Sign out')}
        onPress={() => signOut()}
      />
    </Page>
  );
}
