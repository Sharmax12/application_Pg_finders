import { inferAcIncluded, inferNearMetro } from "../lib/amenitySignals";

test.each(["non-AC", "no AC", "AC extra", "AC not included"])(
  "does not infer AC included from %s",
  (amenity) => {
    expect(inferAcIncluded([amenity])).toBe(false);
  },
);

test.each(["near metro", "close to the metro station"])(
  "recognizes a positive metro statement: %s",
  (amenity) => {
    expect(inferNearMetro([amenity])).toBe(true);
  },
);

test.each(["not near metro", "not close to metro", "no metro"])(
  "does not infer metro proximity from a negated statement: %s",
  (amenity) => {
    expect(inferNearMetro([amenity])).toBe(false);
  },
);

test("leaves ambiguous missing amenity text unknown", () => {
  expect(inferAcIncluded(["air conditioning extra", "AC included"])).toBe(false);
  expect(inferNearMetro(["metro available"])).toBeNull();
});
