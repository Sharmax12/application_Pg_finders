import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Property } from "../types/types";

const STORAGE_KEY = "habirove.local-product-data";
const SCHEMA_VERSION = 1;
const RECENT_SEARCH_LIMIT = 5;

export type LocalProductData = {
  version: 1;
  recentSearches: string[];
  guestSaved: Property[];
  pendingSavedByUser: Record<string, Property[]>;
  savedSnapshotsByUser: Record<string, Property[]>;
};

export type LocalProductRead = {
  data: LocalProductData;
  persistent: boolean;
};

let memoryData = emptyData();
let loaded = false;
let persistent = true;
let loadPromise: Promise<void> | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function emptyData(): LocalProductData {
  return {
    version: SCHEMA_VERSION,
    recentSearches: [],
    guestSaved: [],
    pendingSavedByUser: {},
    savedSnapshotsByUser: {},
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isPropertySnapshot(value: unknown): value is Property {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.description === "string" &&
    typeof value.room_type === "string" &&
    isNullableNumber(value.monthly_rent) &&
    isNullableNumber(value.security_deposit) &&
    typeof value.gender_preference === "string" &&
    typeof value.food_included === "boolean" &&
    Array.isArray(value.amenities) &&
    value.amenities.every((item) => typeof item === "string") &&
    (value.available_from === null || typeof value.available_from === "string") &&
    typeof value.bedrooms === "number" &&
    typeof value.bathrooms === "number" &&
    isNullableNumber(value.area_sqft) &&
    typeof value.address === "string" &&
    typeof value.city === "string" &&
    isNullableNumber(value.latitude) &&
    isNullableNumber(value.longitude) &&
    Array.isArray(value.images) &&
    value.images.every((item) => typeof item === "string") &&
    typeof value.is_featured === "boolean" &&
    typeof value.is_sold === "boolean" &&
    typeof value.created_at === "string" &&
    (value.ac_included === undefined ||
      value.ac_included === null ||
      typeof value.ac_included === "boolean") &&
    (value.near_metro === undefined ||
      value.near_metro === null ||
      typeof value.near_metro === "boolean")
  );
}

function cleanProperties(value: unknown): Property[] {
  if (!Array.isArray(value)) return [];
  const byId = new Map<string, Property>();
  for (const item of value) {
    if (isPropertySnapshot(item)) byId.set(item.id, item);
  }
  return [...byId.values()];
}

function cleanPropertyMap(value: unknown): Record<string, Property[]> {
  if (!isRecord(value)) return {};
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key.length > 0)
      .map(([key, properties]) => [key, cleanProperties(properties)]),
  );
}

function parseData(raw: string | null): LocalProductData {
  if (!raw) return emptyData();
  try {
    const value: unknown = JSON.parse(raw);
    if (!isRecord(value) || value.version !== SCHEMA_VERSION) return emptyData();
    return {
      version: SCHEMA_VERSION,
      recentSearches: Array.isArray(value.recentSearches)
        ? value.recentSearches
            .filter(
              (item): item is string =>
                typeof item === "string" && item.trim().length > 0,
            )
            .map((item) => item.trim())
            .slice(0, RECENT_SEARCH_LIMIT)
        : [],
      guestSaved: cleanProperties(value.guestSaved),
      pendingSavedByUser: cleanPropertyMap(value.pendingSavedByUser),
      savedSnapshotsByUser: cleanPropertyMap(value.savedSnapshotsByUser),
    };
  } catch (error) {
    console.error("Could not read local Habirove data:", error);
    return emptyData();
  }
}

async function ensureLoaded(): Promise<void> {
  if (loaded) return;
  loadPromise ??= (async () => {
    try {
      memoryData = parseData(await AsyncStorage.getItem(STORAGE_KEY));
    } catch (error) {
      persistent = false;
      console.error("Local Habirove storage is unavailable:", error);
    } finally {
      loaded = true;
      loadPromise = null;
    }
  })();
  await loadPromise;
}

export function readLocalProductData(): Promise<LocalProductRead> {
  const result = writeQueue.then(async () => {
    await ensureLoaded();
    return { data: memoryData, persistent };
  });
  writeQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function updateLocalProductData(
  update: (current: LocalProductData) => LocalProductData,
): Promise<LocalProductRead> {
  const result = writeQueue.then(async () => {
    await ensureLoaded();
    const next = update(memoryData);
    memoryData = { ...next, version: SCHEMA_VERSION };
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(memoryData));
      persistent = true;
    } catch (error) {
      persistent = false;
      console.error("Could not persist local Habirove data:", error);
    }
    return { data: memoryData, persistent };
  });
  writeQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function addRecentSearch(
  value: string,
): Promise<LocalProductRead> {
  const search = value.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!search) return readLocalProductData();
  return updateLocalProductData((current) => ({
    ...current,
    recentSearches: [
      search,
      ...current.recentSearches.filter(
        (item) => item.toLocaleLowerCase() !== search.toLocaleLowerCase(),
      ),
    ].slice(0, RECENT_SEARCH_LIMIT),
  }));
}

export function removeRecentSearch(
  value: string,
): Promise<LocalProductRead> {
  return updateLocalProductData((current) => ({
    ...current,
    recentSearches: current.recentSearches.filter((item) => item !== value),
  }));
}

export function clearRecentSearches(): Promise<LocalProductRead> {
  return updateLocalProductData((current) => ({
    ...current,
    recentSearches: [],
  }));
}

export async function toggleGuestSaved(
  property: Property,
): Promise<LocalProductRead> {
  return updateLocalProductData((current) => {
    const exists = current.guestSaved.some((item) => item.id === property.id);
    return {
      ...current,
      guestSaved: exists
        ? current.guestSaved.filter((item) => item.id !== property.id)
        : [property, ...current.guestSaved],
    };
  });
}

export function removeGuestSaved(id: string): Promise<LocalProductRead> {
  return updateLocalProductData((current) => ({
    ...current,
    guestSaved: current.guestSaved.filter((item) => item.id !== id),
  }));
}

export function replaceSavedSnapshotsForUser(
  userId: string,
  properties: Property[],
): Promise<LocalProductRead> {
  return updateLocalProductData((current) => ({
    ...current,
    savedSnapshotsByUser: {
      ...current.savedSnapshotsByUser,
      [userId]: cleanProperties(properties),
    },
  }));
}

export function queueGuestSavedForUser(
  userId: string,
): Promise<LocalProductRead> {
  return updateLocalProductData((current) => ({
    ...current,
    guestSaved: [],
    pendingSavedByUser: {
      ...current.pendingSavedByUser,
      [userId]: cleanProperties([
        ...(current.pendingSavedByUser[userId] ?? []),
        ...current.guestSaved,
      ]),
    },
  }));
}

export function removePendingSavedForUser(
  userId: string,
  id: string,
  synced?: Property,
): Promise<LocalProductRead> {
  return updateLocalProductData((current) => ({
    ...current,
    pendingSavedByUser: {
      ...current.pendingSavedByUser,
      [userId]: (current.pendingSavedByUser[userId] ?? []).filter(
        (item) => item.id !== id,
      ),
    },
    savedSnapshotsByUser: synced
      ? {
          ...current.savedSnapshotsByUser,
          [userId]: cleanProperties([
            ...(current.savedSnapshotsByUser[userId] ?? []),
            synced,
          ]),
        }
      : current.savedSnapshotsByUser,
  }));
}

export async function removeSavedDataForUser(
  userId: string,
  id: string,
): Promise<LocalProductRead> {
  return updateLocalProductData((current) => ({
    ...current,
    pendingSavedByUser: {
      ...current.pendingSavedByUser,
      [userId]: (current.pendingSavedByUser[userId] ?? []).filter(
        (item) => item.id !== id,
      ),
    },
    savedSnapshotsByUser: {
      ...current.savedSnapshotsByUser,
      [userId]: (current.savedSnapshotsByUser[userId] ?? []).filter(
        (item) => item.id !== id,
      ),
    },
  }));
}
