import { ActivityIndicator, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { COLORS as THEME } from "../../lib/theme";
import { BrandMark } from "./primitives";
import { TYPE } from "./tokens";

export default function LaunchScreen() {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="flex-1 items-center justify-center bg-primary px-6"
      style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
    >
      <BrandMark size={72} />
      <Text className={`mt-4 ${TYPE.title} text-surface`}>Habirove</Text>
      <ActivityIndicator
        accessibilityLabel="Opening Habirove"
        color={THEME.surface}
        style={{ marginTop: 24 }}
      />
    </View>
  );
}
