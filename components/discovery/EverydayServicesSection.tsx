import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { COLORS as THEME } from "../../lib/theme";

export default function EverydayServicesSection({
  onMeals,
}: {
  onMeals: () => void;
}) {
  return (
    <View className="mt-8">
      <Text className="text-lg font-bold text-heading">
        Everyday services
      </Text>
      <Text className="mt-1 text-sm leading-5 text-secondary">
        More of what makes living away from home work.
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Explore meal plans from local kitchens"
        onPress={onMeals}
        className="mt-3 flex-row items-center gap-4 rounded-2xl border border-border bg-surface p-4 active:opacity-80"
      >
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-mint">
          <Ionicons name="restaurant-outline" size={27} color={THEME.primary} />
        </View>
        <View className="flex-1">
          <Text className="text-base font-bold text-heading">
            Meals from local kitchens
          </Text>
          <Text className="mt-1 text-sm leading-5 text-secondary">
            See local meal plans, price per meal and pause terms before you subscribe.
          </Text>
          <Text className="mt-2 text-sm font-semibold text-primary">
            Explore meal plans
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={19} color={THEME.primary} />
      </Pressable>
    </View>
  );
}
