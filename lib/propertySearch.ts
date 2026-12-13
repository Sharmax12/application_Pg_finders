import { cityFilter, queryFor } from "./delhi";
import { ACTIVE_RENTAL_RELATION } from "./activeRentals";
import { queryProperties } from "./propertyData";
import { supabase } from "./superbase";
import type { Property } from "../types/types";
import type { PropertySort, PropertyType } from "../store/filterStore";

export const PROPERTY_SEARCH_PAGE_SIZE = 20;

export interface PropertySearchFilters {
  search: string;
  type: PropertyType;
  bedrooms: number | null;
  minPrice: number | null;
  maxPrice: number | null;
  foodIncluded: boolean | null;
  genderPreference: "male" | "female" | null;
  acIncluded: boolean;
  nearMetro: boolean;
  sortBy: PropertySort;
}

export interface PropertySearchPage {
  properties: Property[];
  hasMore: boolean;
  genderUnspecifiedCount: number | null;
}

type SearchBuilder = {
  or: (expression: string) => unknown;
  eq: (column: string, value: string | number | boolean) => unknown;
  gte: (column: string, value: number) => unknown;
  lte: (column: string, value: number) => unknown;
  order: (column: string, options?: { ascending?: boolean }) => unknown;
  range: (from: number, to: number) => unknown;
};

function applyFilters(
  initialQuery: unknown,
  filters: PropertySearchFilters,
  includeGender: boolean,
): unknown {
  let query = initialQuery as SearchBuilder;
  const expression = queryFor(filters.search);
  if (expression) query = query.or(expression) as SearchBuilder;
  query = query.or(cityFilter) as SearchBuilder;

  if (filters.type) query = query.eq("room_type", filters.type) as SearchBuilder;

  if (filters.bedrooms !== null) {
    query =
      filters.bedrooms >= 4
        ? (query.gte("bedrooms", 4) as SearchBuilder)
        : (query.eq("bedrooms", filters.bedrooms) as SearchBuilder);
  }

  if (filters.minPrice !== null) {
    query = query.gte("monthly_rent", filters.minPrice) as SearchBuilder;
  }
  if (filters.maxPrice !== null) {
    query = query.lte("monthly_rent", filters.maxPrice) as SearchBuilder;
  }
  if (filters.foodIncluded !== null) {
    query = query.eq("food_included", filters.foodIncluded) as SearchBuilder;
  }
  if (includeGender && filters.genderPreference) {
    query = query.eq("gender_preference", filters.genderPreference) as SearchBuilder;
  }
  if (filters.acIncluded) query = query.eq("ac_included", true) as SearchBuilder;
  if (filters.nearMetro) query = query.eq("near_metro", true) as SearchBuilder;

  return query;
}

async function countUnspecifiedGenderListings(
  filters: PropertySearchFilters,
): Promise<number | null> {
  if (!filters.genderPreference) return null;

  const unspecifiedExpression =
    "gender_preference.eq.any,gender_preference.is.null,gender_preference.eq.\"\",gender_preference.not.in.(female,male,any)";
  const { data, error } = await queryProperties<Property[]>(
    (columns) => {
      const query = (applyFilters(
        supabase.from(ACTIVE_RENTAL_RELATION).select(columns),
        filters,
        false,
      ) as SearchBuilder).or(unspecifiedExpression);
      return query as unknown as PromiseLike<{ data: unknown; error: unknown }>;
    },
    "id",
  );
  if (error) {
    console.error("Failed to count listings without a gender-specific preference:", error);
    return null;
  }
  return data?.length ?? 0;
}

type QueryLike = {
  order?: (column: string, options?: { ascending?: boolean }) => unknown;
  range?: (from: number, to: number) => unknown;
};

type QueryResult = {
  data: Property[] | null;
  error: unknown;
};

export async function searchPropertyPage(
  filters: PropertySearchFilters,
  page: number,
): Promise<PropertySearchPage> {
  const [result, genderUnspecifiedCount] = await Promise.all([
    queryProperties<Property[]>(async (columns) => {
      const filtered = applyFilters(
        supabase
          .from(ACTIVE_RENTAL_RELATION)
          .select(columns),
        filters,
        true,
      ) as SearchBuilder;
      const start = Math.max(0, page) * PROPERTY_SEARCH_PAGE_SIZE;
      const end = start + PROPERTY_SEARCH_PAGE_SIZE - 1;
      const firstOrder =
        filters.sortBy === "newest"
          ? filtered.order("created_at", { ascending: false })
          : filtered.order("monthly_rent", {
              ascending: filters.sortBy === "rent_low_to_high",
            });

      let orderedQuery: unknown = firstOrder;
      const orderable = orderedQuery as QueryLike;
      if (filters.sortBy !== "newest" && typeof orderable.order === "function") {
        orderedQuery = orderable.order("created_at", { ascending: false });
      }

      const tieBreaker = orderedQuery as QueryLike;
      if (typeof tieBreaker.order === "function") {
        orderedQuery = tieBreaker.order("id", { ascending: true });
      }

      const rangeable = orderedQuery as QueryLike;
      const rangedQuery =
        typeof rangeable.range === "function"
          ? rangeable.range(start, end)
          : orderedQuery;
      return (await rangedQuery) as QueryResult;
    }),
    page === 0
      ? countUnspecifiedGenderListings(filters)
      : Promise.resolve(null),
  ]);

  if (result.error) throw result.error;
  const properties = result.data ?? [];
  return {
    properties,
    hasMore: properties.length === PROPERTY_SEARCH_PAGE_SIZE,
    genderUnspecifiedCount,
  };
}
