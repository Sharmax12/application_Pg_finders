import { useEffect, useState } from "react";
import { useAuth } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Redirect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import DelhiPicker from "../../components/DelhiPicker";
import PropertyCard from "../../components/PropertyCard";
import { cityFilter } from "../../lib/delhi";
import { openEnquiry, openSafetyChecklist } from "../../lib/housingLinks";
import { queryProperties } from "../../lib/propertyData";
import { ACTIVE_RENTAL_RELATION } from "../../lib/activeRentals";
import { supabase } from "../../lib/superbase";
import { useCampusInventory } from "../../hooks/useCampusInventory";
import { useFilterStore } from "../../store/filterStore";
import type { Property } from "../../types/types";

export default function WelcomeScreen() {
  const { isSignedIn, isLoaded } = useAuth();
  const router = useRouter();
  const [delayed, setDelayed] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [listings, setListings] = useState<Property[]>([]);
  const [listingState, setListingState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [listingRetry, setListingRetry] = useState(0);
  const campusInventory = useCampusInventory();

  useEffect(() => {
    if (isLoaded) return;
    const timer = setTimeout(() => setDelayed(true), 6500);
    return () => clearTimeout(timer);
  }, [isLoaded]);

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    let isCurrent = true;

    const fetchListings = async () => {
      setListingState("loading");
      try {
        const { data, error } = await queryProperties<Property[]>((columns) =>
          supabase
            .from(ACTIVE_RENTAL_RELATION)
            .select(columns)
            .or(cityFilter)
            .order("created_at", { ascending: false })
            .limit(2),
        );

        if (error) throw error;
        if (isCurrent) {
          setListings(data ?? []);
          setListingState("ready");
        }
      } catch (error) {
        console.error("Failed to load welcome listings:", error);
        if (isCurrent) setListingState("error");
      }
    };

    void fetchListings();
    return () => {
      isCurrent = false;
    };
  }, [isLoaded, isSignedIn, listingRetry]);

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
    filters.setSearch(locality.trim());
    router.push("/(root)/(tabs)/search");
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: 28,
          maxWidth: 600,
          width: "100%",
          alignSelf: "center",
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-8 flex-row items-center justify-between">
          <View className="flex-row items-center gap-2">
            <Image
              source={require("../../assets/images/habirove-icon.png")}
              style={{ width: 44, height: 44, borderRadius: 12 }}
              accessibilityLabel="Habirove logo"
            />
            <Text className="text-2xl font-bold text-[#173D32]">Habirove</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            className="min-h-12 justify-center rounded-xl px-3"
          >
            <Text className="font-semibold text-[#173D32]">Sign in</Text>
          </TouchableOpacity>
        </View>

        <Text className="text-sm font-bold text-[#80591E]">
          STUDENT HOUSING · DELHI
        </Text>
        <Text
          accessibilityRole="header"
          className="mt-2 text-4xl font-bold leading-tight text-[#162D26]"
        >
          Find a PG with the real monthly cost.
        </Text>
        <Text className="mb-4 mt-3 text-base leading-6 text-[#46564D]">
          Compare rent, deposit, meals and travel before you visit.
        </Text>

        <View className="mb-2 flex-row items-center rounded-2xl border border-[#89978F] bg-[#FFFDF8] p-1.5">
          <Ionicons
            name="search-outline"
            size={20}
            color="#46564D"
            style={{ marginHorizontal: 10 }}
          />
          <TextInput
            accessibilityLabel="Search by college, area or PG name"
            autoCapitalize="words"
            onChangeText={setSearchText}
            onSubmitEditing={() => browse(searchText)}
            placeholder="Search by college, area or PG name"
            placeholderTextColor="#53645A"
            returnKeyType="search"
            value={searchText}
            className="min-h-12 flex-1 py-2 text-base text-[#162D26]"
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Search Delhi PGs"
            onPress={() => browse(searchText)}
            className="min-h-12 min-w-12 items-center justify-center rounded-xl bg-[#173D32]"
          >
            <Ionicons name="arrow-forward" color="#FFFFFF" size={21} />
          </TouchableOpacity>
        </View>
        <View className="mb-2 flex-row flex-wrap gap-2">
          {["NSUT Dwarka", "Dwarka", "Kakrola"].map((area) => (
            <TouchableOpacity
              key={area}
              accessibilityRole="button"
              accessibilityLabel={`Find PGs in ${area}`}
              onPress={() => browse(area)}
              className="min-h-12 justify-center rounded-full border border-[#89978F] bg-[#FFFDF8] px-4"
            >
              <Text className="font-semibold text-[#173D32]">{area}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text className="mb-5 text-sm text-[#46564D]">
          Browse and enquire without an account.
        </Text>

        <View className="mb-6 rounded-2xl border border-[#D7C79C] bg-[#F5F0E6] p-4">
          <View className="flex-row items-start gap-3">
            <Ionicons
              name="shield-checkmark-outline"
              size={24}
              color="#173D32"
            />
            <View className="flex-1">
              <Text className="text-base font-bold text-[#162D26]">
                Before you visit or pay
              </Text>
              <Text className="mt-1 text-sm leading-5 text-[#34463D]">
                Confirm the address and the renter’s authority, all charges,
                the agreement, exits, locks and emergency contacts. Listings
                are not safety certifications.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            accessibilityRole="link"
            onPress={() => void openSafetyChecklist()}
            className="mt-2 min-h-12 flex-row items-center justify-between"
          >
            <Text className="font-bold text-[#173D32] underline">
              Open the PG safety checklist
            </Text>
            <Ionicons name="arrow-forward" color="#173D32" size={19} />
          </TouchableOpacity>
        </View>

        <View className="mb-3 flex-row flex-wrap items-end justify-between gap-2">
          <View className="flex-1">
            <Text
              accessibilityRole="header"
              className="text-xl font-bold text-[#162D26]"
            >
              Rooms to explore
            </Text>
            <Text className="mt-1 text-sm leading-5 text-[#46564D]">
              Live Delhi listings, with photos and details where available.
            </Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => browse("")}
            className="min-h-12 justify-center px-2"
          >
            <Text className="font-bold text-[#173D32] underline">
              Browse all
            </Text>
          </TouchableOpacity>
        </View>
        {listingState === "loading" ? (
          <ActivityIndicator
            accessibilityLabel="Loading Delhi listings"
            color="#173D32"
            className="py-8"
          />
        ) : listingState === "error" ? (
          <View className="mb-4 rounded-2xl border border-[#D7D7CB] bg-[#FFFDF8] p-4">
            <Text className="text-sm leading-5 text-[#34463D]">
              Current listings could not be loaded.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setListingRetry((count) => count + 1)}
              className="min-h-12 justify-center self-start"
            >
              <Text className="font-bold text-[#173D32] underline">
                Try again
              </Text>
            </TouchableOpacity>
          </View>
        ) : listings.length ? (
          listings.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))
        ) : (
          <View className="mb-4 rounded-2xl border border-[#D7D7CB] bg-[#FFFDF8] p-4">
            <Text className="font-semibold text-[#162D26]">
              No current room listings to feature.
            </Text>
            <Text className="mt-1 text-sm leading-5 text-[#46564D]">
              Open live search to check what is available. We don’t use stock
              room photos.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => browse("")}
              className="min-h-12 justify-center self-start"
            >
              <Text className="font-bold text-[#173D32] underline">
                Search Delhi PGs
              </Text>
            </TouchableOpacity>
          </View>
        )}
        <Text className="mb-6 text-xs leading-5 text-[#46564D]">
          Listing details and availability can change. Confirm the room,
          charges and commute directly before paying.
        </Text>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => router.push("/budget")}
          className="mb-6 rounded-3xl bg-[#173D32] p-5"
        >
          <Text className="text-sm font-bold uppercase tracking-wide text-[#F0D8A5]">
            Compare two rent quotes
          </Text>
          <Text className="mt-2 text-xl font-bold leading-7 text-white">
            A lower rent may not mean a lower monthly cost.
          </Text>
          <View className="mt-4 flex-row gap-2">
            <View className="min-h-16 flex-1 justify-center rounded-xl bg-[#FFFDF8] px-3">
              <Text className="text-xs font-semibold text-[#46564D]">
                Example rent · Room A
              </Text>
              <Text className="mt-1 text-lg font-bold text-[#173D32]">
                ₹8,000 / mo
              </Text>
            </View>
            <View className="min-h-16 flex-1 justify-center rounded-xl bg-[#FFFDF8] px-3">
              <Text className="text-xs font-semibold text-[#46564D]">
                Example rent · Room B
              </Text>
              <Text className="mt-1 text-lg font-bold text-[#173D32]">
                ₹6,500 / mo
              </Text>
            </View>
          </View>
          <Text className="mt-3 text-sm leading-5 text-[#F5F0E6]">
            Example only. Add food, bills, travel and deposit to compare the
            actual numbers you receive.
          </Text>
          <View className="mt-2 min-h-12 flex-row items-center justify-between border-t border-[#82958D]">
            <Text className="font-bold text-white">
              Compare the full monthly cost
            </Text>
            <Ionicons name="arrow-forward" color="#FFFFFF" size={20} />
          </View>
        </TouchableOpacity>

        <DelhiPicker onChoose={browse} {...campusInventory} />

        <View className="mt-1 border-t border-[#CECBBE] pt-4">
          <Text className="text-base font-semibold text-[#173D32]">
            Tiffin service is in planning
          </Text>
          <Text className="mt-1 text-sm leading-5 text-[#46564D]">
            Tell us your building and preferred nights if you’d like an update.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => void openEnquiry("tiffin")}
            className="min-h-12 justify-center self-start"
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
              <Text className="text-sm text-[#46564D] underline">
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View className="flex-row border-t border-[#D7D7CB] bg-[#FFFDF8] px-1">
        {(
          [
            {
              label: "Search",
              icon: "search-outline",
              onPress: () => router.push("/(root)/(tabs)/search"),
            },
            {
              label: "Compare",
              icon: "swap-horizontal-outline",
              onPress: () => router.push("/budget"),
            },
            {
              label: "Saved",
              icon: "heart-outline",
              onPress: () => router.push("/(root)/(tabs)/saved"),
            },
            {
              label: "Account",
              icon: "person-outline",
              onPress: () => router.push("/sign-in"),
            },
          ] as const
        ).map((item) => (
          <TouchableOpacity
            key={item.label}
            accessibilityRole="button"
            onPress={item.onPress}
            className="min-h-14 flex-1 items-center justify-center gap-1"
          >
            <Ionicons name={item.icon} size={19} color="#173D32" />
            <Text className="text-xs font-semibold text-[#173D32]">
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}
