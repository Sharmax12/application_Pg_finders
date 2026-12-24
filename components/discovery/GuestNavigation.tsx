import Ionicons from "@expo/vector-icons/Ionicons";
import { Pressable, Text, View } from "react-native";
import { COLORS as THEME } from "../../lib/theme";
import { SPACE } from "./tokens";

type Props = {
  bottomInset: number;
  onSearch: () => void;
  onMeals: () => void;
  onSaved: () => void;
  onSignIn: () => void;
};

export default function GuestNavigation({
  bottomInset,
  onSearch,
  onMeals,
  onSaved,
  onSignIn,
}: Props) {
  const items = [
    { label: "Home", icon: "home-outline", selected: true, onPress: undefined },
    {
      label: "Search",
      icon: "search-outline",
      selected: false,
      onPress: onSearch,
    },
    {
      label: "Meals",
      icon: "restaurant-outline",
      selected: false,
      onPress: onMeals,
    },
    {
      label: "Saved",
      icon: "heart-outline",
      selected: false,
      onPress: onSaved,
    },
    {
      label: "Sign in",
      icon: "person-outline",
      selected: false,
      onPress: onSignIn,
    },
  ] as const;

  return (
    <View
      className="flex-row border-t border-border bg-surface"
      style={{ paddingBottom: Math.max(bottomInset, SPACE.xs) }}
    >
      {items.map((item) => {
        const color = item.selected ? THEME.primary : THEME.secondary;
        return (
          <Pressable
            key={item.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: item.selected }}
            onPress={item.onPress}
            className="min-h-14 flex-1 items-center justify-center gap-1 active:opacity-70"
          >
            <Ionicons
              name={item.icon}
              size={22}
              color={color}
              accessible={false}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <Text className="text-xs font-medium" style={{ color }}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
