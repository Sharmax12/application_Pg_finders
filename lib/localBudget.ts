import {
  comparisonCosts,
  emptyEstimates,
  parseEstimate,
  type ExtraCost,
} from "./comparison";
export type Field = ExtraCost | "rent" | "deposit";
export type RoomQuote = Record<Field, string>;
export const newQuote = (): RoomQuote => ({
  rent: "",
  deposit: "",
  ...emptyEstimates(),
});
export const fieldCopy: Record<Field, string> = {
  rent: "Monthly rent",
  deposit: "Security deposit",
  food: "Extra food",
  electricity: "Electricity",
  laundry: "Laundry",
  other: "Travel and other monthly costs",
};
export const keys = Object.keys(fieldCopy) as Field[];
export function quoteSummary({ rent, deposit, ...extras }: RoomQuote) {
  const quote = { rent, deposit, ...extras };
  const errors = keys.filter(
    (k) => quote[k].trim() !== "" && parseEstimate(quote[k]) === null,
  );
  const missing = keys
    .filter((k) => quote[k].trim() === "")
    .map((k) => fieldCopy[k].toLowerCase());
  const costs = comparisonCosts(
    {
      monthly_rent: parseEstimate(rent),
      security_deposit: parseEstimate(deposit),
    },
    extras,
  );
  return { costs, errors, missing };
}
