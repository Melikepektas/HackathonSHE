import { Stack } from 'expo-router';
import { RoleGate } from '../../src/components/shared/RoleGate.tsx';
import { colors } from '../../src/theme/index.ts';

// OWNER: Berfin (feat/student-ui). Feel free to replace Stack with Tabs; keep the RoleGate wrapper.
export default function StudentLayout() {
  return (
    <RoleGate role="student">
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </RoleGate>
  );
}
