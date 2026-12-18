/// <reference types="node" />
// End-to-end demo flow through the shared service layer (demo mode, one app instance).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoApi, memoryStorage } from '../src/services/demoApi.ts';

test('15-step demo flow: menu → rescue → reserve → confirm → complete → points, impact, leaderboard, admin', async () => {
  const api = createDemoApi(memoryStorage(), { allowedDomains: ['demo.edu'] });
  const unwrap = <T,>(r: { ok: true; data: T } | { ok: false; error: string }, step: string): T => {
    if (!r.ok) assert.fail(`${step}: ${r.error}`);
    return r.data;
  };

  // 1. Restaurant creates a menu item
  unwrap(await api.signIn('kitchen@demo.edu', 'demo1234'), 'login restaurant');
  const item = unwrap(await api.addMenuItem('r-kitchen', {
    name: 'Roasted Veggie Bowl', description: 'Seasonal roasted vegetables with bulgur.', category: 'bowl',
    isVegetarian: true, isVegan: true, isHalal: true, allergens: ['gluten'], inventory: 10, preparedToday: 10,
    isAvailable: true, waitMinutes: 5,
    portions: [{ size: 'small', price: 60, calories: 380, grams: 280 }, { size: 'regular', price: 85, calories: 540, grams: 400 }],
  }), '1 add item');

  // 2. Restaurant updates inventory (sold some, 8 left of 20 prepared)
  unwrap(await api.updateInventory(item.id, 8, 20), '2 inventory');

  // 3. Waste risk identifies an at-risk meal (late in the day, few reservations)
  const late = new Date(); late.setHours(22, 50, 0, 0); // Campus Kitchen closes 23:30
  const { wasteRiskForItem } = await import('../src/algorithms/wasteRisk.ts');
  const rest = unwrap(await api.getRestaurant('r-kitchen'), '3 restaurant');
  const risk = wasteRiskForItem(unwrap(await api.getMenuItem(item.id), '3 item'), rest, late);
  assert.ok(risk.category === 'medium' || risk.category === 'high', `risk was ${risk.category}`);

  // 4. Restaurant publishes a discounted rescue offer
  const now = Date.now();
  const offer = unwrap(await api.createRescueOffer('r-kitchen', {
    menuItemId: item.id, portionSize: 'regular', rescuePrice: 45, quantity: 5,
    pickupStart: new Date(now - 60_000).toISOString(), pickupEnd: new Date(now + 2 * 3600_000).toISOString(),
  }), '4 offer');

  // 5. Student sees the offer
  unwrap(await api.signIn('mert@demo.edu', 'demo1234'), 'login student');
  const offers = unwrap(await api.listRescueOffers('u-mert'), '5 offers');
  assert.ok(offers.some((o) => o.offer.id === offer.id), 'student sees the new offer');
  const pointsBefore = unwrap(await api.getImpact('u-mert'), 'impact before').ecoPoints;

  // 6–7. Student selects the portion and reserves
  const res = unwrap(await api.createReservation('u-mert', { menuItemId: item.id, portionSize: 'regular', rescueOfferId: offer.id }), '7 reserve');
  assert.equal(res.unitPrice, 45);
  assert.equal(unwrap(await api.getMenuItem(item.id), 'stock').inventory, 7, 'stock taken once');

  // 8. Restaurant receives a Pending reservation
  unwrap(await api.signIn('kitchen@demo.edu', 'demo1234'), 'login restaurant 2');
  const list = unwrap(await api.listRestaurantReservations('r-kitchen'), '8 list');
  assert.equal(list.find((r) => r.id === res.id)?.status, 'pending');

  // 9. Restaurant confirms
  unwrap(await api.setReservationStatus(res.id, 'confirmed'), '9 confirm');
  assert.equal(unwrap(await api.getMenuItem(item.id), 'stock').inventory, 7, 'confirm does not touch stock');

  // 10. Student sees Confirmed
  unwrap(await api.signIn('mert@demo.edu', 'demo1234'), 'login student 2');
  assert.equal(unwrap(await api.listMyReservations('u-mert'), '10 mine').find((r) => r.id === res.id)?.status, 'confirmed');

  // 11. Restaurant completes (twice, to prove idempotency)
  unwrap(await api.signIn('kitchen@demo.edu', 'demo1234'), 'login restaurant 3');
  unwrap(await api.setReservationStatus(res.id, 'completed'), '11 complete');
  unwrap(await api.setReservationStatus(res.id, 'completed'), '11 complete again');

  // 12. EcoPoints awarded once
  const eco = unwrap(await api.listEcoTransactions('u-mert'), '12 eco').filter((t) => t.sourceKey.includes(res.id));
  assert.equal(eco.length, 1);
  assert.equal(eco[0].points, 20);

  // 13. Student impact updates
  const impact = unwrap(await api.getImpact('u-mert'), '13 impact');
  assert.equal(impact.ecoPoints, pointsBefore + 20);
  assert.equal(impact.rescuedMeals, 1);
  assert.equal(impact.moneySaved, 85 - 45);
  assert.equal(impact.estimatedFoodWasteAvoidedKg, 0.4);

  // 14. Leaderboard updates
  const lb = unwrap(await api.getLeaderboard('u-mert'), '14 leaderboard');
  assert.equal(lb.find((e) => e.userId === 'u-mert')?.ecoPoints, pointsBefore + 20);

  // 15. Admin analytics reflect it
  unwrap(await api.signIn('admin@demo.edu', 'demo1234'), 'login admin');
  const campus = unwrap(await api.getCampusAnalytics(), '15 campus');
  assert.equal(campus.rescuedMeals, 2); // seed history (Deniz) + this one
  assert.equal(campus.users.students, 3);
  const ra = await api.getRestaurantAnalytics('r-kitchen');
  assert.ok(ra.ok && ra.data.reservationsByStatus.completed >= 1);

  // Stock consistency: offer and item agree
  const finalOffer = unwrap(await api.listRestaurantOffers('r-kitchen', 'active'), 'offers').find((o) => o.id === offer.id)!;
  assert.equal(finalOffer.remaining, 4);
  assert.equal(unwrap(await api.getMenuItem(item.id), 'stock').inventory, 7);
});

test('cancellation restores stock once; unavailable stock is rejected', async () => {
  const api = createDemoApi(memoryStorage(), { allowedDomains: ['demo.edu'] });
  await api.signIn('kitchen@demo.edu', 'demo1234');
  await api.updateInventory('m-sutlac', 1);
  await api.signIn('deniz@demo.edu', 'demo1234');
  const r = await api.createReservation('u-deniz', { menuItemId: 'm-sutlac', portionSize: 'regular' });
  assert.ok(r.ok);
  assert.deepEqual(await api.createReservation('u-deniz', { menuItemId: 'm-sutlac', portionSize: 'regular' }), { ok: false, error: 'errors.soldOut' });
  await api.cancelReservation(r.ok ? r.data.id : '');
  await api.cancelReservation(r.ok ? r.data.id : '');
  const m = await api.getMenuItem('m-sutlac');
  assert.equal(m.ok && m.data.inventory, 1);
});

test('role switching keeps demo data; logout clears only the session', async () => {
  const storage = memoryStorage();
  const api = createDemoApi(storage, { allowedDomains: ['demo.edu'] });
  await api.signIn('deniz@demo.edu', 'demo1234');
  const r = await api.createReservation('u-deniz', { menuItemId: 'm-lentil-soup', portionSize: 'small' });
  assert.ok(r.ok);
  await api.signOut();
  assert.equal((await api.getSession()).ok && (await api.getSession() as { data: unknown }).data, null);
  await api.signIn('kitchen@demo.edu', 'demo1234');
  const list = await api.listRestaurantReservations('r-kitchen');
  assert.ok(list.ok && list.data.some((x) => x.id === (r.ok ? r.data.id : '')));
  // A fresh app instance on the same device sees the same data
  const again = createDemoApi(storage, { allowedDomains: ['demo.edu'] });
  const s = await again.getSession();
  assert.ok(s.ok && s.data?.user.id === 'u-kitchen');
  const l2 = await again.listRestaurantReservations('r-kitchen');
  assert.ok(l2.ok && l2.data.length === list.data.length);
});

test('group recommendation respects walking distance', async () => {
  const api = createDemoApi(memoryStorage(), { allowedDomains: ['demo.edu'] });
  await api.signIn('deniz@demo.edu', 'demo1234');
  const g = await api.getGroupRecommendations('g-lunch');
  assert.ok(g.ok);
  // Ece's limit is 8 min; Green Bowl (7) is fine, nothing beyond 8 should claim "fine for everyone"
  for (const rec of g.ok ? g.data : []) {
    const ok = rec.reasons.some((x) => x.key === 'group.walkOk');
    assert.equal(ok, rec.restaurant.walkMinutes <= 8, rec.restaurant.name);
  }
});
