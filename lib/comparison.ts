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
  const values = Object.values(estimates);
  const extras = values.map(parseEstimate);
  const unknown = values.filter(value => value.trim() === "").length;
  const invalid = values.some((value, i) => value.trim() !== "" && extras[i] === null);
  const extraPaise = extras.reduce<number>((sum, value) => sum + Math.round((value ?? 0) * 100), 0);
  const knownMonthly = rent === null || invalid ? null : (Math.round(rent * 100) + extraPaise) / 100;
  const knownFirstMonth = knownMonthly === null || deposit === null ? null :
    (Math.round(knownMonthly * 100) + Math.round(deposit * 100)) / 100;
  return {
    rent, deposit, unknown, invalid, knownMonthly, knownFirstMonth,
    rentAndDeposit: rent !== null && deposit !== null ? (Math.round(rent * 100) + Math.round(deposit * 100)) / 100 : null,
    monthly: unknown === 0 ? knownMonthly : null,
    firstMonth: unknown === 0 ? knownFirstMonth : null,
  };
}

export const money = (value: number | null): string =>
  value === null ? "Not specified" : "₹" + value.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export function estimateLabel(cost: ReturnType<typeof comparisonCosts>, firstMonth = false) {
  if (cost.invalid) return "Check amounts";
  if (cost.rent === null) return "Rent unknown";
  if (firstMonth && cost.deposit === null) return "Deposit unknown";
  const amount = money(firstMonth ? cost.knownFirstMonth : cost.knownMonthly);
  return cost.unknown ? amount + " so far" : amount;
}
