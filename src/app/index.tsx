import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { ActivityIndicator, Image, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFilterStore } from "../../store/filterStore";
import { openEnquiry } from "../../lib/housingLinks";

export default function WelcomeScreen() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();
  if (!isLoaded) return <View className="flex-1 items-center justify-center bg-[#FBF9F4]"><ActivityIndicator accessibilityLabel="Opening Habirove" color="#173D32" /></View>;
  if (isSignedIn) return <Redirect href="/(root)/(tabs)" />;

  const browse = (locality: string) => {
    const filters = useFilterStore.getState();
    filters.resetFilters();
    filters.setSearch(locality);
    router.push("/(root)/(tabs)/search");
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]">
      <ScrollView contentContainerStyle={{ padding: 24, maxWidth: 560, width: "100%", alignSelf: "center" }}>
        <View className="mb-10 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2"><Image source={require("../../assets/images/habirove-icon.png")} className="h-11 w-11 rounded-xl" /><Text className="text-2xl font-bold text-[#173D32]">Habirove</Text></View>
          <TouchableOpacity accessibilityRole="button" onPress={() => router.push("/sign-in")} className="min-h-12 justify-center px-2"><Text className="font-semibold text-[#173D32] underline">Sign in</Text></TouchableOpacity>
        </View>
        <Text className="text-sm font-semibold text-[#80591E]">Delhi · Student housing</Text>
        <Text accessibilityRole="header" className="mt-2 text-4xl font-bold leading-tight text-[#162D26]">Find a PG near campus.</Text>
        <Text className="mb-6 mt-3 text-base leading-6 text-[#53645A]">Compare the monthly rent, move-in deposit and meals before you arrange a visit.</Text>
        <TouchableOpacity accessibilityRole="button" onPress={() => browse("")} className="min-h-14 flex-row items-center justify-between rounded-xl bg-[#173D32] px-5"><Text className="text-base font-bold text-white">Explore PGs</Text><Ionicons name="arrow-forward" color="white" size={21} /></TouchableOpacity>
        <Text className="mb-7 mt-2 text-sm text-[#53645A]">Browse and enquire without an account.</Text>
        <Text accessibilityRole="header" className="mb-2 text-lg font-bold text-[#173D32]">Near NSUT main campus</Text>
        {["Dwarka", "Kakrola"].map(area => (
          <TouchableOpacity key={area} accessibilityRole="button" accessibilityLabel={`Find PGs in ${area}`} onPress={() => browse(area)} className="min-h-14 flex-row items-center justify-between border-t border-[#CECBBE]">
            <Text className="text-base text-[#173D32]">{area}</Text><Ionicons name="chevron-forward" color="#53645A" size={17} />
          </TouchableOpacity>
        ))}
        <View className="mt-8 border-t border-[#CECBBE] pt-4">
          <Text className="text-base font-semibold text-[#173D32]">Interested in tiffin?</Text>
          <Text className="mt-1 text-sm leading-5 text-[#53645A]">We’re collecting building requests for a future dinner service.</Text>
          <TouchableOpacity accessibilityRole="button" onPress={() => void openEnquiry("tiffin")} className="min-h-12 justify-center"><Text className="font-semibold text-[#173D32] underline">Request tiffin for my building</Text></TouchableOpacity>
        </View>
        <View className="mt-4 flex-row flex-wrap gap-4">{([{ label: "Terms of use", path: "/terms-of-use" }, { label: "Privacy", path: "/privacy-policy" }] as const).map(item => <TouchableOpacity key={item.path} accessibilityRole="link" onPress={() => router.push(item.path)} className="min-h-12 justify-center"><Text className="text-sm text-[#53645A] underline">{item.label}</Text></TouchableOpacity>)}</View>
      </ScrollView>
    </SafeAreaView>
  );
}
