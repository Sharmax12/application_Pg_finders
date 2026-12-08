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
import { Ionicons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { formatPrice } from "../../../../lib/utils";
import { usePropertySearch } from "../../../../hooks/usePropertySearch";
import { useFilterStore } from "../../../../store/filterStore";
import PropertyCard from "../../../../components/PropertyCard";
import FilterModal from "../../../../components/FilterModal";

export default function SearchScreen() {
  const { openFilters } = useLocalSearchParams<{ openFilters?: string }>();
  const [showFilters, setShowFilters] = useState(openFilters === "true");
  const [lastOpenFiltersParam, setLastOpenFiltersParam] = useState(openFilters);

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
  const sortBy = useFilterStore((state) => state.sortBy);
  const setSearch = useFilterStore((state) => state.setSearch);
  const setType = useFilterStore((state) => state.setType);
  const setBedrooms = useFilterStore((state) => state.setBedrooms);
  const setMinPrice = useFilterStore((state) => state.setMinPrice);
  const setMaxPrice = useFilterStore((state) => state.setMaxPrice);
  const setFoodIncluded = useFilterStore((state) => state.setFoodIncluded);
  const setGenderPreference = useFilterStore((state) => state.setGenderPreference);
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
      sortBy,
    ]
  );
  const {
    results,
    loading,
    loadingMore,
    hasMore,
    error,
    loadMore,
    retry,
  } = usePropertySearch(filters);

  const activeFilterCount = [
    type !== null,
    bedrooms !== null,
    minPrice !== null,
    maxPrice !== null,
    foodIncluded !== null,
    genderPreference !== null,
    sortBy !== "newest",
  ].filter(Boolean).length;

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
    <View
      key={label}
      className="flex-row items-center gap-1 rounded-full border border-[#E2DBCD] bg-[#F5F0E6] px-3 py-1"
    >
      <Text className="text-xs font-semibold text-[#173d32]">{label}</Text>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Remove ${label} filter`}
        onPress={onRemove}
      >
        <Ionicons name="close" size={12} color="#173d32" />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]">
      <View className="px-5 pt-4 pb-3">
        <Text className="mb-2 text-xs font-bold tracking-widest text-[#65716A]">HABIROVE DISCOVER</Text>
        <Text className="mb-1 text-2xl font-bold text-[#162D26]">Find PGs</Text>
        <Text className="mb-4 text-sm text-[#65716A]">
          Compare rent, deposits, meals and location before you decide.
        </Text>

        <View className="flex-row items-center gap-3">
          <View
            className="flex-1 flex-row items-center gap-3 rounded-2xl bg-[#FFFDF8] px-4"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.06,
              shadowRadius: 6,
              elevation: 2,
            }}
          >
            <Ionicons name="search-outline" size={18} color="#65716A" />
            <TextInput
              className="flex-1 py-3 text-gray-800"
              placeholder="Search PGs, localities, colleges..."
              placeholderTextColor="#65716A"
              value={search}
              onChangeText={setSearch}
              autoCapitalize="none"
              returnKeyType="search"
              accessibilityLabel="Search PGs by name or location"
            />
            {search.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setSearch("")}
              >
                <Ionicons name="close-circle" size={18} color="#65716A" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Open filters"
            onPress={() => setShowFilters(true)}
            className={`h-12 w-12 items-center justify-center rounded-2xl ${
              activeFilterCount > 0 ? "bg-[#173d32]" : "bg-[#FFFDF8]"
            }`}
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
              color={activeFilterCount > 0 ? "#fff" : "#374151"}
            />
            {activeFilterCount > 0 && (
              <View className="absolute -right-1 -top-1 h-4 w-4 items-center justify-center rounded-full bg-[#173D32]">
                <Text className="text-[9px] font-bold text-white">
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
                foodIncluded ? "Food included" : "Food not included",
                () => setFoodIncluded(null)
              )}
            {genderPreference &&
              showChip(
                genderPreference === "female" ? "Women" : "Men",
                () => setGenderPreference(null)
              )}
            {sortLabel && showChip(sortLabel, () => setSortBy("newest"))}
            <TouchableOpacity
              accessibilityRole="button"
              onPress={resetFacets}
              className="px-1 py-1"
            >
              <Text className="text-xs font-semibold text-[#65716A]">Clear filters</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <FlatList
        data={results}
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
            <Text className="text-sm text-[#65716A]">
              {loading
                ? "Searching..."
                : `Showing ${results.length} PG${results.length === 1 ? "" : "s"}`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          !loading ? (
            <View className="items-center py-20">
              {error ? (
                <>
                  <Ionicons name="cloud-offline-outline" size={44} color="#65716A" />
                  <Text className="mt-4 text-center text-red-600">{error}</Text>
                  <TouchableOpacity
                    onPress={retry}
                    className="mt-3 rounded-xl bg-[#173d32] px-4 py-2"
                  >
                    <Text className="font-semibold text-white">Try again</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Ionicons name="search-outline" size={48} color="#D1D5DB" />
                  <Text className="mt-4 text-base text-[#65716A]">No PGs found</Text>
                  <Text className="mt-1 text-center text-sm text-[#65716A]">
                    Try another locality or clear a few filters.
                  </Text>
                </>
              )}
            </View>
          ) : (
            <ActivityIndicator size="large" color="#173d32" className="py-20" />
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator size="small" color="#173d32" className="py-5" />
          ) : error && results.length > 0 ? (
            <View className="items-center py-5">
              <Text className="text-sm text-red-600">{error}</Text>
              <TouchableOpacity onPress={retry} className="mt-2 px-3 py-2">
                <Text className="font-semibold text-[#173d32]">Search again</Text>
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
