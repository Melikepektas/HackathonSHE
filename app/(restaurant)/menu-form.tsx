import { useLocalSearchParams } from 'expo-router';
import { MenuForm } from '../../src/components/restaurant/MenuForm.tsx';
import { useRestaurantStrings } from '../../src/components/restaurant/strings.ts';
import { FormScreen, Header, LoadState } from '../../src/components/restaurant/ui.tsx';
import { useApi } from '../../src/hooks/useApi.ts';
import { useAuth } from '../../src/hooks/useAuth.tsx';
import { api, ok } from '../../src/services/index.ts';
import type { MenuItem, Result } from '../../src/types/index.ts';

/** Add (/menu-form) or edit (/menu-form?id=...) a menu item. */
export default function MenuFormScreen() {
  const s = useRestaurantStrings();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { restaurant } = useAuth();
  const { data, error, reload } = useApi<{ item: MenuItem | null }>(async (): Promise<Result<{ item: MenuItem | null }>> => {
    if (!id) return ok({ item: null });
    const r = await api.getMenuItem(id);
    return r.ok ? ok({ item: r.data }) : r;
  }, [id]);
  return (
    <FormScreen>
      <Header back title={id ? s.form.editTitle : s.form.addTitle} />
      {data && restaurant ? <MenuForm restaurantId={restaurant.id} item={data.item} /> : <LoadState error={error} reload={reload} />}
    </FormScreen>
  );
}
