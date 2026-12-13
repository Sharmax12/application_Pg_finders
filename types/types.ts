export const PROPERTY_COLUMNS =
  "id,publisher_key,title,description,room_type,monthly_rent,security_deposit,gender_preference,food_included,amenities,ac_included,near_metro,available_from,bedrooms,bathrooms,area_sqft,address,city,latitude,longitude,images,is_featured,is_sold,created_at";

export type PgRoomType =
  | "single_room"
  | "shared_room"
  | "private_room"
  | "entire_pg";

export interface Property {
  id: string;
  publisher_key?: string | null;
  title: string;
  description: string;
  // Legacy sale-schema columns remain in the database during migration.
  price?: number;
  type?: string;
  room_type: PgRoomType | string;
  monthly_rent: number | null;
  security_deposit: number | null;
  gender_preference: "any" | "male" | "female" | string;
  food_included: boolean;
  amenities: string[];
  ac_included?: boolean | null;
  near_metro?: boolean | null;
  available_from: string | null;
  bedrooms: number;
  bathrooms: number;
  area_sqft: number | null;
  address: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  images: string[];
  is_featured: boolean;
  is_sold: boolean;
  created_at: string;
}
