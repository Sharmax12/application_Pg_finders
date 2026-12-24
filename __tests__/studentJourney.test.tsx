import { fireEvent, render } from "@testing-library/react-native";
import type { ReactNode } from "react";
import WelcomeScreen from "../src/app/index";
import PropertyDetailScreen from "../src/app/(root)/property/[id]";
import { afterAuthPath, rememberSave, hasSaveIntent, clearSaveIntent } from "../lib/saveIntent";
import { readLocalProductData, removeGuestSaved } from "../lib/localProductStorage";
import { useFilterStore } from "../store/filterStore";

const mockPush = jest.fn();
const mockBrowser = jest.fn().mockResolvedValue({});
const mockRead = jest.fn();
const mockEnsure = jest.fn().mockResolvedValue(true);
const mockHomeRows: unknown[] = [];
const mockVerificationRead = jest.fn().mockResolvedValue({ data: null, error: null });
type MockQueryBuilder = {
  select: (...args: unknown[]) => MockQueryBuilder;
  eq: (...args: unknown[]) => MockQueryBuilder;
  or: (...args: unknown[]) => MockQueryBuilder;
  not: (...args: unknown[]) => MockQueryBuilder;
  order: (...args: unknown[]) => MockQueryBuilder;
  limit: () => Promise<{ data: unknown[]; error: null }>;
  maybeSingle: () => unknown;
};
const mockHomeQuery: MockQueryBuilder = {
  select: () => mockHomeQuery,
  eq: () => mockHomeQuery,
  or: () => mockHomeQuery,
  not: () => mockHomeQuery,
  order: () => mockHomeQuery,
  limit: async () => ({ data: mockHomeRows, error: null }),
  maybeSingle: () => mockRead(),
};
const mockVerificationQuery: MockQueryBuilder = {
  select: () => mockVerificationQuery,
  eq: () => mockVerificationQuery,
  or: () => mockVerificationQuery,
  not: () => mockVerificationQuery,
  order: () => mockVerificationQuery,
  limit: async () => ({ data: [], error: null }),
  maybeSingle: () => mockVerificationRead(),
};
let mockUser: string | null = null;
let mockResume = "";
jest.mock("expo-router", () => {
  const React = jest.requireActual("react");
  return {
    useRouter: () => ({ push: mockPush, replace: jest.fn(), canGoBack: () => false }),
    useLocalSearchParams: () => ({ id: "room-7", resumeSave: mockResume }),
    useFocusEffect: (callback: () => (() => void) | undefined) =>
      React.useEffect(() => callback(), [callback]),
    Redirect: () => null,
  };
});
jest.mock("@clerk/expo", () => ({ useAuth: () => ({ isLoaded: true, isSignedIn: !!mockUser, userId: mockUser }) }));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: (...args: unknown[]) => mockBrowser(...args) }));
jest.mock("expo-secure-store", () => ({
  getItemAsync: async () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {},
}));
jest.mock("../hooks/useSuperbase", () => ({ useSuperbase: () => ({}) }));
jest.mock("../hooks/useSavedProperty", () => ({ useSavedProperty: () => ({ ensureSaved: mockEnsure, isSaved: false, saveLoading: false }) }));
jest.mock("../lib/superbase", () => ({
  supabase: {
    from: (table: string) =>
      table === "listing_verification_status"
        ? mockVerificationQuery
        : mockHomeQuery,
    rpc: async () => ({ data: [], error: null }),
  },
}));
jest.mock("../components/ImageViewer", () => () => null);
jest.mock("react-native-webview", () => ({ WebView: () => null }));
jest.mock("react-native-safe-area-context", () => {
  const React = jest.requireActual("react");
  const { View } = jest.requireActual("react-native");
  return {
    SafeAreaView: ({ children, ...props }: { children?: ReactNode; [key: string]: unknown }) =>
      React.createElement(View, props, children),
    SafeAreaProvider: ({ children }: { children: ReactNode }) =>
      React.createElement(View, null, children),
    useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  };
});

const room = { id: "room-7", title: "Test room", address: "Dwarka", city: "Delhi", room_type: "shared_room", monthly_rent: 8000, security_deposit: null, food_included: null, images: [] };
beforeEach(async () => {
  jest.clearAllMocks(); mockUser = null; mockResume = "";
  mockHomeRows.length = 0;
  mockVerificationRead.mockResolvedValue({ data: null, error: null });
  await removeGuestSaved("room-7");
  await clearSaveIntent(); useFilterStore.getState().resetFilters();
});
test("a guest can use an NSUT locality shortcut without signing in", async () => {
  useFilterStore.getState().setMaxPrice(6000);
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByLabelText("Find PGs in Kakrola"));
  expect(mockPush).toHaveBeenCalledWith("/(root)/(tabs)/search");
  expect(useFilterStore.getState()).toMatchObject({ search: "Kakrola", maxPrice: null });
});
test("a guest can search directly from the welcome screen", async () => {
  const screen = await render(<WelcomeScreen />);
  await fireEvent.changeText(screen.getByLabelText("Search by college, area or PG name"), "NSUT Dwarka");
  await fireEvent.press(screen.getByLabelText("Search Delhi PGs"));
  expect(mockPush).toHaveBeenCalledWith("/(root)/(tabs)/search");
  expect(useFilterStore.getState()).toMatchObject({ search: "NSUT Dwarka" });
});
test("the welcome screen shows listings and links the support checklist", async () => {
  mockHomeRows.push({ ...room, images: ["https://example.test/room.jpg"] });
  const screen = await render(<WelcomeScreen />);
  expect(await screen.findByText("Test room")).toBeTruthy();
  expect(screen.getByText("Need a hand?")).toBeTruthy();
  expect(screen.queryByText("Compare")).toBeNull();
  await fireEvent.press(screen.getByText("Contact housing support"));
  expect(mockBrowser).toHaveBeenCalledWith(
    "https://www.habirove.com/enquire/?kind=housing",
    expect.anything(),
  );
  await fireEvent.press(screen.getByText("Read the PG visit checklist"));
  expect(mockBrowser).toHaveBeenCalledWith(
    "https://www.habirove.com/guides/pg-safety-checklist/",
    expect.anything(),
  );
});
test("a failed room fetch can retry into the same listing and enquire without WhatsApp", async () => {
  jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    mockRead.mockResolvedValueOnce({ error: new Error("offline") }).mockResolvedValueOnce({ data: room });
    const screen = await render(<PropertyDetailScreen />);
    await fireEvent.press(await screen.findByText("Retry room"));
    await fireEvent.press(await screen.findByText("Enquire about this room"));
    expect(mockBrowser).toHaveBeenCalledWith("https://www.habirove.com/enquire/?kind=listing&listing=room-7", expect.anything());
    expect(screen.getByText("Ask the manager")).toBeTruthy();
    expect(screen.queryByText("1/0")).toBeNull();
  } finally { jest.restoreAllMocks(); }
});
test("a listing detail shows verified status and the verification scope", async () => {
  mockRead.mockResolvedValueOnce({ data: room });
  mockVerificationRead.mockResolvedValueOnce({
    data: {
      property_id: "room-7",
      owner_status: "verified",
      listing_status: "verified",
      owner_verified_at: "2026-03-08T00:00:00.000Z",
      last_verified_at: "2026-03-08T00:00:00.000Z",
    },
    error: null,
  });
  const screen = await render(<PropertyDetailScreen />);
  expect(await screen.findByText("Owner identity: Verified")).toBeTruthy();
  expect(screen.getByText("Listing details: Verified")).toBeTruthy();
  expect(screen.getByText(/Listing last verified/)).toBeTruthy();
  expect(screen.getByText(/physical safety inspection/i)).toBeTruthy();
});
test("a withdrawn room offers another search and a general enquiry", async () => {
  mockRead.mockResolvedValueOnce({ data: null });
  const screen = await render(<PropertyDetailScreen />);
  expect(await screen.findByText("This room is no longer listed")).toBeTruthy();
  await fireEvent.press(screen.getByText("Ask Habirove"));
  expect(mockBrowser).toHaveBeenCalledWith("https://www.habirove.com/enquire/?kind=housing", expect.anything());
});
test("the local save action resumes once on the same room after authentication", async () => {
  mockUser = "student"; mockResume = "1";
  await rememberSave("room-7");
  mockRead.mockResolvedValueOnce({ data: room });
  const screen = await render(<PropertyDetailScreen />);
  expect(await screen.findByText("Saved to your shortlist.")).toBeTruthy();
  expect(mockEnsure).toHaveBeenCalledTimes(1);
  expect(await hasSaveIntent("room-7")).toBe(false);
});
test("a guest can save a room from its detail screen on this device", async () => {
  mockRead.mockResolvedValueOnce({ data: room });
  const screen = await render(<PropertyDetailScreen />);
  await screen.findByText("Test room");
  await fireEvent.press(screen.getByLabelText("Save this room"));
  expect(await screen.findByText("Saved on this device.")).toBeTruthy();
  expect(screen.getByLabelText("Remove from shortlist")).toBeTruthy();
  const { data } = await readLocalProductData();
  expect(data.guestSaved.map(({ id }) => id)).toContain("room-7");
});
test("a shared link cannot create a save action, and return routes stay inside the app", async () => {
  mockUser = "student"; mockResume = "1";
  await rememberSave("other-room");
  mockRead.mockResolvedValueOnce({ data: room });
  const screen = await render(<PropertyDetailScreen />);
  await screen.findByText("Test room");
  expect(mockEnsure).not.toHaveBeenCalled();
  expect(afterAuthPath("//other.example")).toBe("/");
  expect(afterAuthPath("room-7")).toBe("/property/room-7?resumeSave=1");
  expect(afterAuthPath(undefined, "1")).toBe("/(root)/(tabs)/saved");
});

test("dinner interest keeps the public room reference and does not create a plan", async () => {
  mockRead.mockResolvedValueOnce({ data: { ...room, food_included: true } });
  const screen = await render(<PropertyDetailScreen />);
  await fireEvent.press(await screen.findByText("Request tiffin updates for this PG"));
  expect(mockBrowser).toHaveBeenCalledWith("https://www.habirove.com/enquire/?kind=tiffin&listing=room-7", expect.anything());
  expect(screen.getByText(/Check which nights/)).toBeTruthy();
});


test("a guest can open meal discovery from the Habirove umbrella home", async () => {
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(
    screen.getByLabelText("Explore meal plans from local kitchens"),
  );
  expect(mockPush).toHaveBeenCalledWith("/(root)/(tabs)/meals");
});

test("a meal subscription intent returns to the selected plan after sign-in", () => {
  const planId = "123e4567-e89b-42d3-a456-426614174000";
  expect(afterAuthPath(undefined, undefined, "1", planId)).toBe(
    `/(root)/(tabs)/meals?plan=${planId}&subscribe=1`,
  );
  expect(afterAuthPath(undefined, undefined, ["1"], [planId])).toBe(
    `/(root)/(tabs)/meals?plan=${planId}&subscribe=1`,
  );
  expect(afterAuthPath(undefined, "1", "1", planId)).toBe(
    "/(root)/(tabs)/saved",
  );
  expect(afterAuthPath(undefined, undefined, "1", "not-a-uuid")).toBe(
    "/(root)/(tabs)/meals",
  );
});
