export const ROOM_TYPES = ["single_room", "shared_room", "private_room", "entire_pg"] as const;
export const PREFERENCES = ["any", "male", "female"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];
export type Preference = (typeof PREFERENCES)[number];
export type OwnerStatus = "draft" | "pending" | "changes_requested" | "approved";
export type OwnerForm = {
  title: string; description: string; address: string; city: string;
  rent: string; deposit: string; room: RoomType; preference: Preference;
  food: boolean | null; acIncluded: boolean | null; nearMetro: boolean | null;
  amenities: string; available: string;
};
export type OwnerSubmission = {
  id: string; owner_clerk_id: string; title: string; description: string;
  address: string; city: string; monthly_rent: number; security_deposit: number | null;
  room_type: RoomType; gender_preference: Preference; food_included: boolean;
  ac_included: boolean | null; near_metro: boolean | null;
  amenities: string; available_from: string | null; status: OwnerStatus;
  review_note: string | null; reviewed_at: string | null; updated_at: string;
};
export const OWNER_COLUMNS = "id,owner_clerk_id,title,description,address,city,monthly_rent,security_deposit,room_type,gender_preference,food_included,ac_included,near_metro,amenities,available_from,status,review_note,reviewed_at,updated_at";
export const blankOwnerForm = (): OwnerForm => ({
  title: "", description: "", address: "", city: "", rent: "", deposit: "",
  room: "private_room", preference: "any", food: null, acIncluded: null,
  nearMetro: null, amenities: "", available: "",
});
export const statusLabel: Record<OwnerStatus, string> = {
  draft: "Draft", pending: "Awaiting review", changes_requested: "Changes requested",
  approved: "Approved for publication",
};
export function formFromSubmission(row: OwnerSubmission): OwnerForm {
  return { title: row.title, description: row.description, address: row.address, city: row.city,
    rent: String(row.monthly_rent), deposit: row.security_deposit === null ? "" : String(row.security_deposit),
    room: row.room_type, preference: row.gender_preference, food: row.food_included,
    acIncluded: row.ac_included, nearMetro: row.near_metro,
    amenities: row.amenities, available: row.available_from ?? "" };
}
function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
function amount(value: string): number | null {
  if (!/^\d+(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const n = Number(value);
  return Number.isFinite(n) && n <= 10000000 ? n : null;
}
export function ownerPayload(form: OwnerForm, status: "draft" | "pending") {
  const title = form.title.trim(), address = form.address.trim(), city = form.city.trim();
  if (title.length < 3 || title.length > 120 || address.length < 3 || address.length > 300 || city.length < 2 || city.length > 100)
    throw new Error("Enter a valid listing name, address and city.");
  const rent = amount(form.rent);
  if (rent === null || rent < 1) throw new Error("Enter a valid monthly rent greater than zero.");
  const deposit = form.deposit.trim() === "" ? null : amount(form.deposit);
  if (form.deposit.trim() !== "" && deposit === null) throw new Error("Enter a valid security deposit, or leave it blank if unknown.");
  if (!ROOM_TYPES.includes(form.room) || !PREFERENCES.includes(form.preference) || typeof form.food !== "boolean")
    throw new Error("Choose room type, resident preference and whether meals are included.");
  if (form.description.length > 2000 || form.amenities.length > 1000) throw new Error("Description or amenities are too long.");
  const available = form.available.trim();
  if (available && !validDate(available)) throw new Error("Use a valid availability date in YYYY-MM-DD format.");
  return { title, address, city, description: form.description.trim(), monthly_rent: rent,
    security_deposit: deposit, room_type: form.room, gender_preference: form.preference,
    food_included: form.food, ac_included: form.acIncluded, near_metro: form.nearMetro,
    amenities: form.amenities.trim(), available_from: available || null, status };
}
