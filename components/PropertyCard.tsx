import { COLORS as THEME } from "../lib/theme";
import {
  readLocalProductData,
  toggleGuestSaved,
} from "../lib/localProductStorage";
import CompareToggle from "./CompareToggle";
import ListingSummary from "./ListingSummary";
import { useSavedProperty } from "../hooks/useSavedProperty";
import { useAuth } from "@clerk/expo";
import type { Property } from "../types/types";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  TouchableOpacity,
  View,
} from "react-native";

export default function PropertyCard({
  property,
  onUnsave,
  showSave = true,
  showCompare = true,
}: {
  property: Property;
  onUnsave?: () => void;
  showSave?: boolean;
  showCompare?: boolean;
}) {
  const router = useRouter();
  const { userId } = useAuth();
  const { isSaved, saveLoading, toggleSave } = useSavedProperty(
    property.id,
    onUnsave
  );
  const [guestSaved, setGuestSaved] = useState(false);
  const saved = userId ? isSaved : guestSaved;

  useEffect(() => {
    if (userId) return undefined;

    let isCurrent = true;
    void readLocalProductData()
      .then(({ data }) => {
        if (isCurrent) {
          setGuestSaved(data.guestSaved.some((item) => item.id === property.id));
        }
      })
      .catch((error: unknown) => {
        console.error("Could not read the guest shortlist:", error);
      });

    return () => {
      isCurrent = false;
    };
  }, [property.id, userId]);

  const handleToggleSave = async () => {
    if (!userId) {
      try {
        const { data } = await toggleGuestSaved(property);
        const nextSaved = data.guestSaved.some((item) => item.id === property.id);
        setGuestSaved(nextSaved);
        if (!nextSaved) onUnsave?.();
      } catch (error) {
        console.error("Could not update the guest shortlist:", error);
        Alert.alert("Unable to save this place", "Please try again.");
      }
      return;
    }

    try {
      await toggleSave();
    } catch (error) {
      console.error("Failed to update saved property:", error);
      Alert.alert(
        "Unable to update saved properties",
        error instanceof Error ? error.message : "Please try again."
      );
    }
  };

  return (
    <View className="mb-4 overflow-hidden rounded-3xl border border-border bg-surface">
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`View ${property.title}`}
        onPress={() => router.push(`/(root)/property/${property.id}`)}
        activeOpacity={0.85}
      >
        <ListingSummary property={property} />
      </TouchableOpacity>
      {(showCompare || showSave) && (
        <View
          className={`flex-row items-center gap-3 border-t border-border px-4 py-2 ${
            showCompare ? "" : "justify-end"
          }`}
        >
          {showCompare && (
            <View className="flex-1">
              <CompareToggle property={property} />
            </View>
          )}
          {showSave && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={saved ? "Remove saved property" : "Save property"}
              accessibilityState={{ selected: saved, disabled: Boolean(userId && saveLoading) }}
              onPress={handleToggleSave}
              disabled={Boolean(userId && saveLoading)}
              className="min-h-12 min-w-12 items-center justify-center rounded-xl border border-border"
            >
              <Ionicons name={saved ? "heart" : "heart-outline"} size={22} color={saved ? THEME.danger : THEME.primary} />
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}
