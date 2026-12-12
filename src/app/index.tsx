import { useEffect, useState } from "react";
import DelhiPicker from "../../components/DelhiPicker";
import { useAuth } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFilterStore } from "../../store/filterStore";
import { openEnquiry } from "../../lib/housingLinks";

export default function WelcomeScreen() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();
  const [delayed, setDelayed] = useState(false);
  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setDelayed(true), 6500);
    return () => clearTimeout(timer);
  }, [isLoaded]);
  if (!isLoaded)
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#FBF9F4] px-6">
        <ActivityIndicator
          accessibilityLabel="Opening Habirove"
          color="#173D32"
        />
        {delayed && (
          <>
            <Text className="mt-4 text-center text-base text-[#46564D]">
              We’re still connecting. You can compare two quotes while you wait.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              className="mt-3 min-h-12 justify-center"
              onPress={() => router.push("/budget")}
            >
              <Text className="font-semibold text-[#173D32] underline">
                Compare rent quotes
              </Text>
            </TouchableOpacity>
          </>
        )}
      </SafeAreaView>
    );
  if (isSignedIn) return <Redirect href="/(root)/(tabs)" />;

  const browse = (locality: string) => {
    const filters = useFilterStore.getState();
    filters.resetFilters();
    filters.setSearch(locality);
    router.push("/(root)/(tabs)/search");
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]">
      <ScrollView
        contentContainerStyle={{
          padding: 24,
          maxWidth: 560,
          width: "100%",
          alignSelf: "center",
        }}
      >
        <View className="mb-10 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Image
              source={require("../../assets/images/habirove-icon.png")}
              style={{ width: 44, height: 44, borderRadius: 12 }}
            />
            <Text className="text-2xl font-bold text-[#173D32]">Habirove</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            className="min-h-12 justify-center px-2"
          >
            <Text className="font-semibold text-[#173D32] underline">
              Sign in
            </Text>
          </TouchableOpacity>
        </View>
        <Text className="text-sm font-semibold text-[#80591E]">
          Delhi · Student housing
        </Text>
        <Text
          accessibilityRole="header"
          className="mt-2 text-4xl font-bold leading-tight text-[#162D26]"
        >
          Where in Delhi?
        </Text>
        <Text className="mb-6 mt-3 text-base leading-6 text-[#53645A]">
          Search by campus or locality. Compare the cost of living there,
          including food and the commute.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => browse("")}
          className="min-h-14 flex-row items-center justify-between rounded-xl bg-[#173D32] px-5"
        >
          <Text className="text-base font-bold text-white">
            Search Delhi PGs
          </Text>
          <Ionicons name="arrow-forward" color="white" size={21} />
        </TouchableOpacity>
        <Text className="mb-3 mt-2 text-sm text-[#53645A]">
          Browse and enquire without an account.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => router.push("/budget")}
          className="mb-3 min-h-14 justify-center border-y border-[#D0D2C7] py-3"
        >
          <Text className="text-base font-bold text-[#173D32]">
            Compare two rent quotes
          </Text>
          <Text className="text-sm text-[#53645A]">
            Monthly cost and first month with deposit
          </Text>
        </TouchableOpacity>
        <DelhiPicker onChoose={browse} />
        <View className="mt-2 border-t border-[#CECBBE] pt-4">
          <Text className="text-base font-semibold text-[#173D32]">
            Interested in tiffin?
          </Text>
          <Text className="mt-1 text-sm leading-5 text-[#53645A]">
            Tell us your building and preferred nights per week. Dinner service
            is still being planned.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => void openEnquiry("tiffin")}
            className="min-h-12 justify-center"
          >
            <Text className="font-semibold text-[#173D32] underline">
              Request tiffin updates
            </Text>
          </TouchableOpacity>
        </View>
        <View className="mt-4 flex-row flex-wrap gap-4">
          {(
            [
              { label: "Terms of use", path: "/terms-of-use" },
              { label: "Privacy", path: "/privacy-policy" },
            ] as const
          ).map((item) => (
            <TouchableOpacity
              key={item.path}
              accessibilityRole="link"
              onPress={() => router.push(item.path)}
              className="min-h-12 justify-center"
            >
              <Text className="text-sm text-[#53645A] underline">
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
