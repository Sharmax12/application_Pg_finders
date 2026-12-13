import { Alert } from "react-native";
import { render, fireEvent, waitFor, act } from "@testing-library/react-native";
import {
  campuses,
  delhiAreas,
  termsFor,
  queryFor,
  isDelhiCity,
  cityFilter,
  cityNames,
} from "../lib/delhi";
import {
  fetchCampusInventory,
  sortCampusesByInventory,
} from "../lib/campusInventory";
import { newQuote, quoteSummary } from "../lib/localBudget";
import { hidden, changeHidden, useHidden } from "../store/hiddenListings";
import DelhiPicker from "../components/DelhiPicker";
import QuoteTool from "../components/QuoteTool";
import AccountDeletion from "../components/AccountDeletion";
import ListingActions from "../components/ListingActions";
import type { Property } from "../types/types";

const mockRpc = jest.fn();
jest.mock("../hooks/useSuperbase", () => ({
  useSuperbase: () => ({ rpc: mockRpc }),
}));
jest.mock("../lib/superbase", () => ({
  supabase: { rpc: (...args: unknown[]) => mockRpc(...args) },
}));
jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));
jest.mock("expo-secure-store", () => ({
  getItemAsync: async () => null,
  setItemAsync: async () => {},
}));
afterEach(() => {
  jest.restoreAllMocks();
  mockRpc.mockReset();
});
test("city scope and campus expansion do not combine the three NSUT campuses", () => {
  expect(delhiAreas).toHaveLength(7);
  expect(campuses).toHaveLength(10);
  expect(termsFor("  NSUT  ")).toContain("Kakrola");
  expect(termsFor("nsut east campus")).toContain("Geeta Colony");
  expect(termsFor("NSUT West")).not.toContain("Dwarka");
  expect(termsFor("Mukherji Nagar")).toContain("Mukherjee Nagar");
  expect(isDelhiCity("new Delhi")).toBe(true);
  expect(isDelhiCity("Noida")).toBe(false);
  expect(cityFilter).toContain('city.ilike."Delhi"');
  expect(queryFor("JMI")).toContain("Jamia Nagar");
});
test("campus tiles use the same area terms as Search and refresh counts together", async () => {
  const listings = [
    { id: "dwarka", title: "Dwarka PG", address: "Kakrola", city: "Delhi", is_sold: false, monthly_rent: 8000 },
    { id: "east", title: "NSUT East PG", address: "Geeta Colony", city: "Delhi", is_sold: false, monthly_rent: 9000 },
    { id: "old", title: "Dwarka old room", address: "Dwarka", city: "Delhi", is_sold: true, monthly_rent: 7000 },
    { id: "no-rent", title: "Dwarka room", address: "Dwarka", city: "Delhi", is_sold: false, monthly_rent: null },
  ];
  const countForAreas = (areas: string[]) =>
    new Set(
      listings
        .filter(
          (listing) =>
            !listing.is_sold &&
            listing.monthly_rent !== null &&
            cityNames.some((city) => city.toLowerCase() === listing.city.toLowerCase()) &&
            areas.some((area) =>
              `${listing.title} ${listing.address}`
                .toLowerCase()
                .includes(area.toLowerCase()),
            ),
        )
        .map((listing) => listing.id),
    ).size;
  mockRpc.mockImplementationOnce(
    (_name: string, args: { p_campuses: { name: string; areas: string[] }[] }) =>
      Promise.resolve({
        data: args.p_campuses.map(({ name, areas }) => ({
          campus_name: name,
          listing_count: countForAreas(areas),
        })),
        error: null,
      }),
  );
  const inventory = await fetchCampusInventory();
  expect(mockRpc).toHaveBeenCalledWith("campus_listing_counts", {
    p_campuses: campuses.map(({ name, areas }) => ({ name, areas })),
    p_cities: cityNames,
  });
  for (const campus of campuses) {
    const terms = termsFor(campus.name);
    const tile = inventory.find((item) => item.name === campus.name);
    expect(terms).toEqual(campus.areas);
    expect(tile?.count).toBe(countForAreas(terms));
    const searchExpression = queryFor(campus.name);
    for (const term of terms) {
      expect(searchExpression).toContain(`%${term}%`);
    }
  }
  expect(sortCampusesByInventory(inventory)[0].count).toBeGreaterThanOrEqual(
    sortCampusesByInventory(inventory)[1].count,
  );
});
test("switch between a neighbourhood and a campus", async () => {
  const onChoose = jest.fn();
  const screen = await render(
    <DelhiPicker
      onChoose={onChoose}
      inventory={null}
      loading={false}
      error={null}
      retry={jest.fn()}
    />,
  );
  expect(screen.getByText("Campuses")).toBeTruthy();
  await fireEvent.press(screen.getByText("Browse areas"));
  await fireEvent.press(screen.getByText("East"));
  await fireEvent.press(screen.getByLabelText("Find PGs in Shahdara"));
  await fireEvent.press(screen.getByText("Browse campuses"));
  await fireEvent.press(screen.getByText("See all 10 campuses"));
  await fireEvent.press(screen.getByLabelText(/^Search DU South/));
  expect(onChoose.mock.calls).toEqual([["Shahdara"], ["DU South"]]);
});
test("missing charge and unknown deposit remain distinct from zero", () => {
  const q = {
    ...newQuote(),
    rent: "6500",
    food: "2400",
    electricity: "0",
    laundry: "0",
    other: "0",
  };
  expect(quoteSummary(q).costs).toMatchObject({
    monthly: 8900,
    firstMonth: null,
  });
  expect(quoteSummary({ ...q, deposit: "0" }).costs.firstMonth).toBe(8900);
  expect(quoteSummary({ ...q, food: "" }).costs.monthly).toBeNull();
  expect(quoteSummary({ ...q, electricity: "-2" }).errors).toEqual([
    "electricity",
  ]);
});
test("two guest quotes keep their separate values across selection changes", async () => {
  const view = await render(<QuoteTool />);
  await fireEvent.changeText(
    view.getByLabelText("Room A Monthly rent"),
    "8000",
  );
  await fireEvent.press(view.getByRole("button", { name: "Room B" }));
  await fireEvent.changeText(
    view.getByLabelText("Room B Monthly rent"),
    "6500",
  );
  expect(view.getByText("₹8,000 so far monthly")).toBeTruthy();
  expect(view.getByText("₹6,500 so far monthly")).toBeTruthy();
});
test("publisher blocking covers other rooms and respects device reset", async () => {
  await changeHidden({ id: "a", publisher_key: "owner-group" });
  expect(
    hidden(
      { id: "b", publisher_key: "owner-group" },
      useHidden.getState().keys,
    ),
  ).toBe(true);
  expect(hidden({ id: "c" }, useHidden.getState().keys)).toBe(false);
  await changeHidden();
  expect(useHidden.getState().keys).toHaveLength(0);
});
test("deletion requires confirmation and uses the signed request identity, not a client ID", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  mockRpc.mockResolvedValue({ data: "receipt-a", error: null });
  const v = await render(<AccountDeletion />);
  await fireEvent.press(v.getByText("Delete account"));
  await fireEvent.press(v.getByText("Request permanent deletion"));
  expect(mockRpc).not.toHaveBeenCalled();
  const confirm = alert.mock.calls[0][2]?.[1].onPress;
  await waitFor(() => expect(confirm).toBeDefined());
  await act(async () => {
    confirm?.();
  });
  expect(mockRpc).toHaveBeenCalledWith("request_account_deletion");
  expect(await v.findByText(/Deletion is pending/)).toBeTruthy();
});
test("report failures never display a receipt and the same reason can retry", async () => {
  mockRpc
    .mockResolvedValueOnce({ error: {} })
    .mockResolvedValueOnce({ data: "abc000001", error: null });
  const v = await render(
    <ListingActions property={{ id: "room-1" } as Property} />,
  );
  await fireEvent.press(v.getByText("Report listing or publisher"));
  await fireEvent.press(v.getByText("Room unavailable"));
  expect(await v.findByText(/Report unconfirmed/)).toBeTruthy();
  await fireEvent.press(v.getByText("Room unavailable"));
  expect(await v.findByText(/Report received/)).toBeTruthy();
});

import OwnerAgreement from "../components/OwnerAgreement";
test("owner terms open inline and are never preselected", async () => {
  const accept = jest.fn();
  const v = await render(<OwnerAgreement agreed={false} accept={accept} />);
  await fireEvent.press(v.getByText("Read Terms of Use"));
  expect(v.getByText("4. Acceptable use")).toBeTruthy();
  expect(accept).not.toHaveBeenCalled();
  await fireEvent.press(v.getByRole("checkbox"));
  expect(accept).toHaveBeenCalledWith(true);
});
