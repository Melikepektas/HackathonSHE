// Tunable constants for ReBite algorithms. All environmental numbers are
// ESTIMATES and must be labelled as such in the UI.

export const IMPACT_FACTORS = {
  /** Fallback weight of one rescued meal when portion grams are unknown. */
  defaultMealKg: 0.4,
  /**
   * kg CO2e avoided per kg of food waste avoided. Commonly cited literature
   * values range roughly 2–3 kg CO2e/kg; we use a conservative 2.5.
   * ESTIMATE — change here, not in UI code.
   */
  co2PerKgFood: 2.5,
};

export const ECO_POINTS = {
  rescueCompleted: 20,
  reservationCompleted: 5,
  smallPortionChoice: 3,
};

export const WASTE_RISK = {
  /** Thresholds for categories (inclusive lower bound). */
  mediumFrom: 40,
  highFrom: 70,
  /** Hours before closing at which time pressure reaches its maximum. */
  closingWindowHours: 3,
  weights: { inventory: 0.45, time: 0.35, demand: 0.2 },
};

export const RECOMMENDATION_WEIGHTS = {
  budget: 20,
  preference: 20,
  distance: 12,
  waitTime: 10,
  calories: 8,
  wasteRisk: 15,
  friends: 8,
  rescueDeal: 7,
};
