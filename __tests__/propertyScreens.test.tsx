import { fireEvent, render, waitFor } from "@testing-library/react-native";
import type { ReactElement } from "react";
import type { Property } from "../types/types";
import { useFilterStore } from "../store/filterStore";
import {
  clearRecentSearches,
  readLocalProductData,
} from "../lib/localProductStorage";
import HomeScreen from "../src/app/(root)/(tabs)/index";
import SearchScreen from "../src/app/(root)/(tabs)/search";

type Result = {
  data: Property[] | null;
  error: { message: string } | null;
};

type QueryRecord = {
  eq: [string, string | number | boolean][];
  gte: [string, number][];
  lte: [string, number][];
  or: string[];
  not: [string, string, string][];
};

type Query = {
  select: () => Query;
  eq: (column: string, value: string | number | boolean) => Query;
  gte: (column: string, value: number) => Query;
  lte: (column: string, value: number) => Query;
  not: (column: string, operator: string, value: string) => Query;
  or: (expression: string) => Query;
  order: () => Query;
  limit: (count: number) => Promise<Result>;
  then: Promise<Result>["then"];
};

const mockResults: (Result | Promise<Result>)[] = [];
const mockQueries: QueryRecord[] = [];
const mockRpc = jest.fn(
  (name: string, args: { p_campuses?: { name: string }[] }) =>
    Promise.resolve({
      data:
        name === "campus_listing_counts"
          ? args.p_campuses?.map(({ name: campusName }) => ({
              campus_name: campusName,
              listing_count: 0,
            }))
          : null,
      error: null,
    }),
);
const renderScreen = (element: ReactElement) => Promise.resolve(render(element));
const completeEvent = (event: unknown) => Promise.resolve(event);

const mockFrom = jest.fn((_relation: string) => {
  const record: QueryRecord = { eq: [], gte: [], lte: [], or: [], not: [] };
  mockQueries.push(record);
  const nextResult = () =>
    Promise.resolve(mockResults.shift() ?? { data: [], error: null });

  let query: Query;
  query = {
    select: () => query,
    eq: (column, value) => {
      record.eq.push([column, value]);
      return query;
    },
    gte: (column, value) => {
      record.gte.push([column, value]);
      return query;
    },
    lte: (column, value) => {
      record.lte.push([column, value]);
      return query;
    },
    not: (column, operator, value) => {
      record.not.push([column, operator, value]);
      return query;
    },
    or: (expression) => {
      record.or.push(expression);
      return query;
    },
    order: () => query,
    limit: () => nextResult(),
    then: (onFulfilled, onRejected) =>
      nextResult().then(onFulfilled, onRejected),
  };
  return query;
});

jest.mock("../lib/superbase", () => ({
  supabase: {
    from: (...args: Parameters<typeof mockFrom>) => mockFrom(...args),
    rpc: (...args: Parameters<typeof mockRpc>) => mockRpc(...args),
  },
}));

jest.mock("@clerk/expo", () => ({
  useUser: () => ({ user: { firstName: "Ada" }, isLoaded: true }),
  useAuth: () => ({ isLoaded: true, isSignedIn: false, userId: null }),
}));

jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock("expo-router", () => {
  const React = jest.requireActual("react");
  return {
    useRouter: () => ({ push: jest.fn() }),
    useFocusEffect: (callback: () => (() => void) | undefined) =>
      React.useEffect(() => callback(), [callback]),
    useLocalSearchParams: () => ({}),
  };
});

jest.mock("../components/PropertyCard", () => {
  const React = jest.requireActual("react");
  const { Text, View } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({
      property,
      showCompare = true,
    }: {
      property: Property;
      showCompare?: boolean;
    }) =>
      React.createElement(
        View,
        null,
        React.createElement(Text, null, property.title),
        showCompare
          ? React.createElement(Text, { testID: "compare-toggle" }, "Compare")
          : null,
      ),
  };
});

jest.mock("../components/FeatureCard", () => {
  const React = jest.requireActual("react");
  const { Text } = jest.requireActual("react-native");
  return {
    __esModule: true,
    default: ({ property }: { property: Property }) =>
      React.createElement(Text, null, property.title),
  };
});

const makeProperty = (overrides: Partial<Property> = {}): Property => ({
  id: "property-1",
  title: "Cedar House",
  description: "A comfortable home",
  price: 9500,
  type: "studio",
  room_type: "private_room",
  monthly_rent: 9500,
  security_deposit: 10000,
  gender_preference: "any",
  food_included: true,
  amenities: ["Wi-Fi"],
  available_from: "2026-11-01",
  bedrooms: 1,
  bathrooms: 2,
  area_sqft: 1200,
  address: "10 Main Street",
  city: "Pune",
  latitude: 18.52,
  longitude: 73.85,
  images: [],
  is_featured: false,
  is_sold: false,
  created_at: "2026-01-01",
  ...overrides,
});

const enqueueResult = (result: Result | Promise<Result>) => {
  mockResults.push(result);
};

beforeEach(() => {
  mockResults.length = 0;
  mockQueries.length = 0;
  mockFrom.mockClear();
  mockRpc.mockClear();
  useFilterStore.getState().resetFilters();
  jest.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("HomeScreen", () => {
  it("fetches recent listings without comparison controls", async () => {
    enqueueResult({ data: [makeProperty({ city: "Delhi" })], error: null });

    const screen = await renderScreen(<HomeScreen />);

    expect(await screen.findByText("Cedar House")).toBeTruthy();
    expect(screen.queryByTestId("compare-toggle")).toBeNull();
    expect(screen.queryByText("Compare")).toBeNull();
    expect(mockQueries).toHaveLength(1);
  });

  it("shows an empty state when the home query returns no properties", async () => {
    enqueueResult({ data: [], error: null });

    const screen = await renderScreen(<HomeScreen />);

    expect(await screen.findByText("No listings yet")).toBeTruthy();
  });

  it("keeps the home focused on housing, everyday services and support", async () => {
    enqueueResult({ data: [], error: null });
    const screen = await renderScreen(<HomeScreen />);
    expect(await screen.findByText("Need a hand?")).toBeTruthy();
    expect(screen.getByText("Contact housing support")).toBeTruthy();
    expect(screen.getByText("Everyday services")).toBeTruthy();
    expect(screen.getByText("Meals from local kitchens")).toBeTruthy();
    expect(screen.queryByText(/Compare/i)).toBeNull();
  });

  it("surfaces home fetch failures and allows retry", async () => {
    enqueueResult({ data: null, error: { message: "Network unavailable" } });
    enqueueResult({ data: [], error: null });

    const screen = await renderScreen(<HomeScreen />);

    expect(
      await screen.findByText("Couldn’t load current listings")
    ).toBeTruthy();
    await completeEvent(fireEvent.press(screen.getByText("Try again")));

    await waitFor(() => {
      expect(mockFrom).toHaveBeenCalledTimes(2);
    });
  });
});

describe("SearchScreen", () => {
  it("searches PG title and city using escaped PostgREST input", async () => {
    enqueueResult({ data: [], error: null });

    const screen = await renderScreen(<SearchScreen />);
    const input = screen.getByPlaceholderText("Search by college, area or PG name");
    await completeEvent(fireEvent.changeText(input, 'Cedar", (West)'));

    await waitFor(() => {
      expect(mockQueries).toHaveLength(2);
    });
    expect(mockQueries[1].or[0]).toContain('\\"');
    expect(mockQueries[1].or[0]).toContain('title.ilike."%');
    expect(mockQueries[1].or[0]).toContain('city.ilike."%');
  });

  it("applies room type, 4+ bedrooms, and inclusive monthly rent bounds", async () => {
    const filters = useFilterStore.getState();
    filters.setType("private_room");
    filters.setBedrooms(4);
    filters.setMinPrice(0);
    filters.setMaxPrice(10000);
    enqueueResult({ data: [], error: null });

    await renderScreen(<SearchScreen />);

    await waitFor(() => {
      expect(mockQueries).toHaveLength(1);
    });
    expect(mockQueries[0].eq).toContainEqual(["room_type", "private_room"]);
    expect(mockQueries[0].gte).toContainEqual(["bedrooms", 4]);
    expect(mockQueries[0].gte).toContainEqual(["monthly_rent", 0]);
    expect(mockQueries[0].lte).toContainEqual(["monthly_rent", 10000]);
  });

  it("uses the active-rent view and requires an explicit gender-specific listing preference", async () => {
    useFilterStore.getState().setGenderPreference("female");
    enqueueResult({ data: [], error: null });

    await renderScreen(<SearchScreen />);

    await waitFor(() => {
      expect(mockQueries.length).toBeGreaterThan(0);
    });
    expect(mockFrom.mock.calls[0][0]).toBe("active_rent_properties");
    expect(mockQueries[0].eq).toContainEqual(["gender_preference", "female"]);
    expect(mockQueries[0].eq).not.toContainEqual(["gender_preference", "any"]);
  });

  it("shows a campus-specific no-inventory state with a human contact action", async () => {
    useFilterStore.getState().setSearch("NSUT East");
    enqueueResult({ data: [], error: null });

    const screen = await renderScreen(<SearchScreen />);

    expect(await screen.findByText("No listings near NSUT East yet")).toBeTruthy();
    expect(screen.getByText("Email the housing team")).toBeTruthy();
    expect(screen.getByText("Open the housing enquiry form")).toBeTruthy();
  });

  it("does not save recent searches until the user submits", async () => {
    await clearRecentSearches();
    const screen = await renderScreen(<SearchScreen />);
    const input = screen.getByPlaceholderText("Search by college, area or PG name");
    await completeEvent(fireEvent.changeText(input, "Dwarka"));
    expect((await readLocalProductData()).data.recentSearches).toEqual([]);

    await completeEvent(fireEvent(input, "submitEditing"));
    await waitFor(async () => {
      expect((await readLocalProductData()).data.recentSearches).toEqual(["Dwarka"]);
    });
  });

  it("uses an exact match for bedroom counts below four", async () => {
    useFilterStore.getState().setBedrooms(2);
    enqueueResult({ data: [], error: null });

    await renderScreen(<SearchScreen />);

    await waitFor(() => {
      expect(mockQueries).toHaveLength(1);
    });
    expect(mockQueries[0].eq).toContainEqual(["bedrooms", 2]);
    expect(mockQueries[0].gte).toEqual([]);
  });

  it("shows loading and empty states, then reports fetch errors", async () => {
    let resolveRequest!: (result: Result) => void;
    enqueueResult(
      new Promise<Result>((resolve) => {
        resolveRequest = resolve;
      })
    );

    const screen = await renderScreen(<SearchScreen />);
    expect(await screen.findByText("Searching listings…")).toBeTruthy();
    resolveRequest({ data: [], error: null });
    expect(await screen.findByText("No live PG listings to show right now")).toBeTruthy();

    enqueueResult({ data: null, error: { message: "Request failed" } });
    await completeEvent(
      fireEvent.changeText(
        screen.getByPlaceholderText("Search by college, area or PG name"),
        "Pune"
      )
    );
    expect(
      await screen.findByText("Unable to search PGs. Please try again.")
    ).toBeTruthy();
  });

  it("ignores an older response when a newer search has completed", async () => {
    let resolveOld!: (result: Result) => void;
    enqueueResult(
      new Promise<Result>((resolve) => {
        resolveOld = resolve;
      })
    );
    enqueueResult({ data: [makeProperty({ title: "New result" })], error: null });

    const screen = await renderScreen(<SearchScreen />);
    await completeEvent(
      fireEvent.changeText(
        screen.getByPlaceholderText("Search by college, area or PG name"),
        "new"
      )
    );

    expect(await screen.findByText("New result")).toBeTruthy();
    resolveOld({ data: [makeProperty({ title: "Stale result" })], error: null });

    await waitFor(() => {
      expect(screen.queryByText("Stale result")).toBeNull();
      expect(screen.getByText("New result")).toBeTruthy();
    });
  });
});
