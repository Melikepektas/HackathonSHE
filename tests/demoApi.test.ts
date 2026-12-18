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

  assert.equal(res.ok && res.data.status, 'pending');
  await api.signIn(`${offers.ok ? offers.data[0].restaurant.ownerId.replace('u-', '') : ''}@demo.edu`, 'demo1234');
  assert.equal((await api.setReservationStatus(id, 'completed')).ok, false, 'pending cannot jump to completed');
  assert.ok((await api.setReservationStatus(id, 'confirmed')).ok);
  await api.setReservationStatus(id, 'completed');
  await api.setReservationStatus(id, 'completed');
  assert.equal((await api.setReservationStatus(id, 'cancelled')).ok, false, 'completed is terminal');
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
  const m = await api.addMenuItem('r-kitchen', { name: 'Test Soup', description: '', category: 'soup', isVegetarian: true, isVegan: true, isHalal: true, allergens: [], inventory: 5, preparedToday: 5, isAvailable: true, waitMinutes: 6, portions: [{ size: 'regular', price: 40, calories: 200, grams: 300 }] });
  assert.ok(m.ok);
  const inv = await api.updateInventory(m.ok ? m.data.id : '', 2);
  assert.ok(inv.ok && inv.data.inventory === 2);
  const bad = await api.createRescueOffer('r-kitchen', { menuItemId: m.ok ? m.data.id : '', portionSize: 'regular', rescuePrice: 50, quantity: 1, pickupStart: new Date().toISOString(), pickupEnd: new Date(Date.now() + 3600e3).toISOString() });
  assert.equal(bad.ok, false);
});

test('rescue offer edit / close / history; closed offers reject reservations', async () => {
  const api = fresh();
  await api.signIn('kitchen@demo.edu', 'demo1234');
  const hist = await api.listRestaurantOffers('r-kitchen', 'history');
  assert.ok(hist.ok && hist.data.length >= 3 && hist.data.every((o) => o.status !== 'active'));
  const expired = await api.listRestaurantOffers('r-kitchen', 'expired');
  assert.ok(expired.ok && expired.data.some((o) => o.id === 'o-old-soup'));
  // o-veg-pasta has 1 unit reserved (res-4)
  assert.equal((await api.updateRescueOffer('o-veg-pasta', { quantity: 0 })).ok, false);
  const ed = await api.updateRescueOffer('o-veg-pasta', { quantity: 3, rescuePrice: 40 });
  assert.ok(ed.ok && ed.data.remaining === 2 && ed.data.rescuePrice === 40);
  const closed = await api.closeRescueOffer('o-veg-pasta');
  assert.ok(closed.ok && closed.data.status === 'closed');
  assert.equal((await api.updateRescueOffer('o-veg-pasta', { quantity: 5 })).ok, false);
  const resv = await api.listRestaurantReservations('r-kitchen');
  assert.ok(resv.ok && resv.data.some((r) => r.id === 'res-4'), 'reservation history kept');
  await api.signIn('deniz@demo.edu', 'demo1234');
  const r = await api.createReservation('u-deniz', { menuItemId: 'm-veg-pasta', portionSize: 'regular', rescueOfferId: 'o-veg-pasta' });
  assert.deepEqual(r, { ok: false, error: 'errors.offerUnavailable' });
});

test('portion removal hides it, blocks reservations, keeps history', async () => {
  const api = fresh();
  await api.signIn('kitchen@demo.edu', 'demo1234');
  const m = await api.removePortion('m-chicken-rice', 'large');
  assert.ok(m.ok && !m.data.portions.some((p) => p.size === 'large') && m.data.inactivePortions?.some((p) => p.size === 'large'));
  const menu = await api.listMenu('r-kitchen');
  assert.ok(menu.ok && !menu.data.find((x) => x.id === 'm-chicken-rice')!.portions.some((p) => p.size === 'large'));
  // replacing portions soft-removes the missing size
  const up = await api.updateMenuItem('m-veg-pasta', { portions: [{ size: 'regular', price: 95, calories: 650, grams: 400 }] });
  assert.ok(up.ok && up.data.portions.length === 1 && up.data.inactivePortions?.length === 2);
  await api.signIn('deniz@demo.edu', 'demo1234');
  const r = await api.createReservation('u-deniz', { menuItemId: 'm-chicken-rice', portionSize: 'large' });
  assert.deepEqual(r, { ok: false, error: 'errors.portionUnavailable' });
  // deleting an item keeps old reservations
  await api.signIn('kitchen@demo.edu', 'demo1234');
  assert.ok((await api.deleteMenuItem('m-veg-pasta')).ok);
  const resv = await api.listRestaurantReservations('r-kitchen');
  assert.ok(resv.ok && resv.data.some((x) => x.menuItemId === 'm-veg-pasta'));
  const menu2 = await api.listMenu('r-kitchen');
  assert.ok(menu2.ok && !menu2.data.some((x) => x.id === 'm-veg-pasta'));
});

test('admin user list: counts all registered students separately from active ones', async () => {
  const api = fresh();
  await api.signIn('deniz@demo.edu', 'demo1234');
  assert.equal((await api.listUsers()).ok, false, 'non-admin forbidden');
  await api.register({ email: 'new@demo.edu', password: 'abc12345', fullName: 'New Student', role: 'student' });
  await api.signIn('admin@demo.edu', 'demo1234');
  const all = await api.listUsers();
  assert.ok(all.ok);
  if (!all.ok) return;
  assert.equal(all.data.counts.students, 4);
  assert.equal(all.data.counts.activeStudents, 3);
  assert.equal(all.data.counts.restaurants, 5);
  assert.equal(all.data.counts.admins, 1);
  assert.ok(all.data.users.every((u) => !('password' in u)));
  const students = await api.listUsers({ role: 'student', search: 'new' });
  assert.ok(students.ok && students.data.users.length === 1 && students.data.counts.totalUsers === 10);
  const pending = await api.listUsers({ role: 'restaurant' });
  assert.ok(pending.ok && pending.data.users.find((u) => u.id === 'u-newcafe')?.status === 'pending');
});

test('restaurant contact info and item wait time validation', async () => {
  const api = fresh();
  await api.signIn('kitchen@demo.edu', 'demo1234');
  assert.equal((await api.updateRestaurant('r-green', { phone: '+90 555 000 00 00' })).ok, false, 'not owner');
  assert.equal((await api.updateRestaurant('r-kitchen', { phone: 'abc' })).ok, false);
  const ok = await api.updateRestaurant('r-kitchen', { phone: '+90 555 000 00 00', contactEmail: 'Hello@Demo.edu' });
  assert.ok(ok.ok && ok.data.contactEmail === 'hello@demo.edu');
  assert.deepEqual(await api.updateMenuItem('m-lentil-soup', { waitMinutes: -1 }), { ok: false, error: 'errors.invalidWaitTime' });
  const w = await api.updateMenuItem('m-lentil-soup', { waitMinutes: 2 });
  assert.ok(w.ok && w.data.waitMinutes === 2);
});

test('student cancel from confirmed returns stock', async () => {
  const api = fresh();
  await api.signIn('mert@demo.edu', 'demo1234');
  const before = await api.getMenuItem('m-veg-pasta');
  const c = await api.cancelReservation('res-4');
  assert.ok(c.ok && c.data.status === 'cancelled');
  const after = await api.getMenuItem('m-veg-pasta');
  assert.equal(after.ok && after.data.inventory, (before.ok ? before.data.inventory : 0) + 1);
  assert.equal((await api.cancelReservation('res-4')).ok, false);
});

test('leaderboard: campus and friends scope, no private fields', async () => {
  const api = fresh();
  await api.signIn('deniz@demo.edu', 'demo1234');
  const lb = await api.getLeaderboard('u-deniz');
  assert.ok(lb.ok && lb.data[0].userId === 'u-deniz' && lb.data[0].rank === 1 && lb.data[0].ecoPoints === 28 && lb.data[0].isMe);
  assert.ok(lb.ok && lb.data.every((e) => !('email' in e)));
  const fr = await api.getLeaderboard('u-ece', 'friends');
  assert.ok(fr.ok && fr.data.map((e) => e.userId).sort().join() === 'u-deniz,u-ece');
});

test('rescue offers cannot promise more than unpromised stock', async () => {
  const api = fresh();
  await api.signIn('kitchen@demo.edu', 'demo1234');
  const item = await api.getMenuItem('m-sutlac'); // 14 in stock, no active offer
  const inv = item.ok ? item.data.inventory : 0;
  const win = { pickupStart: new Date().toISOString(), pickupEnd: new Date(Date.now() + 3600e3).toISOString() };
  assert.deepEqual(
    await api.createRescueOffer('r-kitchen', { menuItemId: 'm-sutlac', portionSize: 'regular', rescuePrice: 20, quantity: inv + 1, ...win }),
    { ok: false, error: 'errors.notEnoughStock' },
  );
  const o = await api.createRescueOffer('r-kitchen', { menuItemId: 'm-sutlac', portionSize: 'regular', rescuePrice: 20, quantity: inv - 2, ...win });
  assert.ok(o.ok);
  assert.equal((await api.createRescueOffer('r-kitchen', { menuItemId: 'm-sutlac', portionSize: 'regular', rescuePrice: 20, quantity: 3, ...win })).ok, false);
  assert.equal((await api.updateRescueOffer(o.ok ? o.data.id : '', { quantity: inv + 1 })).ok, false);
  assert.ok((await api.updateRescueOffer(o.ok ? o.data.id : '', { quantity: inv })).ok);
});
