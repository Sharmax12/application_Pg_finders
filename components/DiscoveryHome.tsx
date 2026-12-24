import { useCallback } from "react";
import { useAuth } from "@clerk/expo";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFilterStore } from "../store/filterStore";
import GuestNavigation from "./discovery/GuestNavigation";
import { HelpCard, LegalLinks } from "./discovery/HelpSection";
import HeroSection from "./discovery/HeroSection";
import LaunchScreen from "./discovery/LaunchScreen";
import ListingsSection from "./discovery/ListingsSection";
import EverydayServicesSection from "./discovery/EverydayServicesSection";
import { COLUMN, LAYOUT, SPACE } from "./discovery/tokens";
import { useWelcomeListings } from "./discovery/useWelcomeListings";

type Props = {
  embedded?: boolean;
};

export default function DiscoveryHome({ embedded = false }: Props) {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();

  const { listings, state, retry } = useWelcomeListings({
    isLoaded,
    isSignedIn,
    embedded,
  });

  useFocusEffect(
    useCallback(() => {
      if (isLoaded && isSignedIn && !embedded) return;
      setStatusBarStyle("light");
      return () => setStatusBarStyle("auto");
    }, [embedded, isLoaded, isSignedIn]),
  );

  const browse = useCallback(
    (locality: string) => {
      const filters = useFilterStore.getState();
      filters.resetFilters();
      filters.setSearch(locality.trim());
      router.push("/(root)/(tabs)/search");
    },
    [router],
  );

  const openAccount = useCallback(() => {
    router.push(isSignedIn ? "/(root)/(tabs)/profile" : "/sign-in");
  }, [isSignedIn, router]);

  const openMeals = useCallback(() => {
    router.push("/(root)/(tabs)/meals");
  }, [router]);

  const openSaved = useCallback(() => {
    router.push("/(root)/(tabs)/saved");
  }, [router]);

  if (!isLoaded) return <LaunchScreen />;
  if (isSignedIn && !embedded) return <Redirect href="/(root)/(tabs)" />;

  const gutter = Math.max(LAYOUT.gutter, insets.left, insets.right);
  const columnWidth = Math.min(
    Math.max(0, screenWidth - gutter * 2),
    LAYOUT.maxColumn,
  );
  const cardWidth = Math.min(
    Math.round(columnWidth * LAYOUT.cardColumnShare),
    LAYOUT.cardMaxWidth,
  );

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, SPACE.xl),
        }}
      >
        <HeroSection
          isSignedIn={Boolean(isSignedIn)}
          topInset={insets.top}
          gutter={gutter}
          onAccountPress={openAccount}
          onBrowse={browse}
        />

        <View style={{ paddingHorizontal: gutter, paddingTop: SPACE.xl }}>
          <View style={COLUMN}>
            <ListingsSection
              state={state}
              listings={listings}
              cardWidth={cardWidth}
              gutter={gutter}
              onRetry={retry}
              onBrowse={browse}
            />
            <EverydayServicesSection onMeals={openMeals} />
            <HelpCard />
            <LegalLinks />
          </View>
        </View>
      </ScrollView>
      {!isSignedIn && !embedded && (
        <GuestNavigation
          bottomInset={insets.bottom}
          onSearch={() => browse("")}
          onMeals={openMeals}
          onSaved={openSaved}
          onSignIn={openAccount}
        />
      )}
    </View>
  );
}
