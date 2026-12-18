/// <reference types="node" />
// Run: node --experimental-strip-types --test src/components/restaurant/logic.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoApi, memoryStorage } from '../../services/demoApi.ts';
import type { MenuItem, Result } from '../../types/index.ts';
import { loadCampus } from '../admin/campus.ts';
import { dietConflicts, minutesToClosing, offerableStock, parseMoney, parseWhole, pickupOptions, riskRows, summarize } from './logic.ts';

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

test('demo flow: publish offer → student reserves → restaurant completes → points and stats', async () => {
  const api = createDemoApi(memoryStorage());
  const now = new Date();
  const rest = must(await api.getRestaurant('r-kitchen'));
  const item = must(await api.getMenuItem('m-chicken-rice'));
  const ownOffers = async () => must(await api.listRescueOffers()).map((o) => o.offer).filter((o) => o.restaurantId === rest.id);

  const offer = must(await api.createRescueOffer(rest.id, {
    menuItemId: item.id, portionSize: 'regular', rescuePrice: 60, quantity: 4,
    pickupStart: now.toISOString(), pickupEnd: new Date(now.getTime() + 3600e3).toISOString(),
  }));
  assert.ok(must(await api.listRescueOffers('u-mert')).some((o) => o.offer.id === offer.id), 'student sees the offer');
  assert.equal(offerableStock(item, await ownOffers()), item.inventory - 4);

  const pointsBefore = must(await api.getImpact('u-mert')).ecoPoints;
  const res = must(await api.createReservation('u-mert', { menuItemId: item.id, portionSize: 'regular', quantity: 2, rescueOfferId: offer.id }));
  const menu: MenuItem[] = must(await api.listMenu(rest.id));
  const row = riskRows(menu, rest, must(await api.listRestaurantReservations(rest.id)), await ownOffers(), now).find((r) => r.item.id === item.id);
  assert.equal(row?.pending, 2);

  must(await api.setReservationStatus(res.id, 'completed'));
  const sum = summarize(must(await api.listRestaurantReservations(rest.id)), menu, now);
  assert.equal(sum.rescuedMeals, 2);
  assert.equal(sum.rescueRevenue, 120);
  assert.equal(sum.wasteKg, 0.9);
  assert.equal(must(await api.getImpact('u-mert')).ecoPoints, pointsBefore + 40);

  must(await api.signIn('admin@demo.edu', 'demo1234'));
  const campus = must(await loadCampus(api, now));
  assert.equal(campus.totalStudents, 3);
  assert.equal(campus.summary.rescuedMeals, 3); // seeded rescue + this one
  assert.equal(campus.ecoPoints, 28 + 40);
});
