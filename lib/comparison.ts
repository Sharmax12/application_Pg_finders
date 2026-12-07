import type { Property } from "../types/types";

export const COMPARE_LIMIT = 3;
export type ExtraCost = "food" | "electricity" | "laundry" | "other";
export type Estimates = Record<ExtraCost, string>;
export const emptyEstimates = (): Estimates => ({
  food: "", electricity: "", laundry: "", other: "",
});

export const isKnownCost = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

export function parseEstimate(value: string): number | null {
  const text = value.trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const amount = Number(text);
  return isKnownCost(amount) && amount <= 10000000 ? amount : null;
}

export function comparisonCosts(property: Property, estimates: Estimates) {
  const rent = isKnownCost(property.monthly_rent) ? property.monthly_rent : null;
  const deposit = isKnownCost(property.security_deposit) ? property.security_deposit : null;
  const extras = Object.values(estimates).map(parseEstimate);
  const complete = rent !== null && extras.every((value) => value !== null);
  const monthly = complete ? rent + extras.reduce<number>((sum, value) => sum + (value ?? 0), 0) : null;
  return {
    rent, deposit,
    rentAndDeposit: rent !== null && deposit !== null ? rent + deposit : null,
    monthly,
    firstMonth: monthly !== null && deposit !== null ? monthly + deposit : null,
  };
}

export const money = (value: number | null): string =>
  value === null ? "Not specified" : "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
