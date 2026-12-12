import { useState } from "react";
import { Image, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { brand } from "../src/brand";
import { formatPrice } from "../lib/utils";
import type { Property } from "../types/types";

const c = brand.colors;
const amount = (value: number | null) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? formatPrice(value) : null;

function ListingPhoto({ uri, title }: { uri?: string; title: string }) {
  const [failed, setFailed] = useState(false);
  return uri && !failed ? (
    <Image source={{ uri }} onError={() => setFailed(true)} accessibilityLabel={`Photo of ${title}`} className="h-44 w-full" resizeMode="cover" />
  ) : (
    <View className="h-44 w-full items-center justify-center gap-2 bg-[#F5F0E6]">
      <Ionicons name="image-outline" size={28} color={c.muted} />
      <Text className="text-xs text-[#65716A]">Photo unavailable</Text>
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
        <View className="absolute left-3 top-3 rounded-full bg-[#FFFDF8] px-3 py-2">
          <Text className="text-xs font-semibold capitalize text-[#173D32]">{room}</Text>
        </View>
      </View>
      <View className="gap-3 p-4">
        <View>
          <Text className="text-lg font-bold text-[#162D26]" numberOfLines={2}>{property.title}</Text>
          <View className="mt-1 flex-row items-center gap-1">
            <Ionicons name="location-outline" size={15} color={c.muted} />
            <Text className="flex-1 text-xs text-[#65716A]" numberOfLines={2}>{location}</Text>
          </View>
        </View>
        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <Text className="text-xl font-bold text-[#173D32]">{rent ?? "Rent not set"}{rent !== null && <Text className="text-xs font-medium text-[#65716A]"> /mo</Text>}</Text>
          {property.is_sold && <Text className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700">Unavailable</Text>}
        </View>
        <View className="flex-row gap-2">
          <View className="flex-1 rounded-xl bg-[#F5F0E6] p-3">
            <Text className="text-xs text-[#65716A]">Security deposit</Text>
            <Text className="mt-1 text-sm font-semibold text-[#162D26]">{deposit ?? "Not specified"}</Text>
          </View>
          <View className="flex-1 rounded-xl bg-[#F5F0E6] p-3">
            <Text className="text-xs text-[#65716A]">Meals</Text>
            <Text className="mt-1 text-sm font-semibold text-[#162D26]">{food}</Text>
          </View>
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="text-sm font-semibold text-[#173D32]">View details</Text>
          <Ionicons name="arrow-forward" size={18} color={c.forest} />
        </View>
      </View>
    </View>
  );
}
