import { fireEvent, render } from "@testing-library/react-native";
import WelcomeScreen from "../src/app/index";
import PropertyDetailScreen from "../src/app/(root)/property/[id]";
import { afterAuthPath, rememberSave, hasSaveIntent, clearSaveIntent } from "../lib/saveIntent";
import { useFilterStore } from "../store/filterStore";

const mockPush = jest.fn();
const mockBrowser = jest.fn().mockResolvedValue({});
const mockRead = jest.fn();
const mockEnsure = jest.fn().mockResolvedValue(true);
let mockUser: string | null = null;
let mockResume = "";
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), canGoBack: () => false }),
  useLocalSearchParams: () => ({ id: "room-7", resumeSave: mockResume }),
  Redirect: () => null,
}));
jest.mock("@clerk/expo", () => ({ useAuth: () => ({ isLoaded: true, isSignedIn: !!mockUser, userId: mockUser }) }));
jest.mock("expo-web-browser", () => ({ openBrowserAsync: (...args: unknown[]) => mockBrowser(...args) }));
jest.mock("expo-secure-store", () => ({
  getItemAsync: async () => null, setItemAsync: async () => {}, deleteItemAsync: async () => {},
}));
jest.mock("../hooks/useSuperbase", () => ({ useSuperbase: () => ({}) }));
jest.mock("../hooks/useSavedProperty", () => ({ useSavedProperty: () => ({ ensureSaved: mockEnsure, isSaved: false, saveLoading: false }) }));
jest.mock("../lib/superbase", () => ({
  supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: mockRead }) }) }) },
}));
jest.mock("../components/ImageViewer", () => () => null);
jest.mock("react-native-webview", () => ({ WebView: () => null }));

const room = { id: "room-7", title: "Test room", address: "Dwarka", city: "Delhi", room_type: "shared_room", monthly_rent: 8000, security_deposit: null, food_included: null, images: [] };
beforeEach(async () => {
  jest.clearAllMocks(); mockUser = null; mockResume = "";
  await clearSaveIntent(); useFilterStore.getState().resetFilters();
});
test("a guest can use an NSUT locality shortcut without signing in", async () => {
  useFilterStore.getState().setMaxPrice(6000);
  const screen = await render(<WelcomeScreen />);
  await fireEvent.press(screen.getByLabelText("Find PGs in Kakrola"));
  expect(mockPush).toHaveBeenCalledWith("/(root)/(tabs)/search");
  expect(useFilterStore.getState()).toMatchObject({ search: "Kakrola", maxPrice: null });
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
test("a shared link cannot create a save action, and return routes stay inside the app", async () => {
  mockUser = "student"; mockResume = "1";
  await rememberSave("other-room");
  mockRead.mockResolvedValueOnce({ data: room });
  const screen = await render(<PropertyDetailScreen />);
  await screen.findByText("Test room");
  expect(mockEnsure).not.toHaveBeenCalled();
  expect(afterAuthPath("//other.example")).toBe("/");
  expect(afterAuthPath("room-7")).toBe("/property/room-7?resumeSave=1");
});

test("dinner interest keeps the public room reference and does not create a plan", async () => {
  mockRead.mockResolvedValueOnce({ data: { ...room, food_included: true } });
  const screen = await render(<PropertyDetailScreen />);
  await fireEvent.press(await screen.findByText("Request tiffin updates for this PG"));
  expect(mockBrowser).toHaveBeenCalledWith("https://www.habirove.com/enquire/?kind=tiffin&listing=room-7", expect.anything());
  expect(screen.getByText(/Check which nights/)).toBeTruthy();
});
