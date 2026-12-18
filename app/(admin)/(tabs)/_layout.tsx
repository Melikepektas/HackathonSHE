import { Tabs } from 'expo-router';
import { useAdminStrings } from '../../../src/components/admin/strings.ts';
import { tabIcon, tabOptions } from '../../../src/components/restaurant/ui.tsx';

export default function AdminTabs() {
  const { tabs } = useAdminStrings();
  return (
    <Tabs screenOptions={tabOptions}>
      <Tabs.Screen name="admin-dashboard" options={{ title: tabs.dashboard, tabBarIcon: tabIcon('🏫') }} />
      <Tabs.Screen name="approvals" options={{ title: tabs.approvals, tabBarIcon: tabIcon('✅') }} />
      <Tabs.Screen name="users-manage" options={{ title: tabs.users, tabBarIcon: tabIcon('👥') }} />
      <Tabs.Screen name="campus-analytics" options={{ title: tabs.analytics, tabBarIcon: tabIcon('📊') }} />
      <Tabs.Screen name="admin-settings" options={{ title: tabs.settings, tabBarIcon: tabIcon('⚙️') }} />
    </Tabs>
  );
}
