import { tr as turkish } from '../../i18n/tr.ts';
import { en as english } from '../../i18n/en.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  available,
  contacts,
  selectable,
  statusInfo,
  waitFor,
} from './contracts.ts';
import type {
  MenuItem,
  Restaurant,
  RescueOffer,
  PortionOption,
} from '../../types/index.ts';
const portion = { isActive: true, id: 's', size: 'small' } as PortionOption;
const meal = {
  id: 'item',
  inventory: 1,
  isAvailable: true,
  portions: [portion],
} as MenuItem;
const offer = {
  menuItemId: 'item',
  remaining: 1,
  status: 'active',
  portionSize: 'small',
  pickupEnd: new Date(1000).toISOString(),
} as RescueOffer;
test('active and historical labels in both locales', () => {
  for (const [status, tr, en, active] of [
    ['pending', 'Onay Bekliyor', 'Awaiting Confirmation', true],
    ['confirmed', 'Teslim Alınmayı Bekliyor', 'Ready for Pickup', true],
    ['completed', 'Tamamlandı', 'Completed', false],
    ['cancelled', 'İptal Edildi', 'Cancelled', false],
  ] as const) {
    assert.equal(turkish.reservationStatus[status], tr);
    assert.equal(english.reservationStatus[status], en);
    assert.deepEqual(statusInfo(status), {
      key: 'reservationStatus.' + status,
      active,
    });
  }
});
test('offers expire at cutoff and unavailable stock never qualifies', () => {
  assert.ok(available(meal, offer, 999));
  assert.ok(!available(meal, offer, 1000));
  for (const status of ['closed', 'cancelled', 'sold_out', 'expired'])
    assert.ok(!available(meal, { ...offer, status } as RescueOffer, 0));
  assert.ok(!available(meal, { ...offer, remaining: 0 }, 0));
  assert.ok(!available({ ...meal, inventory: 0 }, offer, 0));
});
test('removed or inactive portions are not selectable', () => {
  assert.ok(!available({ ...meal, portions: [] }, offer, 0));
  assert.ok(!available(meal, { ...offer, portionSize: 'large' }, 0));
  assert.ok(!selectable({ ...portion, isActive: false }));
});
test('zero minute wait overrides venue and empty contact is hidden', () => {
  const venue = { avgWaitMinutes: 14 } as Restaurant;
  assert.equal(waitFor({ ...meal, waitMinutes: 0 }, venue), 0);
  assert.equal(waitFor({ ...meal, waitMinutes: null }, venue), 14);
  assert.equal(contacts({ ...venue, contactEmail: '  ' }).email, '');
  assert.equal(contacts({ ...venue, phone: ' 123 ' }).phone, '123');
});

test('Expo Router resolves student tabs and all explicit navigation destinations', async () => {
  const fs = await import('node:fs');
  const { createRequire } = await import('node:module');
  const { getRoutes } = createRequire(import.meta.url)(
    'expo-router/build/getRoutes',
  );
  const ctx = Object.assign(() => ({ default: () => null }), {
    keys: () =>
      fs
        .readdirSync('app', { recursive: true, encoding: 'utf8' })
        .filter((x) => x.endsWith('.tsx'))
        .map((x) => './' + x.replaceAll('\\', '/')),
  });
  const routes = getRoutes(ctx, {
    ignoreEntryPoints: true,
    platform: 'ios',
    importMode: 'lazy',
  });
  const student = routes.children.find(
    (x: { route: string }) => x.route === '(student)',
  );
  const names = student.children.map((x: { route: string }) => x.route);
  for (const name of [
    'home',
    'explore',
    'rescue',
    'social',
    'profile',
    'bookings',
    'impact',
    'preferences',
    'smart',
  ])
    assert.ok(names.includes(name), name);
  for (const path of [
    ...ctx
      .keys()
      .filter((x) => x.startsWith('./(student)'))
      .map((x) => 'app/' + x.slice(2)),
    'src/components/student/food.tsx',
    'src/components/student/ui.tsx',
  ]) {
    for (const [, route] of fs
      .readFileSync(path, 'utf8')
      .matchAll(/router.navigate\(['"]\/([^'"]+)/g))
      assert.ok(names.includes(route), route);
  }
});
