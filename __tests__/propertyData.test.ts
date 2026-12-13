import { queryProperties } from "../lib/propertyData";
import { PROPERTY_COLUMNS } from "../types/types";

afterEach(() => {
  jest.restoreAllMocks();
});

test("retries listing reads without publisher_key only when that column is missing", async () => {
  const rows = [{ id: "room-1" }];
  const query = jest
    .fn()
    .mockResolvedValueOnce({
      data: null,
      error: {
        code: "42703",
        message: "column properties.publisher_key does not exist",
      },
    })
    .mockResolvedValueOnce({ data: rows, error: null });
  jest.spyOn(console, "warn").mockImplementation(() => {});

  await expect(queryProperties<typeof rows>(query)).resolves.toEqual({
    data: rows,
    error: null,
  });
  expect(query).toHaveBeenNthCalledWith(1, PROPERTY_COLUMNS);
  expect(query).toHaveBeenNthCalledWith(
    2,
    PROPERTY_COLUMNS.replace("publisher_key,", ""),
  );
});

test("does not retry unrelated listing query errors", async () => {
  const error = { code: "42501", message: "permission denied" };
  const query = jest.fn().mockResolvedValue({ data: null, error });

  await expect(queryProperties<unknown[]>(query)).resolves.toEqual({
    data: null,
    error,
  });
  expect(query).toHaveBeenCalledTimes(1);
});
