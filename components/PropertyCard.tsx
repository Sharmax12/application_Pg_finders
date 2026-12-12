import { rememberSave } from "../lib/saveIntent";
import CompareToggle from "./CompareToggle";
import ListingSummary from "./ListingSummary";
import { useSavedProperty } from "../hooks/useSavedProperty";
import { useAuth } from "@clerk/expo";
import type { Property } from "../types/types";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import {
  Alert,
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
          { text: "Sign in", onPress: async () => {
            await rememberSave(property.id);
            router.push({ pathname: "/sign-in", params: { returnRoom: property.id } });
          } },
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
    <View className="mb-4 overflow-hidden rounded-3xl border border-[#E2DBCD] bg-[#FFFDF8]">
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`View ${property.title}`}
        onPress={() => router.push(`/(root)/property/${property.id}`)}
        activeOpacity={0.85}
      >
        <ListingSummary property={property} />
      </TouchableOpacity>
      <View className="flex-row items-center gap-3 border-t border-[#E2DBCD] px-4 py-2">
        <View className="flex-1"><CompareToggle property={property} /></View>
        {showSave && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isSaved ? "Remove saved property" : "Save property"}
            accessibilityState={{ selected: isSaved, disabled: saveLoading }}
            onPress={handleToggleSave}
            disabled={saveLoading}
            className="min-h-11 min-w-11 items-center justify-center rounded-xl border border-[#E2DBCD]"
          >
            <Ionicons name={isSaved ? "heart" : "heart-outline"} size={22} color={isSaved ? "#B64040" : "#173D32"} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}
