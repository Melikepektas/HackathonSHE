import { Stack } from 'expo-router';
import { RoleGate } from '../../src/components/shared/RoleGate.tsx';
import { colors } from '../../src/theme/index.ts';

// OWNER: Zeynep (feat/business-admin). Feel free to replace Stack with Tabs; keep the RoleGate wrapper.
export default function RestaurantLayout() {
  return (
    <RoleGate role="restaurant">
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </RoleGate>
  );
}
