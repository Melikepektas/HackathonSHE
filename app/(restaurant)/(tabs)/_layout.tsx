import { Tabs } from 'expo-router';
import { useRestaurantStrings } from '../../../src/components/restaurant/strings.ts';
import { tabIcon, tabOptions } from '../../../src/components/restaurant/ui.tsx';

export default function RestaurantTabs() {
  const { tabs } = useRestaurantStrings();
  return (
    <Tabs screenOptions={tabOptions}>
      <Tabs.Screen name="dashboard" options={{ title: tabs.dashboard, tabBarIcon: tabIcon('🏠') }} />
      <Tabs.Screen name="menu-manage" options={{ title: tabs.menu, tabBarIcon: tabIcon('🍽️') }} />
      <Tabs.Screen name="rescue-manage" options={{ title: tabs.rescue, tabBarIcon: tabIcon('🌱') }} />
      <Tabs.Screen name="reservations-manage" options={{ title: tabs.reservations, tabBarIcon: tabIcon('🧾') }} />
      <Tabs.Screen name="restaurant-analytics" options={{ title: tabs.analytics, tabBarIcon: tabIcon('📊') }} />
    </Tabs>
  );
}
