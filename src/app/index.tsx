import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Image,
  ScrollView,
  type ScrollViewInstance,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import DelhiPicker from "../../components/DelhiPicker";
import PropertyCard from "../../components/PropertyCard";
import { cityFilter } from "../../lib/delhi";
import { openEnquiry, openSafetyChecklist } from "../../lib/housingLinks";
import { queryProperties } from "../../lib/propertyData";
import { ACTIVE_RENTAL_RELATION } from "../../lib/activeRentals";
import { supabase } from "../../lib/superbase";
import { useCampusInventory } from "../../hooks/useCampusInventory";
import { useFilterStore } from "../../store/filterStore";
import type { Property } from "../../types/types";

/* -------------------------------------------------------------------------- */
/*  Design tokens                                                              */
/*  forest #173D32 · paper #FBF9F4 · card #FFFDF8 · ink #162D26 · ochre #B8893A */
/* -------------------------------------------------------------------------- */

const COLUMN = { maxWidth: 600, width: "100%", alignSelf: "center" } as const;
const GUTTER = 20;

const QUICK_AREAS = ["NSUT Dwarka", "Dwarka", "Kakrola"];

const SAFETY_CHECKS = [
  "Address and renter’s authority",
  "All charges",
  "Agreement",
  "Exits and locks",
  "Emergency contacts",
];

/* Illustrative numbers for the cost explainer. Clearly labelled as an example. */
const COST_PARTS = [
  { key: "rent", label: "Rent", color: "#173D32" },
  { key: "meals", label: "Meals", color: "#B8893A" },
  { key: "bills", label: "Bills", color: "#7FA08F" },
  { key: "travel", label: "Travel", color: "#D9C99C" },
] as const;

type ExampleRoom = {
  name: string;
  note: string;
  rent: number;
  meals: number;
  bills: number;
  travel: number;
};

const EXAMPLE_ROOMS: ExampleRoom[] = [
  {
    name: "Room A",
    note: "Meals and bills included in rent",
    rent: 8000,
    meals: 0,
    bills: 0,
    travel: 500,
  },
  {
    name: "Room B",
    note: "Meals, bills and commute are extra",
    rent: 6500,
    meals: 3200,
    bills: 900,
    travel: 1400,
  },
];

const totalOf = (r: ExampleRoom) => r.rent + r.meals + r.bills + r.travel;
const inr = (n: number) =>
  "₹" + n.toString().replace(/\B(?=(\d{2})*\d{3}$)/g, ",");

const MAX_TOTAL = Math.max(...EXAMPLE_ROOMS.map(totalOf));
const LOW_RENT_ROOM = [...EXAMPLE_ROOMS].sort((a, b) => a.rent - b.rent)[0];
const LOW_TOTAL_ROOM = [...EXAMPLE_ROOMS].sort(
  (a, b) => totalOf(a) - totalOf(b),
)[0];
const COST_GAP = totalOf(LOW_RENT_ROOM) - totalOf(LOW_TOTAL_ROOM);

const TABS = [
  { label: "Home", icon: "home-outline", activeIcon: "home" },
  {
    label: "Search",
    icon: "search-outline",
    activeIcon: "search",
    path: "/(root)/(tabs)/search",
  },
  {
    label: "Compare",
    icon: "swap-horizontal-outline",
    activeIcon: "swap-horizontal",
    path: "/budget",
  },
  {
    label: "Saved",
    icon: "heart-outline",
    activeIcon: "heart",
    path: "/(root)/(tabs)/saved",
  },
  {
    label: "Account",
    icon: "person-outline",
    activeIcon: "person",
    path: "/sign-in",
  },
] as const;

/* -------------------------------------------------------------------------- */
/*  Small pieces                                                               */
/* -------------------------------------------------------------------------- */

function ListingSkeleton({
  width,
  reduceMotion,
}: {
  width: number;
  reduceMotion: boolean;
}) {
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.5,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  return (
    <Animated.View style={{ width, opacity: pulse }}>
      <View className="overflow-hidden rounded-2xl border border-[#E3DFD2] bg-[#FFFDF8]">
        <View className="h-40 bg-[#EAE5D7]" />
        <View className="gap-2 p-4">
          <View className="h-4 w-3/4 rounded bg-[#EAE5D7]" />
          <View className="h-3 w-1/2 rounded bg-[#EAE5D7]" />
          <View className="mt-1 h-5 w-1/3 rounded bg-[#EAE5D7]" />
        </View>
      </View>
    </Animated.View>
  );
}

function CostRow({ room }: { room: ExampleRoom }) {
  const total = totalOf(room);
  const summary = `${room.name}: rent ${inr(room.rent)}, meals ${inr(
    room.meals,
  )}, bills ${inr(room.bills)}, travel ${inr(room.travel)}. Total ${inr(
    total,
  )} a month.`;

  return (
    <View accessible accessibilityLabel={summary} className="mt-4">
      <View className="mb-2 flex-row items-end justify-between">
        <View className="flex-1 pr-3">
          <Text className="text-base font-bold text-[#162D26]">
            {room.name}
          </Text>
          <Text className="text-xs leading-4 text-[#46564D]">{room.note}</Text>
        </View>
        <Text className="text-xl font-bold text-[#162D26]">
          {inr(total)}
          <Text className="text-xs font-semibold text-[#46564D]"> / mo</Text>
        </Text>
      </View>
      <View
        style={{
          width: `${(total / MAX_TOTAL) * 100}%`,
          height: 26,
          flexDirection: "row",
          borderRadius: 8,
          overflow: "hidden",
        }}
      >
        {COST_PARTS.map((part) => {
          const value = room[part.key];
          if (!value) return null;
          return (
            <View
              key={part.key}
              style={{
                flex: value,
                backgroundColor: part.color,
                borderRightWidth: 2,
                borderRightColor: "#FFFDF8",
              }}
            />
          );
        })}
      </View>
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen                                                                     */
/* -------------------------------------------------------------------------- */

export default function WelcomeScreen() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const scrollRef = useRef<ScrollViewInstance>(null);
  const offsets = useRef({ body: 0, picker: 0 });

  const [delayed, setDelayed] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [listings, setListings] = useState<Property[]>([]);
  const [listingState, setListingState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [listingRetry, setListingRetry] = useState(0);
  const campusInventory = useCampusInventory();

  const showHome = isLoaded && !isSignedIn;

  // Light status-bar icons while the green header is on screen.
  useFocusEffect(
    useCallback(() => {
      if (!showHome) return;
      setStatusBarStyle("light");
      return () => setStatusBarStyle("auto");
    }, [showHome]),
  );

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setDelayed(true), 6500);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    let isCurrent = true;

    const fetchListings = async () => {
      setListingState("loading");
      try {
        const { data, error } = await queryProperties<Property[]>((columns) =>
          supabase
            .from(ACTIVE_RENTAL_RELATION)
            .select(columns)
            .or(cityFilter)
            .order("created_at", { ascending: false })
            .limit(4),
        );

        if (error) throw error;
        if (isCurrent) {
          setListings(data ?? []);
          setListingState("ready");
        }
      } catch (error) {
        console.error("Failed to load welcome listings:", error);
        if (isCurrent) setListingState("error");
      }
    };

    void fetchListings();
    return () => {
      isCurrent = false;
    };
  }, [isLoaded, isSignedIn, listingRetry]);

  /* ----------------------------- Loading splash ---------------------------- */
  if (!isLoaded)
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#FBF9F4] px-6">
        <Image
          source={require("../../assets/images/habirove-icon.png")}
          style={{ width: 72, height: 72, borderRadius: 20 }}
          accessibilityLabel="Habirove logo"
        />
        <Text className="mt-3 text-2xl font-bold text-[#173D32]">Habirove</Text>
        <ActivityIndicator
          accessibilityLabel="Opening Habirove"
          color="#173D32"
          style={{ marginTop: 24 }}
        />
        {delayed && (
          <>
            <Text className="mt-4 text-center text-base text-[#46564D]">
              We’re still connecting. You can compare two quotes while you wait.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              className="mt-3 min-h-12 justify-center"
              onPress={() => router.push("/budget")}
            >
              <Text className="font-semibold text-[#173D32] underline">
                Compare rent quotes
              </Text>
            </TouchableOpacity>
          </>
        )}
      </SafeAreaView>
    );
  if (isSignedIn) return <Redirect href="/(root)/(tabs)" />;

  /* -------------------------------- Actions -------------------------------- */
  const browse = (locality: string) => {
    const filters = useFilterStore.getState();
    filters.resetFilters();
    filters.setSearch(locality.trim());
    router.push("/(root)/(tabs)/search");
  };

  const scrollToPicker = () =>
    scrollRef.current?.scrollTo({
      y: Math.max(0, offsets.current.body + offsets.current.picker - 16),
      animated: true,
    });

  const columnWidth = Math.min(screenWidth, 600);
  const cardWidth = Math.min(columnWidth - 64, 340);

  /* --------------------------------- Render -------------------------------- */
  return (
    <View className="flex-1 bg-[#FBF9F4]">
      {/* Fixed header: brand + sign in stay reachable while scrolling */}
      <View
        className="bg-[#173D32]"
        style={{ paddingTop: insets.top + 6, paddingHorizontal: GUTTER }}
      >
        <View
          style={COLUMN}
          className="flex-row items-center justify-between pb-2"
        >
          <View className="flex-row items-center gap-2.5">
            <Image
              source={require("../../assets/images/habirove-icon.png")}
              style={{ width: 36, height: 36, borderRadius: 10 }}
              accessibilityLabel="Habirove logo"
            />
            <Text className="text-xl font-bold text-[#FBF9F4]">Habirove</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            className="min-h-11 justify-center rounded-full border border-[#5F7D70] px-4"
          >
            <Text className="font-semibold text-[#FBF9F4]">Sign in</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* ------------------------------- Hero ------------------------------ */}
        <View
          className="bg-[#173D32]"
          style={{
            paddingHorizontal: GUTTER,
            paddingTop: 10,
            paddingBottom: 28,
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
          }}
        >
          <View style={COLUMN}>
            <Text
              accessibilityRole="header"
              className="text-[34px] font-bold leading-[40px] text-[#FBF9F4]"
            >
              Find a PG with the real monthly cost.
            </Text>
            <Text className="mt-3 text-base leading-6 text-[#D3DED8]">
              Student PGs across Delhi. Compare rent, deposit, meals and travel
              before you visit.
            </Text>

            {/* Search */}
            <View
              className={`mt-5 flex-row items-center rounded-2xl border-2 bg-[#FFFDF8] p-1.5 ${
                searchFocused ? "border-[#F0D8A5]" : "border-transparent"
              }`}
            >
              <Ionicons
                name="search-outline"
                size={20}
                color="#46564D"
                style={{ marginHorizontal: 10 }}
              />
              <TextInput
                accessibilityLabel="Search by college, area or PG name"
                autoCapitalize="words"
                autoCorrect={false}
                onBlur={() => setSearchFocused(false)}
                onChangeText={setSearchText}
                onFocus={() => setSearchFocused(true)}
                onSubmitEditing={() => browse(searchText)}
                placeholder="College, area or PG name"
                placeholderTextColor="#53645A"
                returnKeyType="search"
                value={searchText}
                className="min-h-12 flex-1 py-2 text-base text-[#162D26]"
              />
              {searchText.length > 0 && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => setSearchText("")}
                  className="h-12 w-10 items-center justify-center"
                >
                  <Ionicons name="close-circle" size={20} color="#7A8A81" />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Search Delhi PGs"
                onPress={() => browse(searchText)}
                className="min-h-12 justify-center rounded-xl bg-[#173D32] px-5"
              >
                <Text className="font-bold text-white">Search</Text>
              </TouchableOpacity>
            </View>

            {/* Quick areas */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ marginHorizontal: -GUTTER, marginTop: 12 }}
              contentContainerStyle={{
                paddingHorizontal: GUTTER,
                gap: 8,
              }}
            >
              {QUICK_AREAS.map((area) => (
                <TouchableOpacity
                  key={area}
                  accessibilityRole="button"
                  accessibilityLabel={`Find PGs in ${area}`}
                  hitSlop={{ top: 4, bottom: 4 }}
                  onPress={() => browse(area)}
                  className="min-h-11 flex-row items-center gap-1.5 rounded-full border border-[#5F7D70] bg-[#24503F] px-4"
                >
                  <Ionicons name="location-outline" size={16} color="#F0D8A5" />
                  <Text className="font-semibold text-white">{area}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="See more areas and campuses"
                hitSlop={{ top: 4, bottom: 4 }}
                onPress={scrollToPicker}
                className="min-h-11 flex-row items-center gap-1 rounded-full px-3"
              >
                <Text className="font-semibold text-[#F0D8A5] underline">
                  More areas
                </Text>
              </TouchableOpacity>
            </ScrollView>

            <View className="mt-3 flex-row items-center gap-2">
              <Ionicons
                name="checkmark-circle-outline"
                size={16}
                color="#BFCFC6"
              />
              <Text className="text-sm text-[#BFCFC6]">
                Browse and enquire without an account.
              </Text>
            </View>
          </View>
        </View>

        {/* ------------------------------- Body ------------------------------ */}
        <View
          style={{ ...COLUMN, paddingHorizontal: GUTTER, paddingTop: 28 }}
          onLayout={(e) => {
            offsets.current.body = e.nativeEvent.layout.y;
          }}
        >
          {/* Rooms */}
          <View className="mb-3 flex-row items-end justify-between gap-2">
            <View className="flex-1">
              <Text
                accessibilityRole="header"
                className="text-xl font-bold text-[#162D26]"
              >
                Rooms to explore
              </Text>
              <Text className="mt-1 text-sm leading-5 text-[#46564D]">
                Live Delhi listings, with photos and details where available.
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Browse all Delhi PGs"
              onPress={() => browse("")}
              className="min-h-12 justify-center px-1"
            >
              <Text className="font-bold text-[#173D32] underline">
                Browse all
              </Text>
            </TouchableOpacity>
          </View>

          {listingState === "loading" ? (
            <View
              accessible
              accessibilityLabel="Loading Delhi listings"
              style={{
                flexDirection: "row",
                gap: 12,
                marginHorizontal: -GUTTER,
                paddingHorizontal: GUTTER,
                overflow: "hidden",
              }}
            >
              <ListingSkeleton width={cardWidth} reduceMotion={reduceMotion} />
              <ListingSkeleton width={cardWidth} reduceMotion={reduceMotion} />
            </View>
          ) : listingState === "error" ? (
            <View className="flex-row items-start gap-3 rounded-2xl border border-[#E3DFD2] bg-[#FFFDF8] p-4">
              <Ionicons name="cloud-offline-outline" size={24} color="#46564D" />
              <View className="flex-1">
                <Text className="font-semibold text-[#162D26]">
                  Couldn’t load current listings
                </Text>
                <Text className="mt-1 text-sm leading-5 text-[#46564D]">
                  Check your connection, then try again. You can still search
                  Delhi PGs.
                </Text>
                <View className="mt-1 flex-row gap-4">
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => setListingRetry((count) => count + 1)}
                    className="min-h-12 justify-center"
                  >
                    <Text className="font-bold text-[#173D32] underline">
                      Try again
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => browse("")}
                    className="min-h-12 justify-center"
                  >
                    <Text className="font-bold text-[#173D32] underline">
                      Search anyway
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ) : listings.length ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              decelerationRate="fast"
              snapToInterval={cardWidth + 12}
              snapToAlignment="start"
              style={{ marginHorizontal: -GUTTER }}
              contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 12 }}
            >
              {listings.map((property) => (
                <View key={property.id} style={{ width: cardWidth }}>
                  <PropertyCard property={property} />
                </View>
              ))}
            </ScrollView>
          ) : (
            <View className="rounded-2xl border border-[#E3DFD2] bg-[#FFFDF8] p-4">
              <Text className="font-semibold text-[#162D26]">
                No rooms to feature right now
              </Text>
              <Text className="mt-1 text-sm leading-5 text-[#46564D]">
                Search live listings to see what’s available. We don’t use
                stock room photos.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => browse("")}
                className="min-h-12 justify-center self-start"
              >
                <Text className="font-bold text-[#173D32] underline">
                  Search Delhi PGs
                </Text>
              </TouchableOpacity>
            </View>
          )}
          <Text className="mb-8 mt-3 text-xs leading-5 text-[#46564D]">
            Listing details and availability can change. Confirm the room,
            charges and commute directly before paying.
          </Text>

          {/* True monthly cost: the signature moment */}
          <View className="mb-8 rounded-3xl border border-[#E3DFD2] bg-[#FFFDF8] p-5">
            <Text
              accessibilityRole="header"
              className="text-xl font-bold leading-7 text-[#162D26]"
            >
              Lower rent doesn’t always mean a lower monthly cost.
            </Text>

            {EXAMPLE_ROOMS.map((room) => (
              <CostRow key={room.name} room={room} />
            ))}

            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              className="mt-4 flex-row flex-wrap gap-x-4 gap-y-1"
            >
              {COST_PARTS.map((part) => (
                <View key={part.key} className="flex-row items-center gap-1.5">
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 3,
                      backgroundColor: part.color,
                    }}
                  />
                  <Text className="text-xs text-[#46564D]">{part.label}</Text>
                </View>
              ))}
            </View>

            <Text className="mt-4 text-sm leading-5 text-[#34463D]">
              {LOW_RENT_ROOM.name} has the lower rent, but costs{" "}
              {inr(COST_GAP)} more each month.{" "}
              <Text className="text-[#46564D]">
                Example only. Add the food, bills, travel and deposit you’re
                quoted to see your own numbers.
              </Text>
            </Text>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.push("/budget")}
              className="mt-4 min-h-12 flex-row items-center justify-center gap-2 rounded-xl bg-[#173D32] px-4"
            >
              <Ionicons name="swap-horizontal-outline" size={20} color="#fff" />
              <Text className="font-bold text-white">Compare your quotes</Text>
            </TouchableOpacity>
          </View>

          {/* Safety */}
          <View className="mb-8 rounded-2xl border border-[#D7C79C] bg-[#F5F0E6] p-4">
            <View className="flex-row items-center gap-2.5">
              <Ionicons
                name="shield-checkmark-outline"
                size={22}
                color="#173D32"
              />
              <Text
                accessibilityRole="header"
                className="flex-1 text-base font-bold text-[#162D26]"
              >
                Before you visit or pay, confirm
              </Text>
            </View>
            <View className="mt-3 flex-row flex-wrap gap-2">
              {SAFETY_CHECKS.map((item) => (
                <View
                  key={item}
                  className="flex-row items-center gap-1.5 rounded-full bg-[#FFFDF8] px-3 py-1.5"
                >
                  <Ionicons name="checkmark" size={14} color="#173D32" />
                  <Text className="text-sm text-[#34463D]">{item}</Text>
                </View>
              ))}
            </View>
            <Text className="mt-3 text-sm leading-5 text-[#34463D]">
              Listings are not safety certifications.
            </Text>
            <TouchableOpacity
              accessibilityRole="link"
              onPress={() => void openSafetyChecklist()}
              className="min-h-12 justify-center self-start"
            >
              <Text className="font-bold text-[#173D32] underline">
                Open the PG safety checklist
              </Text>
            </TouchableOpacity>
          </View>

          {/* Campus / area picker */}
          <View
            onLayout={(e) => {
              offsets.current.picker = e.nativeEvent.layout.y;
            }}
          >
            <DelhiPicker onChoose={browse} {...campusInventory} />
          </View>

          {/* Tiffin (planned) */}
          <View className="mt-2 flex-row items-start gap-3 border-t border-[#CECBBE] pt-4">
            <Ionicons name="restaurant-outline" size={22} color="#173D32" />
            <View className="flex-1">
              <Text className="text-base font-semibold text-[#173D32]">
                Tiffin service is in planning
              </Text>
              <Text className="mt-1 text-sm leading-5 text-[#46564D]">
                Tell us your building and preferred nights if you’d like an
                update.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => void openEnquiry("tiffin")}
                className="min-h-12 justify-center self-start"
              >
                <Text className="font-semibold text-[#173D32] underline">
                  Request tiffin updates
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Legal */}
          <View className="mt-2 flex-row flex-wrap gap-4">
            {(
              [
                { label: "Terms of use", path: "/terms-of-use" },
                { label: "Privacy", path: "/privacy-policy" },
              ] as const
            ).map((item) => (
              <TouchableOpacity
                key={item.path}
                accessibilityRole="link"
                onPress={() => router.push(item.path)}
                className="min-h-12 justify-center"
              >
                <Text className="text-sm text-[#46564D] underline">
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Bottom navigation */}
      <View
        className="flex-row border-t border-[#E3DFD2] bg-[#FFFDF8] px-1"
        style={{ paddingBottom: Math.max(insets.bottom, 4) }}
      >
        {TABS.map((tab) => {
          const active = tab.label === "Home";
          return (
            <TouchableOpacity
              key={tab.label}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() =>
                tab.label === "Home"
                  ? scrollRef.current?.scrollTo({ y: 0, animated: true })
                  : router.push(tab.path)
              }
              className="min-h-14 flex-1 items-center justify-center gap-0.5"
            >
              {active && (
                <View className="absolute top-0 h-[3px] w-8 rounded-full bg-[#173D32]" />
              )}
              <Ionicons
                name={active ? tab.activeIcon : tab.icon}
                size={21}
                color={active ? "#173D32" : "#46564D"}
              />
              <Text
                className={`text-xs ${
                  active
                    ? "font-bold text-[#173D32]"
                    : "font-medium text-[#46564D]"
                }`}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}