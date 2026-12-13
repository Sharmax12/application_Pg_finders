import { campuses, cityNames } from "./delhi";
import { supabase } from "./superbase";

export type CampusInventory = {
  name: string;
  areas: string[];
  count: number;
  initialIndex: number;
};

function isCountRow(value: unknown): value is {
  campus_name: string;
  listing_count: number | string;
} {
  if (typeof value !== "object" || value === null) return false;
  if (!("campus_name" in value) || !("listing_count" in value)) return false;
  return (
    typeof value.campus_name === "string" &&
    (typeof value.listing_count === "number" ||
      typeof value.listing_count === "string")
  );
}

export async function fetchCampusInventory(): Promise<CampusInventory[]> {
  const { data, error } = await supabase.rpc("campus_listing_counts", {
    p_campuses: campuses.map(({ name, areas }) => ({ name, areas })),
    p_cities: cityNames,
  });
  if (error) throw error;

  const rows = Array.isArray(data) ? data.filter(isCountRow) : [];
  const counts = new Map<string, number>();
  for (const row of rows) {
    const count = Number(row.listing_count);
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error(`Invalid campus listing count for ${row.campus_name}.`);
    }
    counts.set(row.campus_name, count);
  }

  return campuses.map((campus, initialIndex) => {
    const count = counts.get(campus.name);
    if (count === undefined) {
      throw new Error(`Campus listing count is missing for ${campus.name}.`);
    }
    return { name: campus.name, areas: campus.areas, count, initialIndex };
  });
}

export function sortCampusesByInventory(
  inventory: CampusInventory[],
): CampusInventory[] {
  return [...inventory].sort(
    (left, right) =>
      right.count - left.count || left.initialIndex - right.initialIndex,
  );
}
