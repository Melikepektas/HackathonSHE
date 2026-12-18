/// <reference types="node" />
// Run: node --experimental-strip-types --test src/components/restaurant/logic.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoApi, memoryStorage } from '../../services/demoApi.ts';
import type { Result } from '../../types/index.ts';
import { loadCampus } from '../admin/campus.ts';
import { dietConflicts, minutesToClosing, offerableStock, parseMoney, parseWhole, pendingFor, pickupOptions, riskRows } from './logic.ts';

const must = <T>(r: Result<T>): T => { assert.ok(r.ok, r.ok ? '' : r.error); return r.data; };
const at = (h: number, m = 0) => new Date(2026, 11, 18, h, m);

test('number parsing rejects negatives, text and out-of-range values', () => {
  assert.equal(parseMoney('12,50'), 12.5);
  for (const bad of ['-5', '', 'abc', '1.234', '1e3']) assert.equal(parseMoney(bad), null);
  assert.equal(parseWhole('0', 0, 10), 0);
  for (const bad of ['-1', '1.5', '11', '']) assert.equal(parseWhole(bad, 0, 10), null);
});

test('pickup never ends after closing, including kitchens open past midnight', () => {
  const day = { openTime: '09:00', closeTime: '17:00' };
  assert.deepEqual(pickupOptions(day, at(14, 30)).map((p) => p.key), ['h1', 'h2', 'close']);
  assert.deepEqual(pickupOptions(day, at(17, 0)), []);
  assert.equal(minutesToClosing({ openTime: '18:00', closeTime: '01:00' }, at(23)), 120);
  assert.equal(minutesToClosing({ openTime: '18:00', closeTime: '01:00' }, at(0, 30)), 30);
});

test('allergens that contradict vegan or vegetarian labels are found', () => {
  assert.deepEqual(dietConflicts('vegan', ['milk', 'soy']), ['milk']);
  assert.deepEqual(dietConflicts('vegetarian', ['milk', 'fish']), ['fish']);
  assert.deepEqual(dietConflicts('vegan', null), []);
});

test('kitchens open past midnight are not scored as closing', async () => {
  const api = createDemoApi(memoryStorage());
  const rest = { ...must(await api.getRestaurant('r-kitchen')), openTime: '18:00', closeTime: '02:00' };
  const menu = must(await api.listMenu('r-kitchen'));
  const at20 = riskRows(menu, rest, [], [], at(20));
  const at130 = riskRows(menu, rest, [], [], at(1, 30));
  assert.ok(at20.every((r) => !r.risk.reasons.some((x) => x.key === 'risk.closingSoon')));
  assert.ok(at130[0].risk.score > at20[0].risk.score);
});

test('demo flow: publish → reserve → confirm → complete → points and stats', async () => {
  const api = createDemoApi(memoryStorage());
  const now = new Date();
  const as = async (who: string) => must(await api.signIn(`${who}@demo.edu`, 'demo1234'));
  const load = async () => must(await api.getRestaurantAnalytics('r-kitchen'));

  await as('admin');
  const campusBefore = must(await loadCampus(api));
  assert.equal(campusBefore.analytics.users.students, 3);

  await as('kitchen');
  const before = await load();
  const item = must(await api.getMenuItem('m-chicken-rice'));
  const offer = must(await api.createRescueOffer('r-kitchen', {
    menuItemId: item.id, portionSize: 'regular', rescuePrice: 60, quantity: 4,
    pickupStart: now.toISOString(), pickupEnd: new Date(now.getTime() + 3600e3).toISOString(),
  }));
  assert.equal(offerableStock(item, must(await api.listRestaurantOffers('r-kitchen', 'active'))), item.inventory - 4);

  await as('mert');
  assert.ok(must(await api.listRescueOffers('u-mert')).some((o) => o.offer.id === offer.id), 'student sees the offer');
  const pointsBefore = must(await api.getImpact('u-mert')).ecoPoints;
  const res = must(await api.createReservation('u-mert', { menuItemId: item.id, portionSize: 'regular', quantity: 2, rescueOfferId: offer.id }));
  assert.equal(res.status, 'pending');

  await as('kitchen');
  assert.equal(pendingFor(item.id, must(await api.listRestaurantReservations('r-kitchen'))), 2);
  assert.equal((await api.setReservationStatus(res.id, 'completed')).ok, false, 'must be confirmed first');
  must(await api.setReservationStatus(res.id, 'confirmed'));
  must(await api.setReservationStatus(res.id, 'completed'));
  must(await api.setReservationStatus(res.id, 'completed'));
  const after = await load();
  assert.equal(after.rescuedMeals, before.rescuedMeals + 2);
  assert.equal(after.rescueRevenue, before.rescueRevenue + 120);
  assert.ok(Math.abs(after.estimatedFoodWasteAvoidedKg - before.estimatedFoodWasteAvoidedKg - 0.9) < 1e-9);
  assert.equal(must(await api.getImpact('u-mert')).ecoPoints, pointsBefore + 40);

  // Removing the item later must not change its history (450 g portions, not the 400 g fallback).
  must(await api.deleteMenuItem(item.id));
  assert.equal((await load()).estimatedFoodWasteAvoidedKg, after.estimatedFoodWasteAvoidedKg);

  await as('admin');
  const campus = must(await loadCampus(api));
  assert.equal(campus.analytics.rescuedMeals, campusBefore.analytics.rescuedMeals + 2);
  assert.equal(campus.analytics.ecoPointsAwarded, campusBefore.analytics.ecoPointsAwarded + 40);
});
