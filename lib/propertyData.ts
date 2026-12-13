import { PROPERTY_COLUMNS } from "../types/types";

type PropertyQueryResult = {
  data: unknown;
  error: unknown;
};

type PropertyQuery = (columns: string) => PromiseLike<PropertyQueryResult>;

const columnsWithoutPublisherKey = PROPERTY_COLUMNS.replace(
  "publisher_key,",
  "",
);

function isMissingPublisherKey(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const result = error as { code?: unknown; message?: unknown };
  return (
    result.code === "42703" &&
    typeof result.message === "string" &&
    result.message.includes("properties.publisher_key")
  );
}

export async function queryProperties<T>(
  makeQuery: PropertyQuery,
  columns = PROPERTY_COLUMNS,
): Promise<{ data: T | null; error: unknown }> {
  const result = await makeQuery(columns);
  if (!isMissingPublisherKey(result.error)) {
    return { data: result.data as T | null, error: result.error };
  }

  console.warn(
    "The publisher_key migration is not available; loading listings without publisher grouping.",
  );
  const fallbackColumns = columns.replace("publisher_key,", "");
  const fallback = await makeQuery(fallbackColumns || columnsWithoutPublisherKey);
  return { data: fallback.data as T | null, error: fallback.error };
}
