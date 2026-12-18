// Realistic SAMPLE data for demo mode. Not real restaurants or people.
// Times for rescue offers are generated relative to "now" when the demo DB is created.

import type {
  DiningGroup,
  EcoPointsTransaction,
  Friendship,
  GroupVote,
  MenuItem,
  PortionOption,
  PortionSize,
  Profile,
  RescueOffer,
  Reservation,
  Restaurant,
  StudentHealth,
  StudentPreferences,
} from '../types/index.ts';

export const DEMO_PASSWORD = 'demo1234';

export interface DemoUser extends Profile {
  /** Demo only: plain text, stored on device. NOT SECURE. */
  password: string;
}

/** Internal storage shape: all portions (active + inactive) live in `portions`; soft-deleted items keep `deletedAt`. */
export type StoredMenuItem = MenuItem & { deletedAt?: string | null };

export interface DemoDB {
  version: number;
  users: DemoUser[];
  preferences: StudentPreferences[];
  health: StudentHealth[];
  restaurants: Restaurant[];
  menuItems: StoredMenuItem[];
  rescueOffers: RescueOffer[];
  reservations: Reservation[];
  friendships: Friendship[];
  groups: DiningGroup[];
  votes: GroupVote[];
  ecoTransactions: EcoPointsTransaction[];
  sessionUserId: string | null;
}

export const DEMO_DB_VERSION = 2; // bump when the shape changes: old on-device demo data is replaced

export const DEMO_ACCOUNTS = [
  { role: 'student', email: 'deniz@demo.edu', password: DEMO_PASSWORD, name: 'Deniz Aydın' },
  { role: 'student', email: 'ece@demo.edu', password: DEMO_PASSWORD, name: 'Ece Kaya' },
  { role: 'student', email: 'mert@demo.edu', password: DEMO_PASSWORD, name: 'Mert Demir' },
  { role: 'restaurant', email: 'kitchen@demo.edu', password: DEMO_PASSWORD, name: 'Campus Kitchen (Demo)' },
  { role: 'restaurant', email: 'newcafe@demo.edu', password: DEMO_PASSWORD, name: 'Sunrise Café (pending approval)' },
  { role: 'admin', email: 'admin@demo.edu', password: DEMO_PASSWORD, name: 'Campus Admin' },
] as const;

const created = '2026-01-01T09:00:00.000Z';

function portions(menuItemId: string, base: number, cal: number, grams: number, sizes: PortionSize[] = ['small', 'regular', 'large']): PortionOption[] {
  const f: Record<PortionSize, number> = { small: 0.7, regular: 1, large: 1.35 };
  return sizes.map((size) => ({
    id: `${menuItemId}-${size}`,
    menuItemId,
    size,
    price: Math.round(base * f[size]),
    calories: Math.round(cal * f[size]),
    grams: Math.round(grams * f[size]),
    isActive: true,
  }));
}

type ItemSeed = Omit<MenuItem, 'portions' | 'isAvailable' | 'imageUrl'> & { price: number; cal: number; grams: number; sizes?: PortionSize[] };

const item = (s: ItemSeed): MenuItem => {
  const { price, cal, grams, sizes, ...rest } = s;
  return { ...rest, isAvailable: true, imageUrl: null, portions: portions(s.id, price, cal, grams, sizes) };
};

export function createSeed(now = new Date()): DemoDB {
  const iso = (minFromNow: number) => new Date(now.getTime() + minFromNow * 60000).toISOString();

  const users: DemoUser[] = [
    { id: 'u-deniz', email: 'deniz@demo.edu', password: DEMO_PASSWORD, fullName: 'Deniz Aydın', role: 'student', university: 'Demo University', locale: 'tr', createdAt: created },
    { id: 'u-ece', email: 'ece@demo.edu', password: DEMO_PASSWORD, fullName: 'Ece Kaya', role: 'student', university: 'Demo University', locale: 'en', createdAt: created },
    { id: 'u-mert', email: 'mert@demo.edu', password: DEMO_PASSWORD, fullName: 'Mert Demir', role: 'student', university: 'Demo University', locale: 'tr', createdAt: created },
    { id: 'u-kitchen', email: 'kitchen@demo.edu', password: DEMO_PASSWORD, fullName: 'Campus Kitchen (Demo)', role: 'restaurant', locale: 'en', createdAt: created },
    { id: 'u-green', email: 'green@demo.edu', password: DEMO_PASSWORD, fullName: 'Green Bowl Owner', role: 'restaurant', locale: 'en', createdAt: created },
    { id: 'u-anatolia', email: 'anatolia@demo.edu', password: DEMO_PASSWORD, fullName: 'Anatolian Corner Owner', role: 'restaurant', locale: 'tr', createdAt: created },
    { id: 'u-bakery', email: 'bakery@demo.edu', password: DEMO_PASSWORD, fullName: 'Library Bakery Owner', role: 'restaurant', locale: 'en', createdAt: created },
    { id: 'u-newcafe', email: 'newcafe@demo.edu', password: DEMO_PASSWORD, fullName: 'Sunrise Café Owner', role: 'restaurant', locale: 'en', createdAt: created },
    { id: 'u-admin', email: 'admin@demo.edu', password: DEMO_PASSWORD, fullName: 'Campus Admin', role: 'admin', locale: 'en', createdAt: created },
  ];

  const base = { approvalStatus: 'approved' as const };
  const restaurants: Restaurant[] = [
    { id: 'r-kitchen', ownerId: 'u-kitchen', name: 'Campus Kitchen (Demo)', description: 'Daily home-style meals in the main dining hall.', location: 'Main Dining Hall', walkMinutes: 3, openTime: '07:30', closeTime: '23:30', avgWaitMinutes: 8, cuisine: 'Home-style', rating: 4.3, phone: '+90 000 000 00 01', contactEmail: 'kitchen-contact@demo.edu', ...base },
    { id: 'r-green', ownerId: 'u-green', name: 'Green Bowl', description: 'Salads, grain bowls and plant-based plates.', location: 'Engineering Building', walkMinutes: 7, openTime: '09:00', closeTime: '22:00', avgWaitMinutes: 5, cuisine: 'Healthy', rating: 4.6, phone: '+90 000 000 00 02', contactEmail: null, ...base },
    { id: 'r-anatolia', ownerId: 'u-anatolia', name: 'Anatolian Corner', description: 'Traditional dishes, soups and pide.', location: 'Student Center', walkMinutes: 5, openTime: '10:00', closeTime: '23:00', avgWaitMinutes: 15, cuisine: 'Turkish', rating: 4.4, ...base },
    { id: 'r-bakery', ownerId: 'u-bakery', name: 'Library Bakery', description: 'Fresh pastries, sandwiches and coffee.', location: 'Central Library', walkMinutes: 4, openTime: '07:00', closeTime: '21:30', avgWaitMinutes: 4, cuisine: 'Bakery', rating: 4.1, ...base },
    { id: 'r-newcafe', ownerId: 'u-newcafe', name: 'Sunrise Café', description: 'Breakfast and brunch near the dorms.', location: 'North Dorms', walkMinutes: 10, openTime: '07:00', closeTime: '16:00', avgWaitMinutes: 6, cuisine: 'Café', rating: null, approvalStatus: 'pending' },
  ];

  const menuItems: MenuItem[] = [
    // Campus Kitchen
    item({ id: 'm-lentil-soup', restaurantId: 'r-kitchen', name: 'Red Lentil Soup', description: 'Classic lentil soup with lemon.', category: 'soup', isVegetarian: true, isVegan: true, isHalal: true, allergens: ['celery'], ingredients: ['lentil', 'onion', 'carrot', 'celery'], inventory: 30, preparedToday: 60, price: 45, cal: 280, grams: 300, sizes: ['small', 'regular'] }),
    item({ id: 'm-chicken-rice', restaurantId: 'r-kitchen', name: 'Chicken & Rice Plate', description: 'Grilled chicken with butter rice and salad.', category: 'main', isVegetarian: false, isVegan: false, isHalal: true, allergens: ['milk'], ingredients: ['chicken', 'rice', 'butter'], inventory: 25, preparedToday: 50, price: 120, cal: 720, grams: 450 }),
    item({ id: 'm-veg-pasta', restaurantId: 'r-kitchen', name: 'Vegetable Pasta', description: 'Penne with tomato sauce and seasonal vegetables.', category: 'pasta', isVegetarian: true, isVegan: false, isHalal: true, allergens: ['gluten', 'milk'], ingredients: ['penne', 'tomato', 'zucchini', 'parmesan'], inventory: 18, preparedToday: 40, price: 95, cal: 650, grams: 400 }),
    item({ id: 'm-chickpea-stew', restaurantId: 'r-kitchen', name: 'Chickpea Stew', description: 'Slow-cooked chickpeas in tomato sauce with bulgur.', category: 'main', isVegetarian: true, isVegan: true, isHalal: true, allergens: ['gluten'], ingredients: ['chickpea', 'tomato', 'bulgur'], inventory: 22, preparedToday: 35, price: 80, cal: 590, grams: 420 }),
    item({ id: 'm-sutlac', restaurantId: 'r-kitchen', name: 'Rice Pudding', description: 'Oven-baked rice pudding.', category: 'dessert', isVegetarian: true, isVegan: false, isHalal: true, allergens: ['milk'], inventory: 14, preparedToday: 30, price: 50, cal: 320, grams: 200, sizes: ['regular'] }),
    // Green Bowl
    item({ id: 'm-quinoa-bowl', restaurantId: 'r-green', name: 'Quinoa Power Bowl', description: 'Quinoa, roasted vegetables, hummus and tahini dressing.', category: 'bowl', isVegetarian: true, isVegan: true, isHalal: true, allergens: ['sesame'], ingredients: ['quinoa', 'chickpea', 'tahini'], waitMinutes: 4, inventory: 12, preparedToday: 25, price: 135, cal: 610, grams: 420 }),
    item({ id: 'm-falafel-wrap', restaurantId: 'r-green', name: 'Falafel Wrap', description: 'Falafel with greens and yogurt sauce.', category: 'sandwich', isVegetarian: true, isVegan: false, isHalal: true, allergens: ['gluten', 'milk', 'sesame'], inventory: 15, preparedToday: 30, price: 110, cal: 640, grams: 350, sizes: ['regular', 'large'] }),
    item({ id: 'm-greek-salad', restaurantId: 'r-green', name: 'Shepherd Salad with Feta', description: 'Tomato, cucumber, pepper, onion and feta.', category: 'salad', isVegetarian: true, isVegan: false, isHalal: true, allergens: ['milk'], inventory: 9, preparedToday: 20, price: 85, cal: 310, grams: 300 }),
    item({ id: 'm-tofu-bowl', restaurantId: 'r-green', name: 'Teriyaki Tofu Bowl', description: 'Tofu with rice, edamame and teriyaki glaze.', category: 'bowl', isVegetarian: true, isVegan: true, isHalal: true, allergens: ['soy', 'gluten', 'sesame'], inventory: 10, preparedToday: 20, price: 140, cal: 680, grams: 430 }),
    // Anatolian Corner
    item({ id: 'm-pide', restaurantId: 'r-anatolia', name: 'Cheese Pide', description: 'Oven-baked flatbread with cheese.', category: 'main', isVegetarian: true, isVegan: false, isHalal: true, allergens: ['gluten', 'milk', 'eggs'], inventory: 16, preparedToday: 30, price: 125, cal: 820, grams: 380 }),
    item({ id: 'm-kofte', restaurantId: 'r-anatolia', name: 'Grilled Köfte', description: 'Meatballs with rice, grilled pepper and tomato.', category: 'main', isVegetarian: false, isVegan: false, isHalal: true, allergens: ['gluten', 'eggs'], waitMinutes: 20, inventory: 20, preparedToday: 40, price: 170, cal: 880, grams: 450 }),
    item({ id: 'm-mercimek-kofte', restaurantId: 'r-anatolia', name: 'Lentil Patties', description: 'Bulgur and lentil patties with lettuce.', category: 'main', isVegetarian: true, isVegan: true, isHalal: true, allergens: ['gluten'], inventory: 24, preparedToday: 30, price: 70, cal: 420, grams: 280, sizes: ['small', 'regular'] }),
    item({ id: 'm-baklava', restaurantId: 'r-anatolia', name: 'Pistachio Baklava', description: 'Two slices of pistachio baklava.', category: 'dessert', isVegetarian: true, isVegan: false, isHalal: true, allergens: ['gluten', 'milk', 'tree_nuts'], inventory: 20, preparedToday: 25, price: 90, cal: 450, grams: 120, sizes: ['regular'] }),
    // Library Bakery
    item({ id: 'm-simit', restaurantId: 'r-bakery', name: 'Simit', description: 'Sesame-crusted bread ring.', category: 'breakfast', isVegetarian: true, isVegan: true, isHalal: true, allergens: ['gluten', 'sesame'], waitMinutes: 1, inventory: 35, preparedToday: 60, price: 20, cal: 300, grams: 120, sizes: ['regular'] }),
    item({ id: 'm-turkey-sandwich', restaurantId: 'r-bakery', name: 'Turkey & Cheese Sandwich', description: 'Turkey ham and cheddar on sourdough.', category: 'sandwich', isVegetarian: false, isVegan: false, isHalal: true, allergens: ['gluten', 'milk', 'mustard'], inventory: 11, preparedToday: 20, price: 95, cal: 520, grams: 250, sizes: ['regular'] }),
    // Unknown allergen info — demonstrates the "unknown" state.
    item({ id: 'm-daily-special', restaurantId: 'r-bakery', name: "Baker's Daily Special", description: 'Changes daily. Ask staff for details.', category: 'main', isVegetarian: true, isVegan: false, isHalal: true, allergens: null, inventory: 8, preparedToday: 15, price: 75, cal: 500, grams: 300, sizes: ['regular'] }),
    // Pending restaurant
    item({ id: 'm-menemen', restaurantId: 'r-newcafe', name: 'Menemen', description: 'Eggs scrambled with tomato and pepper.', category: 'breakfast', isVegetarian: true, isVegan: false, isHalal: true, allergens: ['eggs'], inventory: 10, preparedToday: 10, price: 90, cal: 380, grams: 300, sizes: ['regular'] }),
  ];

  const priceOf = (id: string, size: PortionSize) => menuItems.find((m) => m.id === id)!.portions.find((p) => p.size === size)!.price;

  const offer = (id: string, menuItemId: string, size: PortionSize, discount: number, qty: number, endMin: number): RescueOffer => {
    const m = menuItems.find((x) => x.id === menuItemId)!;
    const original = priceOf(menuItemId, size);
    return {
      id, restaurantId: m.restaurantId, menuItemId, portionSize: size, originalPrice: original,
      rescuePrice: Math.round(original * (1 - discount)), quantity: qty, remaining: qty,
      pickupStart: iso(-30), pickupEnd: iso(endMin), status: 'active', createdAt: iso(-45),
    };
  };

  const rescueOffers: RescueOffer[] = [
    { ...offer('o-veg-pasta', 'm-veg-pasta', 'regular', 0.5, 8, 120), remaining: 7 },
    offer('o-quinoa', 'm-quinoa-bowl', 'regular', 0.4, 5, 90),
    offer('o-pide', 'm-pide', 'regular', 0.45, 6, 150),
    offer('o-turkey', 'm-turkey-sandwich', 'regular', 0.5, 6, 60),
    offer('o-lentil-patties', 'm-mercimek-kofte', 'small', 0.3, 10, 180),
    // History for restaurant analytics
    { ...offer('o-quinoa-past', 'm-quinoa-bowl', 'regular', 0.4, 4, -11000), pickupStart: iso(-11100), createdAt: iso(-11160), rescuePrice: 80, remaining: 0, status: 'sold_out' },
    { ...offer('o-old-soup', 'm-lentil-soup', 'regular', 0.4, 10, -600), pickupStart: iso(-1500), createdAt: iso(-1560), status: 'expired' },
    { ...offer('o-old-sutlac', 'm-sutlac', 'regular', 0.5, 6, -1400), pickupStart: iso(-1500), createdAt: iso(-1560), remaining: 0, status: 'sold_out' },
    { ...offer('o-closed-chicken', 'm-chicken-rice', 'regular', 0.3, 5, 200), remaining: 5, status: 'closed' },
  ];

  const reservations: Reservation[] = [
    { id: 'res-3', userId: 'u-ece', restaurantId: 'r-kitchen', menuItemId: 'm-lentil-soup', rescueOfferId: null, portionSize: 'small', quantity: 1, unitPrice: 32, originalUnitPrice: 32, status: 'pending', pickupCode: 'RB-2210', createdAt: iso(-10) },
    { id: 'res-4', userId: 'u-mert', restaurantId: 'r-kitchen', menuItemId: 'm-veg-pasta', rescueOfferId: 'o-veg-pasta', portionSize: 'regular', quantity: 1, unitPrice: 48, originalUnitPrice: 95, status: 'confirmed', pickupCode: 'RB-3307', createdAt: iso(-25), confirmedAt: iso(-20) },
    { id: 'res-1', userId: 'u-deniz', restaurantId: 'r-green', menuItemId: 'm-quinoa-bowl', rescueOfferId: 'o-quinoa-past', portionSize: 'regular', quantity: 1, unitPrice: 80, originalUnitPrice: 135, status: 'completed', pickupCode: 'RB-4821', confirmedAt: '2026-12-10T17:05:00.000Z', createdAt: '2026-12-10T17:00:00.000Z', completedAt: '2026-12-10T18:00:00.000Z' },
    { id: 'res-2', userId: 'u-deniz', restaurantId: 'r-kitchen', menuItemId: 'm-lentil-soup', rescueOfferId: null, portionSize: 'small', quantity: 1, unitPrice: 32, originalUnitPrice: 32, status: 'completed', pickupCode: 'RB-1093', confirmedAt: '2026-12-12T11:35:00.000Z', createdAt: '2026-12-12T11:30:00.000Z', completedAt: '2026-12-12T12:00:00.000Z' },
  ];

  const ecoTransactions: EcoPointsTransaction[] = [
    { id: 'eco-1', userId: 'u-deniz', points: 20, reason: 'rescue_completed', sourceKey: 'reservation:res-1:rescue', createdAt: '2026-12-10T18:00:00.000Z' },
    { id: 'eco-2', userId: 'u-deniz', points: 5, reason: 'reservation_completed', sourceKey: 'reservation:res-2:completed', createdAt: '2026-12-12T12:00:00.000Z' },
    { id: 'eco-3', userId: 'u-deniz', points: 3, reason: 'small_portion_choice', sourceKey: 'reservation:res-2:small', createdAt: '2026-12-12T12:00:00.000Z' },
  ];

  const preferences: StudentPreferences[] = [
    { userId: 'u-deniz', dailyBudget: 250, diets: ['vegetarian'], allergies: ['peanuts', 'sesame'], otherAllergies: [], favoriteFoods: ['pasta', 'lentil'], dislikedFoods: [], favoriteCategories: ['pasta', 'soup'], dislikedCategories: [], maxWalkMinutes: 10, calorieTarget: null, preferredPortion: 'regular', completed: true },
    { userId: 'u-ece', dailyBudget: 150, diets: ['vegan'], allergies: ['soy'], otherAllergies: [], favoriteFoods: ['bowl'], dislikedFoods: ['eggplant'], favoriteCategories: ['bowl', 'salad'], dislikedCategories: ['dessert'], maxWalkMinutes: 8, calorieTarget: 600, preferredPortion: 'small', completed: true },
    { userId: 'u-mert', dailyBudget: 200, diets: ['halal'], allergies: [], otherAllergies: [], favoriteFoods: ['köfte'], dislikedFoods: [], favoriteCategories: ['main'], dislikedCategories: ['salad'], maxWalkMinutes: 12, calorieTarget: null, preferredPortion: 'large', completed: true },
  ];

  const health: StudentHealth[] = [
    { userId: 'u-deniz', heightCm: 168, weightKg: 60, weightGoal: 'maintain', activityLevel: 'active' },
  ];

  const friendships: Friendship[] = [
    { id: 'f-1', requesterId: 'u-deniz', addresseeId: 'u-ece', status: 'accepted', createdAt: created },
    { id: 'f-2', requesterId: 'u-mert', addresseeId: 'u-deniz', status: 'accepted', createdAt: created },
  ];

  const groups: DiningGroup[] = [
    { id: 'g-lunch', name: 'Lunch Crew', ownerId: 'u-deniz', memberIds: ['u-deniz', 'u-ece', 'u-mert'], createdAt: created, decidedRestaurantId: null },
  ];

  const votes: GroupVote[] = [
    { id: 'v-1', groupId: 'g-lunch', userId: 'u-ece', restaurantId: 'r-green', createdAt: iso(-20) },
  ];

  return {
    version: DEMO_DB_VERSION,
    users, preferences, health, restaurants, menuItems, rescueOffers, reservations,
    friendships, groups, votes, ecoTransactions, sessionUserId: null,
  };
}
