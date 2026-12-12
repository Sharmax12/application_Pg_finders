import { Alert, Text, TouchableOpacity } from "react-native";
import { useHidden, changeHidden } from "../store/hiddenListings";
export default function HiddenReset() {
  const count = useHidden((s) => s.keys.length);
  if (!count) return null;
  return (
    <TouchableOpacity
      className="min-h-12 justify-center"
      accessibilityRole="button"
      onPress={() =>
        Alert.alert(
          "Restore hidden rooms?",
          "All publishers and rooms hidden on this device will be visible again.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Restore",
              onPress: () =>
                void changeHidden().catch(() =>
                  Alert.alert(
                    "Restored for this session",
                    "The app couldn’t update device storage.",
                  ),
                ),
            },
          ],
        )
      }
    >
      <Text className="font-semibold text-[#173D32] underline">
        Restore hidden rooms and publishers ({count})
      </Text>
    </TouchableOpacity>
  );
}
