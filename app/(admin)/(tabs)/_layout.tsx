import { Tabs } from 'expo-router';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { tabIcon, tabOptions } from '../../../src/components/restaurant/ui.tsx';

export default function AdminTabs() {
  const { tabs } = useAdminStrings();
  return (
    <Tabs screenOptions={tabOptions}>
      <Tabs.Screen name="admin-dashboard" options={{ title: tabs.dashboard, tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="approvals" options={{ title: tabs.approvals, tabBarIcon: tabIcon('store') }} />
      <Tabs.Screen name="users-manage" options={{ title: tabs.users, tabBarIcon: tabIcon('users') }} />
      <Tabs.Screen name="campus-analytics" options={{ title: tabs.analytics, tabBarIcon: tabIcon('chart') }} />
      <Tabs.Screen name="admin-settings" options={{ title: tabs.settings, tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
