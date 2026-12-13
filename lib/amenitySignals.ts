import type { Property } from "../types/types";

const acTerm = /\b(?:ac|air[\s-]*conditioning)\b/i;
const acNegated =
  /\b(?:non[-\s]?ac|(?:no|without|not)\s+(?:ac|air[\s-]*conditioning)|(?:ac|air[\s-]*conditioning)\s+(?:(?:is\s+)?(?:extra|additional|paid)|not\s+included))\b/i;
const metroTerm =
  /\b(?:near|close\s+to|walking\s+distance\s+to)\s+(?:the\s+)?metro(?:\s+station)?\b|\bmetro(?:\s+station)?\s+nearby\b/i;
const metroNegated =
  /\b(?:not|no|without)\s+(?:(?:near|close\s+to)\s+)?(?:the\s+)?metro(?:\s+station)?\b/i;

function inferSignal(
  amenities: readonly string[],
  positive: RegExp,
  negative: RegExp,
): boolean | null {
  const hasPositive = amenities.some((value) => positive.test(value));
  const hasNegative = amenities.some((value) => negative.test(value));
  if (hasNegative) return false;
  return hasPositive ? true : null;
}

export function inferAcIncluded(amenities: readonly string[]): boolean | null {
  return inferSignal(amenities, acTerm, acNegated);
}

export function inferNearMetro(amenities: readonly string[]): boolean | null {
  return inferSignal(amenities, metroTerm, metroNegated);
}

export function hasAcIncluded(property: Property): boolean {
  return property.ac_included ?? inferAcIncluded(property.amenities) === true;
}

export function isNearMetro(property: Property): boolean {
  return property.near_metro ?? inferNearMetro(property.amenities) === true;
}
