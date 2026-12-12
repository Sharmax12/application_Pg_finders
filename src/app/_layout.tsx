import { useEffect } from "react";
import { readHidden, useHidden } from "../../store/hiddenListings";
import { ActivityIndicator, View, Text } from "react-native";
import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { Slot } from "expo-router";
import "../global.css";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

export default function RootLayout() {
  const ready = useHidden((state) => state.ready);
  useEffect(() => {
    void readHidden();
  }, []);
  if (!publishableKey)
    return (
      <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
        <Text>
          Habirove is unavailable in this build. Use habirove.com for housing
          and budget enquiries.
        </Text>
      </View>
    );
  if (!ready)
    return <ActivityIndicator accessibilityLabel="Opening Habirove" />;
  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <Slot />
    </ClerkProvider>
  );
}
