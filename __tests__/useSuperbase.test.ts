import { act, renderHook } from "@testing-library/react-native";
import { useSuperbase } from "../hooks/useSuperbase";

const mockCreateSupabaseClient = jest.fn(
  (getToken: () => Promise<string | null>) => ({ getToken }),
);
let mockGetToken: () => Promise<string | null>;

jest.mock("@clerk/expo", () => ({
  useAuth: () => ({ getToken: mockGetToken }),
}));
jest.mock("../lib/superbase", () => ({
  createSupabaseClient: (getToken: () => Promise<string | null>) =>
    mockCreateSupabaseClient(getToken),
}));

test("keeps the Supabase client stable while using the latest Clerk token getter", async () => {
  const firstGetToken = jest.fn().mockResolvedValue("first-token");
  mockGetToken = firstGetToken;

  const { result, rerender } = await renderHook(() => useSuperbase());
  const firstClient = result.current;
  const getToken = mockCreateSupabaseClient.mock.calls[0][0];
  await expect(getToken()).resolves.toBe("first-token");

  mockGetToken = jest.fn().mockResolvedValue("latest-token");
  await act(async () => rerender(undefined));

  expect(result.current).toBe(firstClient);
  expect(mockCreateSupabaseClient).toHaveBeenCalledTimes(1);
  await expect(getToken()).resolves.toBe("latest-token");
});
