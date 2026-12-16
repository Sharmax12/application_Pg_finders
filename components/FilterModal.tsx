import { COLORS as THEME } from "../lib/theme";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useState } from "react";
import {
  useFilterStore,
  type GenderPreference,
  type PropertySort,
  type PropertyType,
} from "../store/filterStore";

const TYPES: { label: string; value: PropertyType }[] = [
  { label: "All rooms", value: null },
  { label: "Single room", value: "single_room" },
  { label: "Shared room", value: "shared_room" },
  { label: "Private room", value: "private_room" },
  { label: "Entire PG", value: "entire_pg" },
];

const BEDS = [
  { label: "Any", value: null },
  { label: "1", value: 1 },
  { label: "2", value: 2 },
  { label: "3", value: 3 },
  { label: "4+", value: 4 },
];

const PRICE_PRESETS = [
  { label: "Under ₹5k/mo", min: null, max: 5000 },
  { label: "₹5k–₹10k/mo", min: 5000, max: 10000 },
  { label: "₹10k–₹20k/mo", min: 10000, max: 20000 },
  { label: "Above ₹20k/mo", min: 20000, max: null },
];

const FOOD_OPTIONS: { label: string; value: boolean | null }[] = [
  { label: "Any", value: null },
  { label: "Included", value: true },
  { label: "Not included", value: false },
];

const PREFERENCE_OPTIONS: { label: string; value: GenderPreference }[] = [
  { label: "Any PG", value: null },
  { label: "Women only", value: "female" },
  { label: "Men only", value: "male" },
];

const SORT_OPTIONS: { label: string; value: PropertySort }[] = [
  { label: "Newest", value: "newest" },
  { label: "Rent: low to high", value: "rent_low_to_high" },
  { label: "Rent: high to low", value: "rent_high_to_low" },
];

const chip = (active: boolean) =>
  `min-h-12 flex-row items-center gap-1.5 px-4 py-2 rounded-full border ${
    active ? "bg-mint border-secondary" : "bg-surface border-border"
  }`;

const chipText = (active: boolean) =>
  `text-sm font-semibold ${active ? "text-primary" : "text-body"}`;

export default function FilterModal({
  visible,
  onClose,
}: {
  visible: boolean;
  onClose: () => void;
}) {
  const {
    type,
    bedrooms,
    minPrice,
    maxPrice,
    foodIncluded,
    genderPreference,
    acIncluded,
    nearMetro,
    sortBy,
    setType,
    setBedrooms,
    setMinPrice,
    setMaxPrice,
    setFoodIncluded,
    setGenderPreference,
    setAcIncluded,
    setNearMetro,
    setSortBy,
    resetFacets,
  } = useFilterStore();

  const [priceDraft, setPriceDraft] = useState<{
    baseMin: number | null;
    baseMax: number | null;
    localMin: string;
    localMax: string;
  } | null>(null);
  const [facetDraft, setFacetDraft] = useState<{
    baseKey: string;
    type: PropertyType;
    bedrooms: number | null;
    foodIncluded: boolean | null;
    genderPreference: GenderPreference;
    acIncluded: boolean;
    nearMetro: boolean;
    sortBy: PropertySort;
  } | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const appliedFacetKey = JSON.stringify([
    type,
    bedrooms,
    foodIncluded,
    genderPreference,
    acIncluded,
    nearMetro,
    sortBy,
  ]);
  const currentFacetDraft =
    facetDraft?.baseKey === appliedFacetKey
      ? facetDraft
      : {
          baseKey: appliedFacetKey,
          type,
          bedrooms,
          foodIncluded,
          genderPreference,
          acIncluded,
          nearMetro,
          sortBy,
        };
  const currentDraft =
    priceDraft?.baseMin === minPrice && priceDraft?.baseMax === maxPrice
      ? priceDraft
      : null;

  const updateFacetDraft = (
    values: Partial<
      Pick<
        typeof currentFacetDraft,
        | "type"
        | "bedrooms"
        | "foodIncluded"
        | "genderPreference"
        | "acIncluded"
        | "nearMetro"
        | "sortBy"
      >
    >
  ) => {
    setFacetDraft({ ...currentFacetDraft, ...values });
  };
  const localMin =
    currentDraft?.localMin ?? (minPrice !== null ? String(minPrice) : "");
  const localMax =
    currentDraft?.localMax ?? (maxPrice !== null ? String(maxPrice) : "");

  const setLocalMin = (value: string) => {
    setPriceDraft({
      baseMin: minPrice,
      baseMax: maxPrice,
      localMin: value,
      localMax,
    });
    setPriceError(null);
  };
  const setLocalMax = (value: string) => {
    setPriceDraft({
      baseMin: minPrice,
      baseMax: maxPrice,
      localMin,
      localMax: value,
    });
    setPriceError(null);
  };

  const activeCount = [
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

  const handleClose = () => {
    setPriceDraft(null);
    setFacetDraft(null);
    setPriceError(null);
    onClose();
  };

  const handleApply = () => {
    const min = localMin.trim() ? Number(localMin) : null;
    const max = localMax.trim() ? Number(localMax) : null;

    if (
      (min !== null && (!Number.isFinite(min) || min < 0)) ||
      (max !== null && (!Number.isFinite(max) || max < 0))
    ) {
      setPriceError("Enter rent amounts of ₹0 or more.");
      return;
    }
    if (min !== null && max !== null && min > max) {
      setPriceError("Minimum rent must not be higher than maximum rent.");
      return;
    }

    setPriceError(null);
    setType(currentFacetDraft.type);
    setBedrooms(currentFacetDraft.bedrooms);
    setMinPrice(min);
    setMaxPrice(max);
    setFoodIncluded(currentFacetDraft.foodIncluded);
    setGenderPreference(currentFacetDraft.genderPreference);
    setAcIncluded(currentFacetDraft.acIncluded);
    setNearMetro(currentFacetDraft.nearMetro);
    setSortBy(currentFacetDraft.sortBy);
    handleClose();
  };

  const handleReset = () => {
    setPriceDraft(null);
    setPriceError(null);
    setFacetDraft(null);
    resetFacets();
    handleClose();
  };

  const shadow = {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleClose}
    >
      <View className="flex-1 bg-canvas">
        {/* Header */}
        <View className="flex-row items-center justify-between px-5 pt-6 pb-4 bg-surface border-b border-border">
          <TouchableOpacity onPress={handleClose} className="min-h-12 min-w-12 items-center justify-center">
            <Ionicons name="close" size={22} color={THEME.heading} />
          </TouchableOpacity>
          <Text className="text-lg font-bold text-heading">Filters</Text>
          <TouchableOpacity onPress={handleReset} className="min-h-12 min-w-12 items-center justify-center">
            <Text className="text-primary font-semibold text-sm">Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Room Type */}
          <Text className="text-base font-bold text-heading mb-3">
            Room Type
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {TYPES.map((item) => (
              <TouchableOpacity
                key={String(item.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: currentFacetDraft.type === item.value }}
                onPress={() => updateFacetDraft({ type: item.value })}
                className={chip(currentFacetDraft.type === item.value)}
                style={shadow}
              >
                {currentFacetDraft.type === item.value && <Ionicons name="checkmark" size={16} color={THEME.primary} />}
                <Text className={chipText(currentFacetDraft.type === item.value)}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Bedrooms */}
          <Text className="text-base font-bold text-heading mb-3">
            Bedrooms at the property
          </Text>
          <View className="flex-row gap-2 mb-6">
            {BEDS.map((item) => (
              <TouchableOpacity
                key={String(item.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: currentFacetDraft.bedrooms === item.value }}
                onPress={() => updateFacetDraft({ bedrooms: item.value })}
                className={`flex-1 items-center py-3 rounded-2xl border ${
                  currentFacetDraft.bedrooms === item.value
                    ? "bg-mint border-secondary"
                    : "bg-surface border-border"
                }`}
                style={shadow}
              >
                <Text
                  className={`text-sm font-bold ${
                    currentFacetDraft.bedrooms === item.value ? "text-primary" : "text-body"
                  }`}
                >
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text className="text-base font-bold text-heading mb-3">
            Food arrangement
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {FOOD_OPTIONS.map((item) => (
              <TouchableOpacity
                key={String(item.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: currentFacetDraft.foodIncluded === item.value }}
                onPress={() => updateFacetDraft({ foodIncluded: item.value })}
                className={chip(currentFacetDraft.foodIncluded === item.value)}
                style={shadow}
              >
                {currentFacetDraft.foodIncluded === item.value && <Ionicons name="checkmark" size={16} color={THEME.primary} />}
                <Text className={chipText(currentFacetDraft.foodIncluded === item.value)}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text className="text-base font-bold text-heading mb-3">
            PG preference
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-6">
            {PREFERENCE_OPTIONS.map((item) => (
              <TouchableOpacity
                key={String(item.value)}
                accessibilityRole="button"
                accessibilityState={{ selected: currentFacetDraft.genderPreference === item.value }}
                onPress={() => updateFacetDraft({ genderPreference: item.value })}
                className={chip(currentFacetDraft.genderPreference === item.value)}
                style={shadow}
              >
                {currentFacetDraft.genderPreference === item.value && <Ionicons name="checkmark" size={16} color={THEME.primary} />}
                <Text className={chipText(currentFacetDraft.genderPreference === item.value)}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text className="mb-6 -mt-4 text-sm leading-5 text-secondary">
            Gender and amenity details are owner-reported, not independently verified. Women-only and men-only filters include only listings that explicitly state that preference.
          </Text>

          <Text className="text-base font-bold text-heading mb-3">
            Owner-reported amenities
          </Text>
          <View className="flex-row flex-wrap gap-2 mb-2">
            {([
              { label: "AC included", key: "acIncluded" as const, active: currentFacetDraft.acIncluded },
              { label: "Near metro", key: "nearMetro" as const, active: currentFacetDraft.nearMetro },
            ]).map((item) => (
              <TouchableOpacity
                key={item.key}
                accessibilityRole="button"
                accessibilityState={{ selected: item.active }}
                onPress={() => updateFacetDraft({ [item.key]: !item.active })}
                className={chip(item.active)}
                style={shadow}
              >
                {item.active && <Ionicons name="checkmark" size={16} color={THEME.primary} />}
                <Text className={chipText(item.active)}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text className="mb-6 text-sm leading-5 text-secondary">
            Older free-text amenity details are matched cautiously.
          </Text>

          {/* Monthly Rent */}
          <Text className="text-base font-bold text-heading mb-3">
            Monthly Rent (₹)
          </Text>
          <View className="flex-row gap-3 mb-3">
            {[
              {
                label: "Min rent",
                value: localMin,
                onChange: setLocalMin,
                placeholder: "0",
              },
              {
                label: "Max rent",
                value: localMax,
                onChange: setLocalMax,
                placeholder: "Any",
              },
            ].map(({ label, value, onChange, placeholder }) => (
              <View key={label} className="flex-1">
                <Text className="text-xs text-secondary mb-1.5 font-medium">
                  {label}
                </Text>
                <View
                  className="flex-row items-center bg-surface rounded-2xl px-3 border border-border"
                  style={shadow}
                >
                  <Text className="text-secondary text-sm mr-1">₹</Text>
                  <TextInput
                    className="flex-1 py-3 text-heading"
                    placeholder={placeholder}
                    placeholderTextColor={THEME.secondary}
                    keyboardType="numeric"
                    value={value}
                    onChangeText={onChange}
                  />
                </View>
              </View>
            ))}
          </View>
          {priceError && (
            <Text accessibilityRole="alert" className="mb-3 text-sm text-danger">
              {priceError}
            </Text>
          )}

          {/* Price Presets */}
          <View className="flex-row flex-wrap gap-2">
            {PRICE_PRESETS.map((p) => {
              const draftMin = localMin.trim() ? Number(localMin) : null;
              const draftMax = localMax.trim() ? Number(localMax) : null;
              const active = draftMin === p.min && draftMax === p.max;
              return (
                <TouchableOpacity
                  key={p.label}
                  onPress={() => {
                    setLocalMin(p.min ? String(p.min) : "");
                    setLocalMax(p.max ? String(p.max) : "");
                    setPriceError(null);
                  }}
                  className={`px-3 py-1.5 rounded-full border ${
                    active
                      ? "bg-mint border-accent"
                      : "bg-surface border-border"
                  }`}
                >
                  <Text
                    className={`text-xs font-medium ${
                      active ? "text-primary" : "text-secondary"
                    }`}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text className="mt-6 text-base font-bold text-heading mb-3">
            Sort results
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {SORT_OPTIONS.map((item) => (
              <TouchableOpacity
                key={item.value}
                accessibilityRole="button"
                onPress={() => updateFacetDraft({ sortBy: item.value })}
                className={chip(currentFacetDraft.sortBy === item.value)}
                style={shadow}
              >
                <Text className={chipText(currentFacetDraft.sortBy === item.value)}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Apply Button */}
        <View className="px-5 pb-8 pt-4 bg-surface border-t border-border">
          <TouchableOpacity
            onPress={handleApply}
            className="bg-primary rounded-2xl py-4 items-center"
            style={{
              shadowColor: THEME.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
            }}
          >
            <Text className="text-surface font-bold text-base">
              Apply Filters{activeCount > 0 ? ` (${activeCount})` : ""}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
