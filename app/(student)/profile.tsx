import { router } from 'expo-router';

import { Card, Button, LanguageToggle } from '@/components/shared';

import { Page, H, Note, useStudent } from '@/components/student/ui';
export default function Profile() {
  const { user, l, signOut } = useStudent();
  return (
    <Page title={l('Profil', 'Profile')}>
      <Card>
        <H>{user?.fullName}</H>
        <Note>{user?.email}</Note>
        <LanguageToggle />
      </Card>
      <Button
        title={l('Yemek tercihlerim', 'Food preferences')}
        onPress={() => router.navigate('/preferences')}
      />
      <Button
        variant="ghost"
        title={l('Rezervasyonlarım', 'Reservations')}
        onPress={() => router.navigate('/bookings')}
      />
      <Button
        variant="ghost"
        title={l('Etkim ve EcoPoints', 'My impact & EcoPoints')}
        onPress={() => router.navigate('/impact')}
      />
      <Button
        variant="ghost"
        title={l('Çıkış yap', 'Sign out')}
        onPress={() => signOut()}
      />
    </Page>
  );
}
