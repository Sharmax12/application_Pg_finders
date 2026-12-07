import CompareToggle from "./CompareToggle";
import { useSavedProperty } from "../hooks/useSavedProperty";
import { useAuth } from "@clerk/expo";
import { formatPrice } from "../lib/utils";
import type { Property } from "../types/types";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Alert,
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function PropertyCard({
  property,
  onUnsave,
  showSave = false,
}: {
  property: Property;
  onUnsave?: () => void;
  showSave?: boolean;
}) {
  const router = useRouter();
  const { userId } = useAuth();
  const { isSaved, saveLoading, toggleSave } = useSavedProperty(
    property.id,
    onUnsave
  );

  const handleToggleSave = () => {
    if (!userId) {
      Alert.alert(
        "Sign in to save PGs",
        "Create a free account to keep your shortlist.",
        [
          { text: "Not now", style: "cancel" },
          { text: "Sign in", onPress: () => router.push("/sign-in") },
        ]
      );
      return;
    }

    void toggleSave().catch((error) => {
      console.error("Failed to update saved property:", error);
      Alert.alert(
        "Unable to update saved properties",
        error instanceof Error ? error.message : "Please try again."
      );
    });
  };

  return (
    <View
      className="flex-row bg-white rounded-2xl mb-4 overflow-hidden"
      style={{
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 3,
        opacity: property.is_sold ? 0.5 : 1,
      }}
    >
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`View ${property.title}`}
        onPress={() => router.push(`/(root)/property/${property.id}`)}
        className="flex-1 flex-row"
        activeOpacity={0.85}
      >
        {property.images?.[0] ? (
          <Image
            source={{ uri: property.images[0] }}
            className="w-28 h-28"
            resizeMode="cover"
          />
        ) : (
          <View className="w-28 h-28 bg-gray-100 items-center justify-center">
            <Ionicons name="image-outline" size={24} color="#9CA3AF" />
          </View>
        )}

        <View className="flex-1 p-3 justify-between">
          <View>
            <Text
              className="text-sm font-bold text-gray-800 mb-1"
              numberOfLines={1}
            >
              {property.title}
            </Text>
            <View className="flex-row items-center gap-1">
              <Ionicons name="location-outline" size={11} color="#6B7280" />
              <Text className="text-xs text-gray-500" numberOfLines={1}>
                {[property.address, property.city].filter(Boolean).join(", ")}
              </Text>
            </View>
          </View>

          <View className="mt-2 gap-1">
            <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-[#173d32] font-bold text-sm">
              {typeof property.monthly_rent === "number" ? `${formatPrice(property.monthly_rent)}/mo` : "Rent not set"}
            </Text>
            {property.is_sold && (
              <View className="bg-red-50 px-2 py-0.5 rounded-full">
                <Text className="text-red-500 text-xs font-semibold">Unavailable</Text>
              </View>
            )}
            </View>
            <Text className="text-xs text-gray-600 capitalize" numberOfLines={1}>
              {(property.room_type || "Room type not set").replace(/_/g, " ")} · {property.food_included === true ? "Food included" : property.food_included === false ? "Food not included" : "Food not specified"}
            </Text>
            <Text className="text-xs text-gray-600" numberOfLines={1}>
              Deposit: {typeof property.security_deposit === "number" ? formatPrice(property.security_deposit) : "Not specified"}
            </Text>
          </View>
        </View>
      </TouchableOpacity>

      <View className="w-20 justify-center gap-1 p-1">
        <CompareToggle property={property} />
      {showSave && (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={isSaved ? "Remove saved property" : "Save property"}
          onPress={handleToggleSave}
          disabled={saveLoading}
          className="min-h-11 items-center justify-center"
        >
          <Ionicons
            name={isSaved ? "heart" : "heart-outline"}
            size={20}
            color={isSaved ? "#EF4444" : "#9CA3AF"}
          />
        </TouchableOpacity>
      )}
      </View>
    </View>
  );
}
