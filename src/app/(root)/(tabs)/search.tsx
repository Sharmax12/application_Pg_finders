import { COLORS as THEME } from "../../../../lib/theme";
import {hidden,useHidden} from "../../../../store/hiddenListings";
import { campuses, termsFor } from "../../../../lib/delhi";
import {
  canContactHousingOnWhatsApp,
  openEmailHousingTeam,
  openEnquiry,
  openWhatsAppHousing,
} from "../../../../lib/housingLinks";
import CompareTray from "../../../../components/CompareTray";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useCallback, useMemo, useState } from "react";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { formatPrice } from "../../../../lib/utils";
import { usePropertySearch } from "../../../../hooks/usePropertySearch";
import { useFilterStore } from "../../../../store/filterStore";
import PropertyCard from "../../../../components/PropertyCard";
import FilterModal from "../../../../components/FilterModal";
import DelhiPicker from "../../../../components/DelhiPicker";
import { useCampusInventory } from "../../../../hooks/useCampusInventory";
import {
  addRecentSearch,
  clearRecentSearches,
  readLocalProductData,
  removeRecentSearch,
} from "../../../../lib/localProductStorage";

export default function SearchScreen() {
  const exclusions = useHidden(state=>state.keys);
  const { openFilters } = useLocalSearchParams<{ openFilters?: string }>();
  const [showFilters, setShowFilters] = useState(openFilters === "true");
  const [lastOpenFiltersParam, setLastOpenFiltersParam] = useState(openFilters);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const campusInventory = useCampusInventory();

  if (lastOpenFiltersParam !== openFilters) {
    setLastOpenFiltersParam(openFilters);
    if (openFilters === "true") setShowFilters(true);
  }

  const search = useFilterStore((state) => state.search);
  const type = useFilterStore((state) => state.type);
  const bedrooms = useFilterStore((state) => state.bedrooms);
  const minPrice = useFilterStore((state) => state.minPrice);
  const maxPrice = useFilterStore((state) => state.maxPrice);
  const foodIncluded = useFilterStore((state) => state.foodIncluded);
  const genderPreference = useFilterStore((state) => state.genderPreference);
  const acIncluded = useFilterStore((state) => state.acIncluded);
  const nearMetro = useFilterStore((state) => state.nearMetro);
  const sortBy = useFilterStore((state) => state.sortBy);
  const setSearch = useFilterStore((state) => state.setSearch);
  const setType = useFilterStore((state) => state.setType);
  const setBedrooms = useFilterStore((state) => state.setBedrooms);
  const setMinPrice = useFilterStore((state) => state.setMinPrice);
  const setMaxPrice = useFilterStore((state) => state.setMaxPrice);
  const setFoodIncluded = useFilterStore((state) => state.setFoodIncluded);
  const setGenderPreference = useFilterStore((state) => state.setGenderPreference);
  const setAcIncluded = useFilterStore((state) => state.setAcIncluded);
  const setNearMetro = useFilterStore((state) => state.setNearMetro);
  const setSortBy = useFilterStore((state) => state.setSortBy);
  const resetFacets = useFilterStore((state) => state.resetFacets);

  const filters = useMemo(
    () => ({
      search,
      type,
      bedrooms,
      minPrice,
      maxPrice,
      foodIncluded,
      genderPreference,
      acIncluded,
      nearMetro,
      sortBy,
    }),
    [
      search,
      type,
      bedrooms,
      minPrice,
      maxPrice,
      foodIncluded,
      genderPreference,
      acIncluded,
      nearMetro,
      sortBy,
    ]
  );
  const {
    results,
    loading,
    loadingMore,
    hasMore,
    error,
    genderUnspecifiedCount,
    loadMore,
    retry,
  } = usePropertySearch(filters);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;
      void readLocalProductData()
        .then(({ data }) => {
          if (isCurrent) setRecentSearches(data.recentSearches);
        })
        .catch((storageError: unknown) => {
          console.error("Could not load recent searches:", storageError);
        });
      return () => {
        isCurrent = false;
      };
    }, []),
  );

  const visible=results.filter(row=>!hidden(row,exclusions));
  const activeFilterCount = [
    type !== null,
    bedrooms !== null,
    minPrice !== null,
    maxPrice !== null,
    foodIncluded !== null,
    genderPreference !== null,
    acIncluded,
    nearMetro,
    sortBy !== "newest",
  ].filter(Boolean).length;

  const isUnfiltered = !search.trim() && activeFilterCount === 0;
  const targetCampus = campuses.find(
    (campus) => campus.name.toLocaleLowerCase() === search.trim().toLocaleLowerCase(),
  );
  const liveAlternative = targetCampus
    ? campusInventory.inventory?.find(
        (campus) => campus.name !== targetCampus.name && campus.count > 0,
      )
    : undefined;

  const submitSearch = async (value = search) => {
    const result = await addRecentSearch(value);
    setRecentSearches(result.data.recentSearches);
  };

  const chooseCampusOrArea = async (value: string) => {
    setSearch(value);
    await submitSearch(value);
  };

  const deleteRecentSearch = async (value: string) => {
    const result = await removeRecentSearch(value);
    setRecentSearches(result.data.recentSearches);
  };

  const deleteAllRecentSearches = async () => {
    const result = await clearRecentSearches();
    setRecentSearches(result.data.recentSearches);
  };

  const rentLabel =
    minPrice !== null && maxPrice !== null
      ? `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`
      : minPrice !== null
        ? `From ${formatPrice(minPrice)}`
        : maxPrice !== null
          ? `Up to ${formatPrice(maxPrice)}`
          : null;

  const sortLabel =
    sortBy === "rent_low_to_high"
      ? "Rent: low to high"
      : sortBy === "rent_high_to_low"
        ? "Rent: high to low"
        : null;

  const showChip = (label: string, onRemove: () => void) => (
    <TouchableOpacity
      key={label}
      accessibilityRole="button"
      accessibilityLabel={`Remove ${label} filter`}
      onPress={onRemove}
      className="min-h-12 flex-row items-center gap-2 rounded-full border border-border bg-canvas px-3"
    >
      <Text className="text-sm font-semibold text-primary">{label}</Text>
      <Ionicons name="close" size={16} color={THEME.primary} />
    </TouchableOpacity>
  );

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="px-5 pt-4 pb-3">
        <Text className="mb-3 text-2xl font-bold text-heading">Search Delhi</Text>

        <View className="flex-row items-center gap-3">
          <View
            className="flex-1 flex-row items-center gap-3 rounded-2xl bg-surface px-4"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.06,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <Ionicons name="search-outline" size={18} color={THEME.secondary} />
            <TextInput
              className="flex-1 py-3 text-heading"
              placeholder="Search by college, area or PG name"
              placeholderTextColor={THEME.secondary}
              value={search}
              maxLength={80}
              onChangeText={setSearch}
              onSubmitEditing={() => void submitSearch()}
              autoCapitalize="none"
              returnKeyType="search"
              accessibilityLabel="Search PGs by name or location"
            />
            {search.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                className="h-12 w-12 items-center justify-center"
                onPress={() => setSearch("")}
              >
                <Ionicons name="close-circle" size={18} color={THEME.secondary} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open filters"
            onPress={() => setShowFilters(true)}
            className="h-12 w-12 items-center justify-center rounded-2xl bg-primary"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.06,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <Ionicons
              name="options-outline"
              size={20}
              color={THEME.surface}
            />
            {activeFilterCount > 0 && (
              <View className="absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full border border-primary bg-mint">
                <Text className="text-[10px] font-bold text-primary">
                  {activeFilterCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {activeFilterCount > 0 && (
          <View className="mt-3 flex-row flex-wrap items-center gap-2">
            {type &&
              showChip(type.replace(/_/g, " "), () => setType(null))}
            {bedrooms !== null &&
              showChip(
                bedrooms >= 4 ? "4+ bedrooms" : `${bedrooms} bedroom${bedrooms > 1 ? "s" : ""}`,
                () => setBedrooms(null)
              )}
            {rentLabel &&
              showChip(rentLabel, () => {
                setMinPrice(null);
                setMaxPrice(null);
              })}
            {foodIncluded !== null &&
              showChip(
                foodIncluded ? "Meals included in rent" : "Meals separate",
                () => setFoodIncluded(null)
              )}
            {genderPreference &&
              showChip(
                genderPreference === "female" ? "Women only" : "Men only",
                () => setGenderPreference(null)
              )}
            {acIncluded && showChip("AC included · owner-reported", () => setAcIncluded(false))}
            {nearMetro && showChip("Near metro · owner-reported", () => setNearMetro(false))}
            {sortLabel && showChip(sortLabel, () => setSortBy("newest"))}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={resetFacets}
              className="min-h-12 justify-center px-2"
            >
              <Text className="text-xs font-semibold text-secondary">Clear filters</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <PropertyCard property={item} />}
        onEndReached={() => {
          if (hasMore) void loadMore();
        }}
        onEndReachedThreshold={0.35}
        ListHeaderComponent={
          <View className="mb-4">
            {isUnfiltered && (
              <>
                <DelhiPicker onChoose={chooseCampusOrArea} {...campusInventory} />
                {recentSearches.length > 0 && (
                  <View className="mb-5">
                    <View className="mb-2 flex-row items-center justify-between">
                      <Text className="text-base font-bold text-heading">Recent searches</Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => void deleteAllRecentSearches()}
                        className="min-h-12 justify-center px-2"
                      >
                        <Text className="font-semibold text-primary underline">Clear all</Text>
                      </TouchableOpacity>
                    </View>
                    {recentSearches.map((item) => (
                      <View key={item} className="min-h-12 flex-row items-center border-b border-border">
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`Search again for ${item}`}
                          onPress={() => void chooseCampusOrArea(item)}
                          className="min-h-12 flex-1 justify-center"
                        >
                          <Text className="text-sm font-medium text-primary">{item}</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`Remove ${item} from recent searches`}
                          onPress={() => void deleteRecentSearch(item)}
                          className="min-h-12 min-w-12 items-center justify-center"
                        >
                          <Ionicons name="close" size={18} color={THEME.body} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </>
            )}
            {termsFor(search).length > 1 && (
              <Text className="mb-2 text-sm leading-5 text-secondary">
                Searching listings mentioning {termsFor(search).join(", ")}. Confirm the route before visiting.
              </Text>
            )}
            <Text accessibilityLiveRegion="polite" className="text-sm text-body">
              {loading
                ? "Searching listings…"
                : error && results.length === 0
                  ? "Search interrupted"
                  : results.length !== visible.length
                    ? `${results.length} live PGs found · ${visible.length} shown on this device`
                    : `Showing ${visible.length} PG${visible.length === 1 ? "" : "s"}`}
            </Text>
            {genderPreference && (
              <Text accessibilityLiveRegion="polite" className="mt-1 text-sm leading-5 text-secondary">
                Owner-reported gender preference. {genderUnspecifiedCount === null
                  ? "Listings without a stated restriction could not be counted."
                  : `${genderUnspecifiedCount} listings do not state a ${genderPreference === "female" ? "women-only" : "men-only"} preference.`}
              </Text>
            )}
            <Text className="mt-1 text-xs text-secondary">
              Listing and amenity details are owner-reported and may change.
            </Text>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View accessibilityLiveRegion="polite" className="items-center py-8">
              {error ? (
                <>
                  <Ionicons name="cloud-offline-outline" size={44} color={THEME.secondary} />
                  <Text className="mt-4 text-center text-danger">{error}</Text>
                  <TouchableOpacity
                    onPress={retry}
                    accessibilityRole="button" className="mt-3 min-h-12 justify-center rounded-xl bg-primary px-4 py-2"
                  >
                    <Text className="font-semibold text-surface">Try again</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Ionicons name="search-outline" size={48} color={THEME.secondary} />
                  <Text className="mt-4 text-center text-base font-semibold text-heading">
                    {results.length > 0
                      ? "These rooms are hidden"
                      : targetCampus
                        ? `No listings near ${targetCampus.name} yet`
                        : isUnfiltered
                          ? "No live PG listings to show right now"
                          : "No listings match this search"}
                  </Text>
                  <Text className="mt-1 text-center text-sm leading-5 text-secondary">
                    {results.length > 0
                      ? "Open Profile to restore listings or publishers hidden on this device."
                      : targetCampus
                        ? "You can email the housing team or explore another campus with live listings."
                        : isUnfiltered
                          ? "Check campuses and areas, or tell the housing team what you need."
                          : "Try another area or widen your budget to see more rooms."}
                  </Text>
                  {targetCampus && liveAlternative && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => void chooseCampusOrArea(liveAlternative.name)}
                      className="mt-2 min-h-12 justify-center rounded-xl border border-secondary bg-mint px-4"
                    >
                      <Text className="font-semibold text-primary">
                        Explore {liveAlternative.name} · {liveAlternative.count} live PG{liveAlternative.count === 1 ? "" : "s"}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {(activeFilterCount > 0 || Boolean(search.trim())) && (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => useFilterStore.getState().resetFilters()}
                      className="mt-2 min-h-12 justify-center px-4"
                    >
                      <Text className="font-semibold text-primary underline">Clear search and filters</Text>
                    </TouchableOpacity>
                  )}
                </>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => void openEmailHousingTeam({ search, minPrice, maxPrice })}
                className="mt-2 min-h-12 justify-center rounded-xl bg-primary px-4"
              >
                <Text className="font-semibold text-surface">Email the housing team</Text>
              </TouchableOpacity>
              {canContactHousingOnWhatsApp && (
                <TouchableOpacity
                  accessibilityRole="link"
                  onPress={() => void openWhatsAppHousing({ search, minPrice, maxPrice })}
                  className="mt-1 min-h-12 justify-center px-4"
                >
                  <Text className="font-semibold text-primary underline">Message on WhatsApp</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                accessibilityRole="link"
                onPress={() => void openEnquiry("housing")}
                className="mt-1 min-h-12 justify-center px-4"
              >
                <Text className="font-semibold text-primary underline">Open the housing enquiry form</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ActivityIndicator size="large" color={THEME.primary} className="py-20" />
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator size="small" color={THEME.primary} className="py-5" />
          ) : error && results.length > 0 ? (
            <View className="items-center py-5">
              <Text className="text-sm text-danger">{error}</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => void loadMore()} className="mt-2 min-h-12 justify-center px-3">
                <Text className="font-semibold text-primary">Retry more rooms</Text>
              </TouchableOpacity>
            </View>
          ) : undefined
        }
      />

      <CompareTray />
      <FilterModal
        visible={showFilters}
        onClose={() => setShowFilters(false)}
      />
    </SafeAreaView>
  );
}
