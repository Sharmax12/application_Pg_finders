import { render } from "@testing-library/react-native";
import PropertyCard from "../components/PropertyCard";
import type { Property } from "../types/types";

jest.mock("@clerk/expo", () => ({
  useAuth: () => ({ userId: "student" }),
}));

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("../hooks/useSavedProperty", () => ({
  useSavedProperty: () => ({
    isSaved: false,
    saveLoading: false,
    toggleSave: async () => {},
  }),
}));

jest.mock("../components/CompareToggle", () => {
  const { Text } = jest.requireActual("react-native");
  return () => <Text>Compare stays</Text>;
});

jest.mock("../components/ListingSummary", () => {
  const { Text } = jest.requireActual("react-native");
  return () => <Text>Listing</Text>;
});

const property = { id: "room-1", title: "Test room" } as Property;

test("comparison control can be hidden without changing the default", async () => {
  const homeCard = await render(
    <PropertyCard property={property} showCompare={false} />,
  );
  expect(homeCard.queryByText("Compare stays")).toBeNull();
  expect(homeCard.getByLabelText("Save property")).toBeTruthy();

  const regularCard = await render(<PropertyCard property={property} />);
  expect(regularCard.getByText("Compare stays")).toBeTruthy();
});
