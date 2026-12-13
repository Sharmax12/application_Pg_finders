import AsyncStorage from "@react-native-async-storage/async-storage";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addRecentSearch,
  clearRecentSearches,
  readLocalProductData,
  removeRecentSearch,
  toggleGuestSaved,
  updateLocalProductData,
  type LocalProductData,
} from "../lib/localProductStorage";
import { syncGuestSavedForUser } from "../lib/savedPropertySync";
import { ACTIVE_RENTAL_RELATION } from "../lib/activeRentals";
import type { Property } from "../types/types";

const emptyData: LocalProductData = {
  version: 1,
  recentSearches: [],
  guestSaved: [],
  pendingSavedByUser: {},
  savedSnapshotsByUser: {},
};

function property(id: string): Property {
  return {
    id,
    title: `Listing ${id}`,
    description: "",
    room_type: "private_room",
    monthly_rent: 8000,
    security_deposit: null,
    gender_preference: "any",
    food_included: false,
    amenities: [],
    ac_included: null,
    near_metro: null,
    available_from: null,
    bedrooms: 1,
    bathrooms: 1,
    area_sqft: null,
    address: "Dwarka",
    city: "Delhi",
    latitude: null,
    longitude: null,
    images: [],
    is_featured: false,
    is_sold: false,
    created_at: "2026-01-01",
  };
}

beforeEach(async () => {
  await updateLocalProductData(() => emptyData);
});

afterEach(() => {
  jest.restoreAllMocks();
});

test("local shortlist storage keeps working in memory when persistence fails", async () => {
  jest
    .spyOn(AsyncStorage, "setItem")
    .mockRejectedValue(new Error("storage unavailable"));
  jest.spyOn(console, "error").mockImplementation(() => {});

  const { data, persistent } = await toggleGuestSaved(property("local-1"));
  const reloaded = await readLocalProductData();

  expect(data.guestSaved.map((item) => item.id)).toEqual(["local-1"]);
  expect(reloaded.data.guestSaved.map((item) => item.id)).toEqual(["local-1"]);
  expect(persistent).toBe(false);
  expect(reloaded.persistent).toBe(false);
});

test("recent searches save on submission, deduplicate, cap at five, and clear individually", async () => {
  for (const search of ["Dwarka", "NSUT", "Kakrola", "Jamia", "Hauz Khas", "Dwarka"]) {
    await addRecentSearch(search);
  }
  let { data } = await readLocalProductData();
  expect(data.recentSearches).toEqual([
    "Dwarka",
    "Hauz Khas",
    "Jamia",
    "Kakrola",
    "NSUT",
  ]);
  await removeRecentSearch("Jamia");
  await clearRecentSearches();
  ({ data } = await readLocalProductData());
  expect(data.recentSearches).toEqual([]);
});

test("sync confirms each listing separately and retains only failed IDs plus new guest saves", async () => {
  const liveProperty = property("live-1");
  await toggleGuestSaved(property("stale-1"));
  await toggleGuestSaved(liveProperty);

  let currentId = "";
  let releaseLookup!: () => void;
  let notifyLookupStarted!: () => void;
  const lookupGate = new Promise<void>((resolve) => {
    releaseLookup = resolve;
  });
  const lookupStarted = new Promise<void>((resolve) => {
    notifyLookupStarted = resolve;
  });
  const insertedIds: string[] = [];

  const client = {
    from: jest.fn((relation: string) => {
      if (relation === ACTIVE_RENTAL_RELATION) {
        type PropertyLookup = {
          select: () => PropertyLookup;
          eq: (_column: string, value: string) => PropertyLookup;
          maybeSingle: () => Promise<{ data: Property | null; error: null }>;
        };
        const query = {} as PropertyLookup;
        query.select = () => query;
        query.eq = (_column, value) => {
            currentId = value;
            return query;
          };
        query.maybeSingle = async () => {
            if (currentId === "live-1") {
              notifyLookupStarted();
              await lookupGate;
              return { data: liveProperty, error: null };
            }
            return { data: null, error: null };
          };
        return query;
      }

      return {
        upsert: jest.fn((row: { property_id: string }) => {
          insertedIds.push(row.property_id);
          return {
            select: jest.fn(async () => ({
              data: [{ property_id: row.property_id }],
              error: null,
            })),
          };
        }),
      };
    }),
  } as unknown as SupabaseClient;

  jest.spyOn(console, "error").mockImplementation(() => {});
  const syncing = syncGuestSavedForUser("user-a", client);
  await lookupStarted;
  await toggleGuestSaved(property("added-during-sync"));
  releaseLookup();
  const result = await syncing;

  const { data } = await readLocalProductData();
  expect(result).toEqual({ synced: 1, added: 1, failed: 1 });
  expect(insertedIds).toEqual(["live-1"]);
  expect(data.pendingSavedByUser["user-a"].map((item) => item.id)).toEqual([
    "stale-1",
  ]);
  expect(data.savedSnapshotsByUser["user-a"].map((item) => item.id)).toEqual([
    "live-1",
  ]);
  expect(data.guestSaved.map((item) => item.id)).toEqual([
    "added-during-sync",
  ]);
});
