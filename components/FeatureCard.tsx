import CompareToggle from "./CompareToggle";
import { useRouter } from "expo-router";
import { Image, Text, TouchableOpacity, View } from "react-native";
import { SymbolView } from "expo-symbols";
import type { Property } from "../types/types";
import { formatPrice } from "../lib/utils";

export default function FeaturedCard({ property }: { property: Property }) {
  const router = useRouter();

  return (
    <View className="w-72 mr-4">
    <TouchableOpacity
      onPress={() => router.push(`/(root)/property/${property.id}`)}
      className="rounded-3xl overflow-hidden bg-white"
      style={{
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
        opacity: property.is_sold ? 0.5 : 1,
      }}
    >
      {/* Image */}
      {property.images?.[0] ? (
        <Image
          source={{ uri: property.images[0] }}
          className="w-full h-44"
          resizeMode="cover"
        />
      ) : (
        <View className="w-full h-44 bg-gray-100 items-center justify-center">
          <Text className="text-sm text-gray-400">Photo unavailable</Text>
        </View>
      )}

      {/* Badge */}
      <View className="absolute top-3 left-3 bg-white/90 px-3 py-1 rounded-full">
        <Text className="text-xs font-semibold text-[#173d32] capitalize">
          {(property.room_type || "Room type not set").replace(/_/g, " ")}
        </Text>
      </View>

      {property.is_sold && (
        <View className="absolute top-3 right-3 bg-red-500 px-3 py-1 rounded-full">
          <Text className="text-xs font-semibold text-white">Unavailable</Text>
        </View>
      )}

      {/* Info */}
      <View className="p-4">
        <Text
          className="text-base font-bold text-gray-800 mb-1"
          numberOfLines={1}
        >
          {property.title}
        </Text>

        <View className="flex-row items-center gap-1 mb-3">
          <SymbolView
            name={{ ios: "mappin.and.ellipse", android: "location_on" }}
            size={13}
            tintColor="#6B7280"
          />
          <Text className="text-xs text-gray-500" numberOfLines={1}>
            {property.address}, {property.city}
          </Text>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-[#173d32] font-bold text-base">
            {typeof property.monthly_rent === "number" ? `${formatPrice(property.monthly_rent)}/mo` : "Rent not set"}
          </Text>
          <View className="flex-row items-center gap-3">
            <View className="flex-row items-center gap-1">
              <SymbolView
                name={{ ios: "bed.double", android: "bed" }}
                size={13}
                tintColor="#6B7280"
              />
              <Text className="text-xs text-gray-500">{property.bedrooms}</Text>
            </View>
            <View className="flex-row items-center gap-1">
              <SymbolView
                name={{ ios: "shower", android: "bathtub" }}
                size={13}
                tintColor="#6B7280"
              />
              <Text className="text-xs text-gray-500">
                {property.bathrooms}
              </Text>
            </View>
          </View>
        </View>
        <Text className="mt-2 text-xs text-gray-600">
          {property.food_included === true ? "Food included" : property.food_included === false ? "Food not included" : "Food not specified"} · Deposit: {typeof property.security_deposit === "number" ? formatPrice(property.security_deposit) : "Not specified"}
        </Text>
      </View>
    </TouchableOpacity>
    <View className="mt-2"><CompareToggle property={property} /></View>
    </View>
  );
}