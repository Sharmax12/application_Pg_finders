export type MealPeriod = "lunch" | "dinner" | "both";
export type DietaryType = "veg" | "non_veg" | "mixed" | "vegan";
export type MealBillingCycle = "weekly" | "monthly";

export interface MealOffering {
  id: string;
  provider_name: string;
  title: string;
  description: string;
  service_area: string;
  service_areas: string[];
  meal_period: MealPeriod;
  dietary_type: DietaryType;
  price_per_meal: number;
  meals_per_cycle: number;
  billing_cycle: MealBillingCycle;
  included_items: string[];
  portion_description: string;
  delivery_window: string;
  pause_cutoff_hours: number;
  image_url: string | null;
  created_at: string;
  /** Local development fixture only. Never returned by Supabase. */
  is_demo?: boolean;
}

export type MealSubscriptionStatus =
  | "requested"
  | "accepted"
  | "active"
  | "paused"
  | "ended"
  | "declined";

export interface MealSubscription {
  id: string;
  offering_id: string;
  offering_title_snapshot: string;
  provider_name_snapshot: string;
  service_area_snapshot: string;
  price_per_meal_snapshot: number;
  meals_per_cycle_snapshot: number;
  billing_cycle_snapshot: MealBillingCycle;
  meal_period_snapshot: MealPeriod;
  dietary_type_snapshot: DietaryType;
  included_items_snapshot: string[];
  portion_description_snapshot: string;
  delivery_window_snapshot: string;
  pause_cutoff_hours_snapshot: number;
  start_date: string;
  delivery_address: string;
  status: MealSubscriptionStatus;
  created_at: string;
}

export interface MealSubscriptionEvent {
  id: string;
  subscription_id: string;
  event_type:
    | "pause_requested"
    | "resume_requested"
    | "delivery_issue"
    | "delivery_confirmed";
  service_date: string;
  details: string | null;
  status: "pending" | "acknowledged" | "resolved";
  created_at: string;
}
