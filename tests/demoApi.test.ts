/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoApi, memoryStorage } from '../src/services/demoApi.ts';

const fresh = () => createDemoApi(memoryStorage(), { allowedDomains: ['demo.edu'] });

test('auth: login, wrong password, register validations, admin cannot self-register', async () => {
  const api = fresh();
  assert.equal((await api.signIn('deniz@demo.edu', 'wrong')).ok, false);
  const s = await api.signIn('deniz@demo.edu', 'demo1234');
  assert.ok(s.ok && s.data.user.role === 'student' && s.data.source === 'demo');
  assert.ok(s.ok && !('password' in s.data.user), 'password never leaves the service');

  const bad = await api.register({ email: 'x@gmail.com', password: 'abc12345', fullName: 'X', role: 'student' });
  assert.deepEqual(bad, { ok: false, error: 'auth.errors.notUniversity' });
  const admin = await api.register({ email: 'evil@demo.edu', password: 'abc12345', fullName: 'X', role: 'admin' as never });
  assert.equal(admin.ok, false);

  const rest = await api.register({ email: 'pizza@demo.edu', password: 'abc12345', fullName: 'P', role: 'restaurant', restaurant: { name: 'Pizza', description: '', location: 'A', openTime: '10:00', closeTime: '22:00', cuisine: 'Pizza' } });
  assert.ok(rest.ok);
  const mine = await api.getMyRestaurant(rest.ok ? rest.data.user.id : '');
  assert.equal(mine.ok && mine.data?.approvalStatus, 'pending');
});

test('restaurant approval requires admin', async () => {
  const api = fresh();
  await api.signIn('kitchen@demo.edu', 'demo1234');
  assert.equal((await api.setRestaurantApproval('r-newcafe', 'approved')).ok, false);
  await api.signIn('admin@demo.edu', 'demo1234');
  const pending = await api.listPendingRestaurants();
  assert.ok(pending.ok && pending.data.some((r) => r.id === 'r-newcafe'));
  const r = await api.setRestaurantApproval('r-newcafe', 'approved');
  assert.ok(r.ok && r.data.approvalStatus === 'approved');
});

test('rescue reservation → complete → EcoPoints once → impact updates', async () => {
  const api = fresh();
  await api.signIn('mert@demo.edu', 'demo1234');
  const offers = await api.listRescueOffers('u-mert');
  assert.ok(offers.ok && offers.data.length > 0);
  const o = offers.ok ? offers.data[0].offer : null!;
  const res = await api.createReservation('u-mert', { menuItemId: o.menuItemId, portionSize: o.portionSize, rescueOfferId: o.id });
  assert.ok(res.ok);
  const id = res.ok ? res.data.id : '';
  assert.equal(res.ok && res.data.unitPrice, o.rescuePrice);

  await api.setReservationStatus(id, 'completed');
  await api.setReservationStatus(id, 'completed');
  const eco = await api.listEcoTransactions('u-mert');
  assert.ok(eco.ok && eco.data.filter((t) => t.sourceKey.startsWith(`reservation:${id}`)).length >= 1);
  const keys = eco.ok ? eco.data.map((t) => t.sourceKey) : [];
  assert.equal(new Set(keys).size, keys.length, 'no duplicate rewards');

  const impact = await api.getImpact('u-mert');
  assert.ok(impact.ok && impact.data.rescuedMeals === 1 && impact.data.moneySaved > 0 && impact.data.isEstimate);
});

test('cancel restores stock; health data is owner-only', async () => {
  const api = fresh();
  await api.signIn('deniz@demo.edu', 'demo1234');
  const before = await api.getMenuItem('m-lentil-soup');
  const r = await api.createReservation('u-deniz', { menuItemId: 'm-lentil-soup', portionSize: 'small' });
  assert.ok(r.ok);
  await api.cancelReservation(r.ok ? r.data.id : '');
  const after = await api.getMenuItem('m-lentil-soup');
  assert.equal(after.ok && after.data.inventory, before.ok && before.data.inventory);
  assert.ok((await api.getHealth('u-deniz')).ok);
  assert.equal((await api.getHealth('u-ece')).ok, false);
});

test('recommendations, friends, groups and voting', async () => {
  const api = fresh();
  await api.signIn('deniz@demo.edu', 'demo1234');
  const rec = await api.getRecommendations('u-deniz', { hunger: 'medium' });
  assert.ok(rec.ok);
  const friends = await api.listFriends('u-deniz');
  assert.ok(friends.ok && friends.data.length === 2);
  const g = await api.getGroupRecommendations('g-lunch');
  assert.ok(g.ok && g.data.length > 0);
  const tally = await api.castVote('g-lunch', 'u-deniz', 'r-green');
  assert.ok(tally.ok && tally.data[0].restaurantId === 'r-green' && tally.data[0].votes === 2);
  const det = await api.getGroup('g-lunch');
  assert.equal(det.ok && det.data.group.decidedRestaurantId, 'r-green');
});

test('restaurant menu + inventory management', async () => {
  const api = fresh();
  await api.signIn('kitchen@demo.edu', 'demo1234');
  const m = await api.addMenuItem('r-kitchen', { name: 'Test Soup', description: '', category: 'soup', isVegetarian: true, isVegan: true, isHalal: true, allergens: [], inventory: 5, preparedToday: 5, isAvailable: true, portions: [{ size: 'regular', price: 40, calories: 200, grams: 300 }] });
  assert.ok(m.ok);
  const inv = await api.updateInventory(m.ok ? m.data.id : '', 2);
  assert.ok(inv.ok && inv.data.inventory === 2);
  const bad = await api.createRescueOffer('r-kitchen', { menuItemId: m.ok ? m.data.id : '', portionSize: 'regular', rescuePrice: 50, quantity: 1, pickupStart: new Date().toISOString(), pickupEnd: new Date(Date.now() + 3600e3).toISOString() });
  assert.equal(bad.ok, false);
});

test('rescue offers can be edited, closed and listed by the restaurant', async () => {
  const api = fresh();
  const list = await api.listRestaurantOffers('r-kitchen');
  assert.ok(list.ok && list.data.length === 1);
  const o = { ...(list.ok ? list.data[0] : null!) };
  const sold = await api.createReservation('u-deniz', { menuItemId: o.menuItemId, portionSize: o.portionSize, quantity: 2, rescueOfferId: o.id });
  assert.ok(sold.ok);

  assert.deepEqual(await api.updateRescueOffer(o.id, { rescuePrice: o.originalPrice }), { ok: false, error: 'errors.invalidRescuePrice' });
  assert.deepEqual(await api.updateRescueOffer(o.id, { remaining: 0 }), { ok: false, error: 'errors.invalidQuantity' });
  assert.equal((await api.updateRescueOffer(o.id, { pickupEnd: new Date(Date.now() - 1000).toISOString() })).ok, false);
  const up = await api.updateRescueOffer(o.id, { rescuePrice: 40, remaining: 3 });
  assert.ok(up.ok && up.data.rescuePrice === 40 && up.data.remaining === 3 && up.data.quantity === 5, 'two sold + three left');

  assert.ok((await api.closeRescueOffer(o.id)).ok);
  assert.equal((await api.closeRescueOffer(o.id)).ok, false);
  assert.equal((await api.updateRescueOffer(o.id, { rescuePrice: 30 })).ok, false);
  const student = await api.listRescueOffers();
  assert.ok(student.ok && !student.data.some((x) => x.offer.id === o.id), 'students no longer see a closed offer');
  const past = await api.listRestaurantOffers('r-kitchen');
  assert.ok(past.ok && past.data[0].status === 'cancelled');
});

test('user list is admin-only and never contains passwords', async () => {
  const api = fresh();
  await api.signIn('kitchen@demo.edu', 'demo1234');
  assert.deepEqual(await api.listUsers(), { ok: false, error: 'errors.forbidden' });
  await api.signIn('admin@demo.edu', 'demo1234');
  const users = await api.listUsers();
  assert.ok(users.ok && users.data.length > 0 && users.data.every((u) => !('password' in u)));
});
