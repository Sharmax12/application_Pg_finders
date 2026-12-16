import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import Profile from "../src/app/(root)/(tabs)/profile";

const mockUser = {
  firstName: "Ada",
  lastName: "Lovelace",
  imageUrl: "",
  emailAddresses: [{ emailAddress: "ada@example.com" }],
  setProfileImage: jest.fn().mockResolvedValue(undefined),
};
const mockSignOut = jest.fn().mockResolvedValue(undefined);
const mockReplace = jest.fn();

jest.mock("@clerk/expo", () => ({
  useUser: () => ({ isLoaded: true, user: mockUser }),
  useAuth: () => ({ signOut: mockSignOut }),
}));

jest.mock("expo-router", () => {
  const React = jest.requireActual("react");
  return {
    useRouter: () => ({ replace: mockReplace }),
    useFocusEffect: (callback: () => (() => void) | undefined) =>
      React.useEffect(() => callback(), [callback]),
  };
});

jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

beforeEach(() => {
  mockUser.setProfileImage.mockClear().mockResolvedValue(undefined);
  mockSignOut.mockClear().mockResolvedValue(undefined);
  mockReplace.mockClear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

it("renders the signed-in user's profile details", async () => {
  const screen = await render(<Profile />);

  expect(screen.getByText("Ada Lovelace")).toBeTruthy();
  expect(screen.getByText("ada@example.com")).toBeTruthy();
});

it("signs out through Clerk", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  const screen = await render(<Profile />);

  fireEvent.press(screen.getByText("Sign out"));
  const confirm = alert.mock.calls[0][2]?.[1].onPress;
  expect(confirm).toBeDefined();
  confirm?.();

  await waitFor(() => {
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(mockReplace).toHaveBeenCalledWith("/");
  });
});
