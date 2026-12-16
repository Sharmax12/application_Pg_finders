import { COLORS as THEME } from "../lib/theme";
import { useState } from "react";
import { Image, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { formatPrice } from "../lib/utils";
import type { Property } from "../types/types";

const amount = (value: number | null) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? formatPrice(value) : null;

function ListingPhoto({ uri, title }: { uri?: string; title: string }) {
  const [failed, setFailed] = useState(false);
  return uri && !failed ? (
    <Image source={{ uri }} onError={() => setFailed(true)} accessibilityLabel={`Photo of ${title}`} className="h-44 w-full" resizeMode="cover" />
  ) : (
    <View className="h-44 w-full items-center justify-center gap-2 bg-canvas">
      <Ionicons name="image-outline" size={28} color={THEME.secondary} />
      <Text className="text-xs text-secondary">Photo unavailable</Text>
    </View>
  );
}

export default function ListingSummary({ property }: { property: Property }) {
  const rent = amount(property.monthly_rent);
  const deposit = amount(property.security_deposit);
  const location = [property.address, property.city].filter(Boolean).join(", ") || "Location not specified";
  const room = property.room_type ? property.room_type.replace(/_/g, " ") : "Room type not set";
  const food = property.food_included === true ? "Included in rent" : property.food_included === false ? "Separate from rent" : "Ask the manager";
  const photo = property.images?.[0];
  return (
    <View>
      <View>
        <ListingPhoto key={photo ?? "no-photo"} uri={photo} title={property.title} />
        <View className="absolute left-3 top-3 rounded-full bg-surface px-3 py-2">
          <Text className="text-xs font-semibold capitalize text-primary">{room}</Text>
        </View>
      </View>
      <View className="gap-3 p-4">
        <View>
          <Text className="text-lg font-bold text-heading" numberOfLines={2}>{property.title}</Text>
          <Text className="mt-1 text-xs text-secondary">Owner-reported details</Text>
          <View className="mt-1 flex-row items-center gap-1">
            <Ionicons name="location-outline" size={15} color={THEME.secondary} />
            <Text className="flex-1 text-xs text-secondary" numberOfLines={2}>{location}</Text>
          </View>
        </View>
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text className="text-xl font-bold text-primary">{rent ?? "Rent not set"}{rent !== null && <Text className="text-xs font-medium text-secondary"> /mo</Text>}</Text>
          {property.is_sold && <Text className="rounded-full bg-danger-surface px-3 py-1 text-xs font-semibold text-danger">Unavailable</Text>}
        </View>
        <View className="flex-row gap-2">
          <View className="flex-1 rounded-xl bg-canvas p-3">
            <Text className="text-xs text-secondary">Security deposit</Text>
            <Text className="mt-1 text-sm font-semibold text-heading">{deposit ?? "Not specified"}</Text>
          </View>
          <View className="flex-1 rounded-xl bg-canvas p-3">
            <Text className="text-xs text-secondary">Meals</Text>
            <Text className="mt-1 text-sm font-semibold text-heading">{food}</Text>
          </View>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-primary">View details</Text>
          <Ionicons name="arrow-forward" size={18} color={THEME.primary} />
        </View>
      </View>
    </View>
  );
}
