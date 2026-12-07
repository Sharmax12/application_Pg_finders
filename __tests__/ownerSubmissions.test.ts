import { blankOwnerForm, ownerPayload } from "../lib/ownerSubmissions";
const valid = () => ({ ...blankOwnerForm(), title: "Cedar PG", address: "Dwarka Sector 3", city: "Delhi", rent: "8000", food: true });
test("unknown deposit stays null; zero remains zero", () => {
  expect(ownerPayload(valid(), "draft").security_deposit).toBeNull();
  expect(ownerPayload({ ...valid(), deposit: "0" }, "pending").security_deposit).toBe(0);
});
test("rejects invalid amounts and dates", () => {
  for (const rent of ["0","-1","1e4","NaN","10000001"]) expect(() => ownerPayload({ ...valid(), rent }, "draft")).toThrow();
  expect(() => ownerPayload({ ...valid(), available: "2026-02-30" }, "pending")).toThrow();
  expect(() => ownerPayload({ ...valid(), food: null }, "pending")).toThrow();
});
test("payload excludes identity and moderation metadata", () => {
  const result = ownerPayload(valid(), "pending");
  expect(result.status).toBe("pending");
  expect(result).not.toHaveProperty("owner_clerk_id");
  expect(result).not.toHaveProperty("review_note");
});
