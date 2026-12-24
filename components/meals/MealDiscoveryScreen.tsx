import { useAuth } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSuperbase } from "../../hooks/useSuperbase";
import { COLORS as THEME } from "../../lib/theme";
import type {
  MealOffering,
  MealSubscription,
  MealSubscriptionEvent,
  MealPeriod,
} from "../../types/meals";

const OFFERING_COLUMNS =
  "id,provider_name,title,description,service_area,service_areas,meal_period,dietary_type,price_per_meal,meals_per_cycle,billing_cycle,included_items,portion_description,delivery_window,pause_cutoff_hours,image_url,created_at";
const SUBSCRIPTION_COLUMNS =
  "id,offering_id,offering_title_snapshot,provider_name_snapshot,service_area_snapshot,price_per_meal_snapshot,meals_per_cycle_snapshot,billing_cycle_snapshot,meal_period_snapshot,dietary_type_snapshot,included_items_snapshot,portion_description_snapshot,delivery_window_snapshot,pause_cutoff_hours_snapshot,start_date,delivery_address,status,created_at";
const EVENT_COLUMNS =
  "id,subscription_id,event_type,service_date,details,status,created_at";

const DEMO_OFFERINGS: MealOffering[] = [
  {
    id: "00000000-0000-4000-8000-000000000061",
    provider_name: "Sample neighbourhood kitchen",
    title: "Home-style dinner",
    description: "A rotating vegetarian dinner plan for students.",
    service_area: "Dwarka · preview data",
    service_areas: ["Dwarka", "Sector 3", "Sector 12"],
    meal_period: "dinner",
    dietary_type: "veg",
    price_per_meal: 60,
    meals_per_cycle: 22,
    billing_cycle: "monthly",
    included_items: ["4 rotis", "Dal", "Seasonal sabzi", "Rice"],
    portion_description: "Sample serving specification · confirm with provider",
    delivery_window: "7:30 PM – 9:00 PM",
    pause_cutoff_hours: 12,
    image_url: null,
    created_at: "2026-12-25T00:00:00.000Z",
    is_demo: true,
  },
  {
    id: "00000000-0000-4000-8000-000000000062",
    provider_name: "Sample neighbourhood kitchen",
    title: "Lunch tiffin",
    description: "A straightforward lunch subscription with a rotating menu.",
    service_area: "Dwarka · preview data",
    service_areas: ["Dwarka", "Sector 3", "Sector 12"],
    meal_period: "lunch",
    dietary_type: "veg",
    price_per_meal: 55,
    meals_per_cycle: 22,
    billing_cycle: "monthly",
    included_items: ["4 rotis", "Dal", "Seasonal sabzi", "Rice"],
    portion_description: "Sample serving specification · confirm with provider",
    delivery_window: "12:30 PM – 2:00 PM",
    pause_cutoff_hours: 12,
    image_url: null,
    created_at: "2026-12-25T00:00:00.000Z",
    is_demo: true,
  },
];

function formatRupees(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(Number(value));
}

function indiaDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: "year" | "month" | "day") =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function todayLocal() {
  return indiaDateString();
}

function tomorrowLocal() {
  const [year, month, day] = todayLocal().split("-").map(Number);
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));
  return tomorrow.toISOString().slice(0, 10);
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function periodLabel(period: MealPeriod) {
  if (period === "both") return "Lunch + dinner";
  return period === "lunch" ? "Lunch" : "Dinner";
}

function statusLabel(status: MealSubscription["status"]) {
  switch (status) {
    case "requested":
      return "Awaiting provider";
    case "accepted":
      return "Accepted";
    case "active":
      return "Active";
    case "paused":
      return "Paused";
    case "ended":
      return "Ended";
    case "declined":
      return "Not accepted";
  }
}

function statusColor(status: MealSubscription["status"]) {
  if (status === "active" || status === "accepted") return THEME.primary;
  if (status === "requested") return THEME.accent;
  if (status === "declined") return THEME.danger;
  return THEME.secondary;
}

function PrimaryButton({
  label,
  onPress,
  disabled = false,
  busy = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      className={`min-h-12 items-center justify-center rounded-xl px-4 ${
        disabled || busy ? "bg-secondary/40" : "bg-primary"
      }`}
    >
      {busy ? (
        <ActivityIndicator color={THEME.surface} />
      ) : (
        <Text className="text-sm font-bold text-surface">{label}</Text>
      )}
    </Pressable>
  );
}

function SectionHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View className="mb-3">
      <Text className="text-lg font-bold text-heading">{title}</Text>
      {subtitle ? (
        <Text className="mt-1 text-sm leading-5 text-secondary">{subtitle}</Text>
      ) : null}
    </View>
  );
}

function OfferingCard({
  offering,
  signedIn,
  authLoaded,
  onSubscribe,
}: {
  offering: MealOffering;
  signedIn: boolean;
  authLoaded: boolean;
  onSubscribe: (offering: MealOffering) => void;
}) {
  const cycleTotal =
    Number(offering.price_per_meal) * Number(offering.meals_per_cycle);
  const dietaryLabel =
    offering.dietary_type === "veg"
      ? "Vegetarian"
      : offering.dietary_type === "non_veg"
        ? "Non-vegetarian"
        : offering.dietary_type === "vegan"
          ? "Vegan"
          : "Mixed";

  return (
    <View className="mb-4 overflow-hidden rounded-2xl border border-border bg-surface">
      {offering.image_url ? (
        <Image
          source={{ uri: offering.image_url }}
          contentFit="cover"
          transition={150}
          accessibilityLabel={`Provider photo for ${offering.title}`}
          style={{ width: "100%", height: 156 }}
        />
      ) : (
        <View className="mx-4 mt-4 h-28 items-center justify-center rounded-xl bg-mint">
          <Ionicons name="restaurant-outline" size={30} color={THEME.primary} />
          <Text className="mt-2 text-xs text-secondary">
            Provider meal photo not supplied
          </Text>
        </View>
      )}
      <View className="flex-row items-start justify-between gap-3 p-4">
        <View className="flex-1">
          <View className="mb-2 flex-row flex-wrap items-center gap-2">
            <View className="rounded-full bg-mint px-2.5 py-1">
              <Text className="text-xs font-semibold text-primary">
                {periodLabel(offering.meal_period)}
              </Text>
            </View>
            <Text className="text-xs font-medium text-secondary">
              {dietaryLabel}
            </Text>
            {offering.is_demo ? (
              <View className="rounded-full border border-accent/40 px-2 py-1">
                <Text className="text-[10px] font-semibold text-accent">
                  PREVIEW ONLY
                </Text>
              </View>
            ) : null}
          </View>
          <Text className="text-lg font-bold leading-6 text-heading">
            {offering.title}
          </Text>
          <Text className="mt-1 text-sm text-secondary">
            {offering.provider_name}
          </Text>
          <View className="mt-2 flex-row items-center gap-1">
            <Ionicons name="location-outline" size={14} color={THEME.secondary} />
            <Text className="text-xs text-secondary">
              {offering.service_area}
            </Text>
          </View>
        </View>
        <View className="items-end">
          <Text className="text-2xl font-bold tabular-nums text-heading">
            {formatRupees(Number(offering.price_per_meal))}
          </Text>
          <Text className="text-xs text-secondary">per meal</Text>
        </View>
      </View>

      {offering.description ? (
        <Text className="px-4 pb-3 text-sm leading-5 text-body">
          {offering.description}
        </Text>
      ) : null}

      <View className="mx-4 rounded-xl bg-canvas p-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-semibold text-heading">
            {offering.meals_per_cycle} meals / {offering.billing_cycle}
          </Text>
          <Text className="text-sm font-bold text-heading">
            {formatRupees(cycleTotal)} total
          </Text>
        </View>
        <Text className="mt-1 text-xs leading-5 text-secondary">
          {offering.included_items?.length
            ? offering.included_items.join(" · ")
            : "Meal contents to be confirmed with provider"}
        </Text>
        {offering.portion_description ? (
          <Text className="mt-1 text-xs leading-5 text-secondary">
            Serving: {offering.portion_description}
          </Text>
        ) : null}
      </View>

      <View className="flex-row flex-wrap gap-x-4 gap-y-2 px-4 py-3">
        {offering.delivery_window ? (
          <View className="flex-row items-center gap-1">
            <Ionicons name="time-outline" size={14} color={THEME.secondary} />
            <Text className="text-xs text-secondary">
              {offering.delivery_window}
            </Text>
          </View>
        ) : null}
        <View className="flex-row items-center gap-1">
          <Ionicons name="calendar-outline" size={14} color={THEME.secondary} />
          <Text className="text-xs text-secondary">
            {offering.pause_cutoff_hours}h pause notice
          </Text>
        </View>
      </View>

      <View className="border-t border-border p-4">
        <PrimaryButton
          label={offering.is_demo ? "Preview subscribe" : "Subscribe"}
          onPress={() => onSubscribe(offering)}
          disabled={!authLoaded}
        />
        <Text className="mt-2 text-center text-[11px] leading-4 text-secondary">
          {offering.is_demo
            ? "Sample plan for product review. No order will be placed."
            : signedIn
              ? "Request this plan. Payment is arranged directly with the provider after confirmation."
              : "Browse freely. Sign in only when you want to request this plan."}
        </Text>
      </View>
    </View>
  );
}

function SubscriptionCard({
  subscription,
  events,
  onPause,
  busy,
}: {
  subscription: MealSubscription;
  events: MealSubscriptionEvent[];
  onPause: (subscription: MealSubscription) => void;
  busy: boolean;
}) {
  const nextServiceDate = tomorrowLocal();
  const nextPause = events.find(
    (event) =>
      event.subscription_id === subscription.id &&
      event.event_type === "pause_requested" &&
      event.service_date === nextServiceDate,
  );

  return (
    <View className="mb-3 rounded-2xl border border-border bg-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-base font-bold text-heading">
            {subscription.offering_title_snapshot}
          </Text>
          <Text className="mt-1 text-sm text-secondary">
            {subscription.provider_name_snapshot} · {subscription.service_area_snapshot}
          </Text>
        </View>
        <View
          className="rounded-full px-2.5 py-1"
          style={{ backgroundColor: subscription.status === "declined" ? THEME.dangerSurface : THEME.mint }}
        >
          <Text
            className="text-xs font-semibold"
            style={{ color: statusColor(subscription.status) }}
          >
            {statusLabel(subscription.status)}
          </Text>
        </View>
      </View>
      <View className="mt-3 flex-row items-center justify-between">
        <Text className="text-sm text-secondary">
          {subscription.meals_per_cycle_snapshot} meals / {subscription.billing_cycle_snapshot}
        </Text>
        <Text className="font-semibold text-heading">
          {formatRupees(Number(subscription.price_per_meal_snapshot))} / meal
        </Text>
      </View>
      <View className="mt-3 rounded-xl bg-canvas p-3">
        <Text className="text-xs font-semibold text-heading">
          Saved plan terms
        </Text>
        <Text className="mt-1 text-xs leading-5 text-secondary">
          {periodLabel(subscription.meal_period_snapshot)} · {subscription.dietary_type_snapshot.replace("_", " ")}
        </Text>
        {subscription.included_items_snapshot.length > 0 ? (
          <Text className="mt-1 text-xs leading-5 text-secondary">
            Includes: {subscription.included_items_snapshot.join(" · ")}
          </Text>
        ) : null}
        {subscription.portion_description_snapshot ? (
          <Text className="mt-1 text-xs leading-5 text-secondary">
            Serving: {subscription.portion_description_snapshot}
          </Text>
        ) : null}
        {subscription.delivery_window_snapshot ? (
          <Text className="mt-1 text-xs leading-5 text-secondary">
            Delivery: {subscription.delivery_window_snapshot}
          </Text>
        ) : null}
        <Text className="mt-1 text-xs leading-5 text-secondary">
          Pause notice: {subscription.pause_cutoff_hours_snapshot} hours
        </Text>
      </View>
      <Text className="mt-2 text-xs text-secondary">
        Requested start · {subscription.start_date}
      </Text>
      {subscription.status === "requested" ? (
        <Text className="mt-3 text-sm leading-5 text-secondary">
          Your request is recorded. The provider must confirm availability and
          payment terms before the subscription begins.
        </Text>
      ) : null}
      {nextPause ? (
        <View className="mt-3 rounded-xl bg-accent-wash p-3">
          <Text className="text-sm font-semibold text-accent">
            Pause request for {nextPause.service_date}
          </Text>
          <Text className="mt-1 text-xs leading-4 text-secondary">
            {nextPause.status === "pending"
              ? "Awaiting provider acknowledgement. The meal is not treated as paused until confirmed."
              : nextPause.status === "acknowledged"
                ? "The provider has acknowledged this request."
                : "This request has been reviewed. Contact the provider if you need clarification."}
          </Text>
        </View>
      ) : null}
      {(subscription.status === "active" || subscription.status === "accepted") &&
      !nextPause ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={() => onPause(subscription)}
          className="mt-4 min-h-12 flex-row items-center justify-center gap-2 rounded-xl border border-border px-3"
        >
          {busy ? (
            <ActivityIndicator color={THEME.primary} />
          ) : (
            <>
              <Ionicons name="pause-circle-outline" size={18} color={THEME.primary} />
              <Text className="text-sm font-semibold text-primary">
                Request pause for next meal
              </Text>
            </>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

export default function MealDiscoveryScreen() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{
    plan?: string | string[];
    subscribe?: string | string[];
  }>();
  const supabase = useSuperbase();

  const routePlan = Array.isArray(params.plan) ? params.plan[0] : params.plan;
  const routeSubscribe = Array.isArray(params.subscribe)
    ? params.subscribe[0]
    : params.subscribe;

  const [offerings, setOfferings] = useState<MealOffering[]>([]);
  const [subscriptions, setSubscriptions] = useState<MealSubscription[]>([]);
  const [events, setEvents] = useState<MealSubscriptionEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [period, setPeriod] = useState<"all" | "lunch" | "dinner">("all");
  const [areaQuery, setAreaQuery] = useState("Dwarka");
  const [selectedOfferingId, setSelectedOfferingId] = useState<string | null>(() =>
    routeSubscribe === "1" && routePlan ? routePlan : null,
  );
  const [startDate, setStartDate] = useState(todayLocal());
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [instructions, setInstructions] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [pausingId, setPausingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let current = true;

      const load = async () => {
        // refreshKey is an intentional nonce: incrementing it refetches the
        // current customer's subscriptions after a successful mutation.
        void refreshKey;
        setLoading(true);
        setLoadError(null);

        try {
          const offerResult = await supabase
            .from("meal_offerings")
            .select(OFFERING_COLUMNS)
            .eq("is_active", true)
            .order("created_at", { ascending: false });

          if (offerResult.error) throw offerResult.error;

          const liveOfferings = (offerResult.data ?? []) as MealOffering[];
          if (!current) return;

          if (liveOfferings.length > 0) {
            setOfferings(liveOfferings);
          } else {
            setOfferings(__DEV__ ? DEMO_OFFERINGS : []);
          }

          if (!userId) {
            setSubscriptions([]);
            setEvents([]);
            return;
          }

          const requestResult = await supabase
            .from("meal_subscription_requests")
            .select(SUBSCRIPTION_COLUMNS)
            .order("created_at", { ascending: false });

          if (requestResult.error) throw requestResult.error;
          const customerSubscriptions =
            (requestResult.data ?? []) as MealSubscription[];
          if (!current) return;
          setSubscriptions(customerSubscriptions);

          if (customerSubscriptions.length > 0) {
            const eventResult = await supabase
              .from("meal_subscription_events")
              .select(EVENT_COLUMNS)
              .order("created_at", { ascending: false });

            if (eventResult.error) throw eventResult.error;
            if (!current) return;
            setEvents((eventResult.data ?? []) as MealSubscriptionEvent[]);
          } else {
            setEvents([]);
          }
        } catch (error) {
          console.error("Could not load MealPass:", error);
          if (current) {
            setLoadError(
              "Meal plans could not be loaded. Check your connection or try again later.",
            );
            setOfferings([]);
          }
        } finally {
          if (current) setLoading(false);
        }
      };

      void load();
      return () => {
        current = false;
      };
    }, [refreshKey, supabase, userId]),
  );

  const filteredOfferings = useMemo(() => {
    const query = areaQuery.trim().toLowerCase();
    return offerings.filter((offering) => {
      const periodMatch =
        period === "all" ||
        offering.meal_period === period ||
        offering.meal_period === "both";
      const areaText = [
        offering.service_area,
        ...(offering.service_areas ?? []),
        offering.provider_name,
        offering.title,
      ]
        .join(" ")
        .toLowerCase();
      return periodMatch && (!query || areaText.includes(query));
    });
  }, [areaQuery, offerings, period]);

  const selectedOffering = offerings.find(
    (offering) => offering.id === selectedOfferingId,
  );

  const handleSubscribe = useCallback(
    (offering: MealOffering) => {
      setFormError(null);
      setNotice(null);
      if (offering.is_demo) {
        setStartDate(todayLocal());
        setSelectedOfferingId(offering.id);
        return;
      }
      if (!isSignedIn) {
        router.push({
          pathname: "/sign-in",
          params: { returnMeals: "1", mealPlan: offering.id },
        });
        return;
      }
      setStartDate(todayLocal());
      setSelectedOfferingId(offering.id);
    },
    [isSignedIn, router],
  );

  const submitSubscription = async () => {
    if (!selectedOffering) return;
    setFormError(null);
    setNotice(null);

    if (selectedOffering.is_demo) {
      setNotice(
        "This is preview data. No subscription request or payment was created.",
      );
      return;
    }

    if (!isValidDate(startDate) || startDate < todayLocal()) {
      setFormError("Enter a valid start date that is today or later.");
      return;
    }
    if (deliveryAddress.trim().length < 8) {
      setFormError("Enter a complete delivery address.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.rpc("request_meal_subscription", {
        p_offering_id: selectedOffering.id,
        p_start_date: startDate,
        p_delivery_address: deliveryAddress.trim(),
        p_instructions: instructions.trim() || null,
      });
      if (error) throw error;

      setSelectedOfferingId(null);
      setDeliveryAddress("");
      setInstructions("");
      setNotice(
        "Your request is recorded in Habirove. It is not a confirmed subscription; the team must coordinate provider availability and payment terms before you pay.",
      );
      setRefreshKey((value) => value + 1);
    } catch (error) {
      console.error("Could not submit meal subscription request:", error);
      setFormError(
        error instanceof Error
          ? error.message
          : "Your request could not be sent. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const requestPause = async (subscription: MealSubscription) => {
    setPausingId(subscription.id);
    setNotice(null);
    try {
      const { error } = await supabase.rpc("request_meal_subscription_event", {
        p_subscription_id: subscription.id,
        p_event_type: "pause_requested",
        p_service_date: tomorrowLocal(),
        p_details: null,
      });
      if (error) throw error;
      setNotice(
        "Pause request sent. It will take effect only after the provider acknowledges it.",
      );
      setRefreshKey((value) => value + 1);
    } catch (error) {
      console.error("Could not request a meal pause:", error);
      setNotice(
        error instanceof Error
          ? error.message
          : "Your pause request could not be sent. Please try again.",
      );
    } finally {
      setPausingId(null);
    }
  };

  const periods = [
    { label: "All meals", value: "all" },
    { label: "Lunch", value: "lunch" },
    { label: "Dinner", value: "dinner" },
  ] as const;

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 36 }}
        >
          <View className="bg-primary px-5 pb-6 pt-3">
            <View className="mx-auto w-full max-w-[640px]">
              <View className="mb-5 flex-row items-center justify-between">
                <View>
                  <Text className="text-xl font-bold text-surface">Habirove</Text>
                  <Text className="mt-0.5 text-xs text-on-primary">
                    Your everyday living network
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    router.push(
                      isSignedIn
                        ? "/(root)/(tabs)/profile"
                        : "/sign-in",
                    )
                  }
                  className="min-h-11 justify-center rounded-xl border border-on-primary/50 px-4"
                >
                  <Text className="text-sm font-semibold text-surface">
                    {isSignedIn ? "Account" : "Sign in"}
                  </Text>
                </Pressable>
              </View>
              <Text className="text-3xl font-bold leading-9 text-surface">
                Meals, without the back-and-forth.
              </Text>
              <Text className="mt-2 max-w-[520px] text-sm leading-5 text-on-primary">
                Compare local meal plans, see the price per meal and manage
                your subscription in one place.
              </Text>
              <View className="mt-4 flex-row items-center gap-2">
                <Ionicons name="location-outline" size={15} color={THEME.onPrimary} />
                <Text className="text-sm font-semibold text-surface">
                  Dwarka, Delhi
                </Text>
                <Text className="text-xs text-on-primary">
                  · Local pilot area
                </Text>
              </View>
            </View>
          </View>

          <View className="mx-auto w-full max-w-[640px] px-5 pt-6">
            {isSignedIn ? (
              <View className="mb-6 rounded-2xl border border-border bg-surface p-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-1">
                    <Text className="text-base font-bold text-heading">
                      Your MealPass
                    </Text>
                    <Text className="mt-1 text-sm leading-5 text-secondary">
                      Requests, subscriptions and pause history stay here.
                    </Text>
                  </View>
                  <Ionicons name="receipt-outline" size={25} color={THEME.primary} />
                </View>
                {subscriptions.length > 0 ? (
                  <View className="mt-4">
                    {subscriptions.map((subscription) => (
                      <SubscriptionCard
                        key={subscription.id}
                        subscription={subscription}
                        events={events}
                        onPause={requestPause}
                        busy={pausingId === subscription.id}
                      />
                    ))}
                  </View>
                ) : (
                  <Text className="mt-3 text-sm text-secondary">
                    You do not have a meal subscription yet. Choose a plan below
                    to send your first request.
                  </Text>
                )}
              </View>
            ) : (
              <View className="mb-6 flex-row items-start gap-3 rounded-2xl border border-border bg-surface p-4">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-mint">
                  <Ionicons name="calendar-clear-outline" size={22} color={THEME.primary} />
                </View>
                <View className="flex-1">
                  <Text className="font-semibold text-heading">
                    Browse first. Sign in when you subscribe.
                  </Text>
                  <Text className="mt-1 text-sm leading-5 text-secondary">
                    Prices, meal details and service areas are public. Your
                    subscription requests and meal records are private to your
                    account.
                  </Text>
                </View>
              </View>
            )}

            {notice ? (
              <View
                accessibilityLiveRegion="polite"
                className="mb-4 rounded-xl border border-border bg-mint p-3"
              >
                <Text className="text-sm leading-5 text-primary">{notice}</Text>
              </View>
            ) : null}

            {selectedOffering ? (
              <View className="mb-6 rounded-2xl border border-border bg-surface p-4">
                <View className="mb-3 flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-lg font-bold text-heading">
                      {selectedOffering.is_demo
                        ? "Preview the subscribe flow"
                        : "Request this meal plan"}
                    </Text>
                    <Text className="mt-1 text-sm leading-5 text-secondary">
                      {selectedOffering.title} · {selectedOffering.provider_name}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close subscription form"
                    onPress={() => setSelectedOfferingId(null)}
                    className="h-10 w-10 items-center justify-center rounded-full bg-canvas"
                  >
                    <Ionicons name="close" size={20} color={THEME.heading} />
                  </Pressable>
                </View>

                <Text className="mb-3 text-sm font-semibold text-primary">
                  {formatRupees(Number(selectedOffering.price_per_meal))} per meal
                  {" · "}
                  {selectedOffering.meals_per_cycle} meals / {selectedOffering.billing_cycle}
                </Text>

                <Text className="mb-1 text-sm font-semibold text-heading">
                  Preferred start date
                </Text>
                <TextInput
                  accessibilityLabel="Preferred start date in YYYY-MM-DD format"
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={THEME.secondary}
                  autoCapitalize="none"
                  className="mb-3 min-h-12 rounded-xl border border-border bg-canvas px-3 text-base text-heading"
                />

                <Text className="mb-1 text-sm font-semibold text-heading">
                  Delivery address
                </Text>
                <TextInput
                  accessibilityLabel="Meal delivery address"
                  value={deliveryAddress}
                  onChangeText={setDeliveryAddress}
                  placeholder="House, street, sector and landmark"
                  placeholderTextColor={THEME.secondary}
                  multiline
                  textAlignVertical="top"
                  className="mb-3 min-h-20 rounded-xl border border-border bg-canvas px-3 py-3 text-base text-heading"
                />

                <Text className="mb-1 text-sm font-semibold text-heading">
                  Delivery instructions (optional)
                </Text>
                <TextInput
                  accessibilityLabel="Optional delivery instructions"
                  value={instructions}
                  onChangeText={setInstructions}
                  placeholder="Gate, floor or drop-off instructions"
                  placeholderTextColor={THEME.secondary}
                  multiline
                  textAlignVertical="top"
                  className="mb-3 min-h-16 rounded-xl border border-border bg-canvas px-3 py-3 text-base text-heading"
                />

                {formError ? (
                  <Text accessibilityLiveRegion="polite" className="mb-3 text-sm text-danger">
                    {formError}
                  </Text>
                ) : null}

                <PrimaryButton
                  label={selectedOffering.is_demo ? "Preview request" : "Record subscription request"}
                  onPress={() => void submitSubscription()}
                  busy={submitting}
                  disabled={!isLoaded}
                />
                <Text className="mt-2 text-xs leading-4 text-secondary">
                  {selectedOffering.is_demo
                    ? "Preview only. This sample plan is not a real provider and will not accept orders or payments."
                    : "No payment is collected by Habirove. The provider must confirm availability and terms before you pay."}
                </Text>
              </View>
            ) : null}

            <View className="mb-4">
              <SectionHeading
                title="Meal plans around Dwarka"
                subtitle="Compare the declared price, meal contents and delivery terms before subscribing."
              />
              <TextInput
                accessibilityLabel="Filter plans by area or provider"
                value={areaQuery}
                onChangeText={setAreaQuery}
                placeholder="Filter by sector or provider"
                placeholderTextColor={THEME.secondary}
                className="min-h-12 rounded-xl border border-border bg-surface px-4 text-base text-heading"
                returnKeyType="search"
              />
              <View className="mt-3 flex-row gap-2">
                {periods.map((item) => {
                  const selected = period === item.value;
                  return (
                    <Pressable
                      key={item.value}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => setPeriod(item.value)}
                      className={`min-h-10 justify-center rounded-full border px-4 ${
                        selected ? "border-primary bg-mint" : "border-border bg-surface"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          selected ? "text-primary" : "text-secondary"
                        }`}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {loading ? (
              <View className="rounded-2xl border border-border bg-surface p-6">
                <ActivityIndicator color={THEME.primary} />
                <Text className="mt-3 text-center text-sm text-secondary">
                  Loading meal plans…
                </Text>
              </View>
            ) : loadError ? (
              <View className="rounded-2xl border border-danger-border bg-danger-surface p-4">
                <Text className="font-semibold text-danger">
                  Meal plans are unavailable
                </Text>
                <Text className="mt-1 text-sm leading-5 text-body">
                  {loadError}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setRefreshKey((value) => value + 1)}
                  className="mt-3 min-h-12 justify-center self-start rounded-xl bg-primary px-4"
                >
                  <Text className="font-semibold text-surface">Try again</Text>
                </Pressable>
              </View>
            ) : filteredOfferings.length > 0 ? (
              <>
                <Text className="mb-3 text-xs text-secondary">
                  {filteredOfferings.length} plan{filteredOfferings.length === 1 ? "" : "s"} shown ·
                  Prices and contents are provider-reported.
                </Text>
                {filteredOfferings.map((offering) => (
                  <OfferingCard
                    key={offering.id}
                    offering={offering}
                    signedIn={Boolean(isSignedIn)}
                    authLoaded={isLoaded}
                    onSubscribe={handleSubscribe}
                  />
                ))}
              </>
            ) : (
              <View className="items-center rounded-2xl border border-border bg-surface px-5 py-8">
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-mint">
                  <Ionicons name="restaurant-outline" size={28} color={THEME.primary} />
                </View>
                <Text className="mt-4 text-center text-lg font-bold text-heading">
                  No meal plans in this area yet
                </Text>
                <Text className="mt-2 max-w-sm text-center text-sm leading-5 text-secondary">
                  We&apos;re onboarding neighbourhood kitchens around Dwarka. Live
                  plans will appear here after their service details are added.
                </Text>
                <Text className="mt-3 text-center text-xs leading-4 text-secondary">
                  Have a tiffin provider in mind? Share their details with the
                  Habirove team from Help & Support in your account.
                </Text>
              </View>
            )}

            <View className="mt-5 rounded-xl bg-accent-wash p-4">
              <Text className="text-sm font-semibold text-heading">
                A clearer meal subscription
              </Text>
              <Text className="mt-1 text-sm leading-5 text-body">
                Habirove records the plan, pause requests and delivery updates.
                Provider-reported delivery is kept distinct from customer
                confirmation. We do not guarantee food quality or delivery.
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
