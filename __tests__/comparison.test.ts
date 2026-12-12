import { quoteDecision, comparisonCosts, emptyEstimates, parseEstimate } from "../lib/comparison";
import { useCompareStore } from "../store/compareStore";
import type { Property } from "../types/types";

const property = (id: string, overrides: Partial<Property> = {}): Property => ({
  id, title: id, description: "", room_type: "private_room", monthly_rent: 8000,
  security_deposit: 5000, gender_preference: "any", food_included: true,
  amenities: [], available_from: null, bedrooms: 1, bathrooms: 1,
  area_sqft: null, address: "", city: "Delhi", latitude: null, longitude: null,
  images: [], is_featured: false, is_sold: false, created_at: "", ...overrides,
});

beforeEach(() => useCompareStore.getState().clear());

test("does not treat missing extra costs as zero", () => {
  expect(comparisonCosts(property("a"), emptyEstimates())).toEqual({
    rent: 8000, deposit: 5000, knownMonthly: 8000, knownFirstMonth: 13000, unknown: 4, invalid: false, rentAndDeposit: 13000, monthly: null, firstMonth: null,
  });
});

test("calculates monthly and first-month costs with explicit extras", () => {
  const extras = { food: "0", electricity: "400", laundry: "100", other: "0" };
  expect(comparisonCosts(property("a"), extras)).toMatchObject({ monthly: 8500, firstMonth: 13500 });
  expect(comparisonCosts(property("a", { security_deposit: null }), extras).firstMonth).toBeNull();
  expect(comparisonCosts(property("a", { monthly_rent: null }), extras).monthly).toBeNull();
});

test("rejects invalid costs and preserves zero", () => {
  for (const value of ["", "-1", "1e3", "NaN", "1.234", "10000001"]) expect(parseEstimate(value)).toBeNull();
  expect(parseEstimate("0")).toBe(0);
  expect(parseEstimate("2.50")).toBe(2.5);
});

test("allows three distinct available listings and removes selections", () => {
  const store = useCompareStore.getState();
  store.toggle(property("a"));
  store.toggle(property("b"));
  store.toggle(property("c"));
  store.toggle(property("d"));
  expect(useCompareStore.getState().entries.map((item) => item.property.id)).toEqual(["a", "b", "c"]);
  store.toggle(property("b"));
  store.toggle(property("unavailable", { is_sold: true }));
  expect(useCompareStore.getState().entries.map((item) => item.property.id)).toEqual(["a", "c"]);
  store.setEstimate("a", "food", "200");
  expect(useCompareStore.getState().entries[0].estimates.food).toBe("200");
  store.clear();
  expect(useCompareStore.getState().entries).toEqual([]);
});

test("distinguishes an invalid extra from an unknown extra and adds in paise", () => {
  const room = property("p", { monthly_rent: 8000.10, security_deposit: 8000 });
  expect(comparisonCosts(room, { ...emptyEstimates(), food: "0.20" })).toMatchObject({ knownMonthly: 8000.30, knownFirstMonth: 16000.30, unknown: 3, monthly: null });
  expect(comparisonCosts(room, { ...emptyEstimates(), food: "-1" })).toMatchObject({ invalid: true, knownMonthly: null, monthly: null });
});

test("a lower monthly total can require more in month one", () => {
  const a = { title: "Single", costs: comparisonCosts(property("a", { monthly_rent: 8000, security_deposit: 8000 }), {food:"0", electricity:"600", laundry:"0", other:"0"}) };
  const b = { title: "Shared", costs: comparisonCosts(property("b", { monthly_rent: 6500, security_deposit: 6500 }), {food:"2400", electricity:"0", laundry:"0", other:"0"}) };
  expect(quoteDecision([a, b])).toBe("Single costs ₹300 less per month. Shared costs ₹1,200 less in the first month including deposit.");
  expect(quoteDecision([a, { ...b, costs: { ...b.costs, firstMonth: null } }])).toContain("Check both deposits");
  expect(quoteDecision([a, { ...b, costs: { ...b.costs, monthly: null } }])).toBe("");
  expect(quoteDecision([a, a])).toContain("same per month");
  expect(quoteDecision([a, b, a])).toBe("");
});
