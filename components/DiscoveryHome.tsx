import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import {
  ActivityIndicator,
  Image,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import PropertyCard from "./PropertyCard";
import { cityFilter } from "../lib/delhi";
import { openEnquiry, openSafetyChecklist } from "../lib/housingLinks";
import { queryProperties } from "../lib/propertyData";
import { ACTIVE_RENTAL_RELATION } from "../lib/activeRentals";
import { supabase } from "../lib/superbase";
import { COLORS as THEME } from "../lib/theme";
import { useFilterStore } from "../store/filterStore";
import type { Property } from "../types/types";

const QUICK_AREAS = ["NSUT Dwarka", "Dwarka", "Kakrola"];
const COLUMN = { maxWidth: 600, width: "100%", alignSelf: "center" } as const;
const GUTTER = 20;
const DISPLAY_FONT =
  Platform.select({ ios: "Georgia", android: "serif", default: "serif" }) ??
  "serif";

type Props = {
  embedded?: boolean;
};

export default function DiscoveryHome({ embedded = false }: Props) {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const [searchText, setSearchText] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [listings, setListings] = useState<Property[]>([]);
  const [listingState, setListingState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [listingRetry, setListingRetry] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (isLoaded && isSignedIn && !embedded) return;
      setStatusBarStyle("light");
      return () => setStatusBarStyle("auto");
    }, [embedded, isLoaded, isSignedIn]),
  );

  useEffect(() => {
    if (!isLoaded || (isSignedIn && !embedded)) return;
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
  }, [embedded, isLoaded, isSignedIn, listingRetry]);

  if (!isLoaded) {
    return (
      <View
        className="flex-1 items-center justify-center bg-primary px-6"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <Image
          source={require("../assets/images/habirove-icon.png")}
          style={{ width: 72, height: 72, borderRadius: 20 }}
          accessibilityLabel="Habirove logo"
        />
        <Text className="mt-4 text-2xl font-bold text-surface">Habirove</Text>
        <ActivityIndicator
          accessibilityLabel="Opening Habirove"
          color={THEME.surface}
          style={{ marginTop: 24 }}
        />
      </View>
    );
  }

  if (isSignedIn && !embedded) return <Redirect href="/(root)/(tabs)" />;

  const browse = (locality: string) => {
    const filters = useFilterStore.getState();
    filters.resetFilters();
    filters.setSearch(locality.trim());
    router.push("/(root)/(tabs)/search");
  };

  const columnWidth = Math.min(screenWidth, COLUMN.maxWidth);
  const cardWidth = Math.min(columnWidth - GUTTER * 2, 344);

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }}
      >
        <View
          className="rounded-b-3xl bg-primary"
          style={{ paddingTop: insets.top + 6, paddingHorizontal: GUTTER }}
        >
          <View style={COLUMN}>
            <View className="flex-row items-center justify-between pb-3">
              <View className="flex-row items-center gap-2.5">
                <Image
                  source={require("../assets/images/habirove-icon.png")}
                  style={{ width: 36, height: 36, borderRadius: 10 }}
                  accessibilityLabel="Habirove logo"
                />
                <Text className="text-xl font-bold text-surface">Habirove</Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    isSignedIn ? "/(root)/(tabs)/profile" : "/sign-in",
                  )
                }
                className="min-h-12 justify-center rounded-full border border-border px-4"
              >
                <Text className="font-semibold text-surface">
                  {isSignedIn ? "Account" : "Sign in"}
                </Text>
              </TouchableOpacity>
            </View>

            <Text
              accessibilityRole="header"
              className="text-[34px] font-bold leading-[40px] text-surface"
              style={{ fontFamily: DISPLAY_FONT }}
            >
              Browse Delhi PG listings.
            </Text>
            <Text className="mt-3 text-base leading-6 text-on-primary">
              Search by campus or locality, then review each listing and contact
              support if you need help.
            </Text>

            <View
              className={`mt-5 flex-row items-center rounded-2xl border-2 bg-surface p-1.5 ${
                searchFocused ? "border-accent" : "border-transparent"
              }`}
            >
              <Ionicons
                name="search-outline"
                size={20}
                color={THEME.secondary}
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
                placeholderTextColor={THEME.secondary}
                returnKeyType="search"
                value={searchText}
                className="min-h-12 flex-1 py-2 text-base text-heading"
              />
              {searchText.length > 0 && (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Clear search"
                  onPress={() => setSearchText("")}
                  className="h-12 w-12 items-center justify-center"
                >
                  <Ionicons
                    name="close-circle"
                    size={20}
                    color={THEME.secondary}
                  />
                </TouchableOpacity>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Search Delhi PGs"
                onPress={() => browse(searchText)}
                className="min-h-12 justify-center rounded-xl bg-primary px-4"
              >
                <Text className="font-bold text-surface">Search</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ marginHorizontal: -GUTTER, marginTop: 12 }}
              contentContainerStyle={{
                paddingHorizontal: GUTTER,
                gap: 8,
                paddingBottom: 24,
              }}
            >
              {QUICK_AREAS.map((area) => (
                <TouchableOpacity
                  key={area}
                  accessibilityRole="button"
                  accessibilityLabel={`Find PGs in ${area}`}
                  onPress={() => browse(area)}
                  className="min-h-12 flex-row items-center gap-1.5 rounded-full border border-border px-4"
                >
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={THEME.onPrimary}
                  />
                  <Text className="font-semibold text-surface">{area}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => browse("")}
                className="min-h-12 justify-center rounded-full px-3"
              >
                <Text className="font-semibold text-on-primary underline">
                  All listings
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>

        <View
          className="bg-canvas"
          style={{ paddingHorizontal: GUTTER, paddingTop: 28 }}
        >
          <View style={COLUMN}>
            <View className="mb-4 flex-row items-end justify-between gap-3">
              <View className="flex-1">
                <Text
                  accessibilityRole="header"
                  className="text-2xl font-bold text-heading"
                  style={{ fontFamily: DISPLAY_FONT }}
                >
                  Recent listings
                </Text>
                <Text className="mt-1 text-sm leading-5 text-secondary">
                  Recently added PG listings in Delhi.
                </Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => browse("")}
                className="min-h-12 justify-center"
              >
                <Text className="font-semibold text-primary underline">
                  Browse all
                </Text>
              </TouchableOpacity>
            </View>

            {listingState === "loading" ? (
              <View
                accessible
                accessibilityLabel="Loading Delhi listings"
                accessibilityLiveRegion="polite"
                className="flex-row gap-3 overflow-hidden"
              >
                {[0, 1].map((item) => (
                  <View
                    key={item}
                    style={{ width: cardWidth }}
                    className="overflow-hidden rounded-2xl border border-border bg-surface"
                  >
                    <View className="h-40 bg-mint" />
                    <View className="gap-2 p-4">
                      <View className="h-4 w-3/4 rounded bg-mint" />
                      <View className="h-3 w-1/2 rounded bg-mint" />
                      <View className="mt-1 h-5 w-1/3 rounded bg-mint" />
                    </View>
                  </View>
                ))}
              </View>
            ) : listingState === "error" ? (
              <View
                accessibilityLiveRegion="polite"
                className="flex-row items-start gap-3 rounded-2xl border border-border bg-surface p-4"
              >
                <Ionicons
                  name="cloud-offline-outline"
                  size={24}
                  color={THEME.secondary}
                />
                <View className="flex-1">
                  <Text className="font-semibold text-heading">
                    Couldn’t load current listings
                  </Text>
                  <Text className="mt-1 text-sm leading-5 text-secondary">
                    Check your connection, then try again or search Delhi PGs.
                  </Text>
                  <View className="mt-1 flex-row gap-4">
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => setListingRetry((count) => count + 1)}
                      className="min-h-12 justify-center"
                    >
                      <Text className="font-bold text-primary underline">
                        Try again
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => browse("")}
                      className="min-h-12 justify-center"
                    >
                      <Text className="font-bold text-primary underline">
                        Search listings
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : listings.length ? (
              <>
                <View
                  accessible
                  accessibilityLiveRegion="polite"
                  accessibilityLabel={`${listings.length} recent ${
                    listings.length === 1 ? "listing" : "listings"
                  } loaded`}
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  decelerationRate="fast"
                  snapToInterval={cardWidth + 12}
                  snapToAlignment="start"
                  style={{ marginHorizontal: -GUTTER }}
                  contentContainerStyle={{
                    paddingHorizontal: GUTTER,
                    gap: 12,
                  }}
                >
                  {listings.map((property) => (
                    <View key={property.id} style={{ width: cardWidth }}>
                      <PropertyCard property={property} showCompare={false} />
                    </View>
                  ))}
                </ScrollView>
              </>
            ) : (
              <View
                accessibilityLiveRegion="polite"
                className="rounded-2xl border border-border bg-surface p-4"
              >
                <Text className="font-semibold text-heading">
                  No listings yet
                </Text>
                <Text className="mt-1 text-sm leading-5 text-secondary">
                  Search Delhi PG listings for more options.
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => browse("")}
                  className="min-h-12 justify-center self-start"
                >
                  <Text className="font-bold text-primary underline">
                    Search Delhi PGs
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            <View className="mt-8 rounded-2xl border border-border bg-mint p-5">
              <View className="flex-row items-center gap-2.5">
                <Ionicons
                  name="help-circle-outline"
                  size={24}
                  color={THEME.primary}
                />
                <Text
                  accessibilityRole="header"
                  className="text-xl font-bold text-heading"
                  style={{ fontFamily: DISPLAY_FONT }}
                >
                  Need a hand?
                </Text>
              </View>
              <Text className="mt-2 text-sm leading-5 text-body">
                Contact our housing team or read the visit checklist. Listings
                are not safety certifications; confirm availability and charges
                directly with the owner before paying.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => void openEnquiry("housing")}
                className="mt-4 min-h-12 items-center justify-center rounded-xl bg-primary px-4"
              >
                <Text className="font-bold text-surface">
                  Contact housing support
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="link"
                onPress={() => void openSafetyChecklist()}
                className="mt-2 min-h-12 justify-center self-start"
              >
                <Text className="font-semibold text-primary underline">
                  Read the PG visit checklist
                </Text>
              </TouchableOpacity>
            </View>

            <View className="mt-5 flex-row flex-wrap gap-4 border-t border-border pt-3">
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
                  <Text className="text-sm text-secondary underline">
                    {item.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
