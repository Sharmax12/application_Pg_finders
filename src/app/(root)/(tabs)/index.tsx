import {hidden,useHidden} from "../../../../store/hiddenListings";
import DelhiPicker from "../../../../components/DelhiPicker";
import {cityFilter} from "../../../../lib/delhi";
import { openEnquiry } from "../../../../lib/housingLinks";
import CompareTray from "../../../../components/CompareTray";
import FeaturedCard from "../../../../components/FeatureCard";
import PropertyCard from "../../../../components/PropertyCard";
import { useFilterStore } from "../../../../store/filterStore";
import { supabase } from "../../../../lib/superbase";
import { PROPERTY_COLUMNS, type Property } from "../../../../types/types";
import { useUser } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type HomeQueryResult = {
  data: Property[] | null;
  error: unknown;
};

async function firstHomePage(query: unknown): Promise<HomeQueryResult> {
  const pageable = query as { range?: (from: number, to: number) => unknown };
  const request =
    typeof pageable.range === "function" ? pageable.range(0, 7) : query;
  return (await request) as HomeQueryResult;
}

export default function HomeScreen() {
  const exclusions = useHidden(state=>state.keys);
  const { user } = useUser();
  const router = useRouter();

  const [featured, setFeatured] = useState<Property[]>([]);
  const [recommended, setRecommended] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;

      const fetchProperties = async () => {
        setLoading(true);
        setError(null);

        try {
          const featuredQuery = supabase
              .from("properties")
              .select(PROPERTY_COLUMNS)
              .eq("is_featured", true)
              .eq("is_sold", false)
              .or(cityFilter)
              .not("monthly_rent", "is", null)
              .order("created_at", { ascending: false });
          const recommendedQuery = supabase
              .from("properties")
              .select(PROPERTY_COLUMNS)
              .eq("is_featured", false)
              .eq("is_sold", false)
              .or(cityFilter)
              .not("monthly_rent", "is", null)
              .order("created_at", { ascending: false });
          const [featuredResult, recommendedResult] = await Promise.all([
            firstHomePage(featuredQuery),
            firstHomePage(recommendedQuery),
          ]);

          if (featuredResult.error) {
            throw featuredResult.error;
          }
          if (recommendedResult.error) {
            throw recommendedResult.error;
          }

          if (isCurrent) {
            setFeatured(featuredResult.data ?? []);
            setRecommended(recommendedResult.data ?? []);
          }
        } catch (fetchError) {
          console.error("Failed to fetch home properties:", {
            retryCount,
            error: fetchError,
          });
          if (isCurrent) {
            setError("Unable to load properties. Please try again.");
          }
        } finally {
          if (isCurrent) {
            setLoading(false);
          }
        }
      };

      void fetchProperties();

      return () => {
        isCurrent = false;
      };
    }, [retryCount])
  );

  const openPreset = (preset: "budget" | "food" | "private" | "shared" | "all") => {
    const filters = useFilterStore.getState();
    filters.resetFilters();
    if (preset === "budget") filters.setMaxPrice(10000);
    if (preset === "food") filters.setFoodIncluded(true);
    if (preset === "private") filters.setType("private_room");
    if (preset === "shared") filters.setType("shared_room");
    router.push("/(root)/(tabs)/search");
  };

  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]">
      <FlatList
        data={recommended.filter(row=>!hidden(row,exclusions))}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            {/* Header */}
            <View className="flex-row items-center justify-between px-5 pt-4 pb-5">
              <View className="flex-row items-center gap-2">
                <Image source={require("../../../../assets/images/habirove-icon.png")} style={{ width: 40, height: 40, borderRadius: 12 }} accessibilityLabel="Habirove logo" />
                <Text className="text-xl font-extrabold text-[#173d32]">Habirove</Text>
              </View>
              {user ? (
                <View className="min-w-0 flex-1 items-end">
                  <Text className="text-[#65716A] text-xs">Signed in as</Text>
                  <Text className="text-[#162D26] text-base font-bold" numberOfLines={1}>
                    {user.firstName ?? "Welcome"}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => router.push("/sign-in")}
                  className="min-h-12 justify-center rounded-xl bg-[#F5F0E6] px-4"
                >
                  <Text className="font-semibold text-[#173d32]">Sign in</Text>
                </TouchableOpacity>
              )}
            </View>

            <View className="mx-5 mb-4 border-t border-[#CECBBE] pt-4">
              <Text accessibilityRole="header" className="text-3xl font-bold text-[#173D32]">Find a PG in Delhi</Text>
              <Text className="mt-2 text-base leading-6 text-[#53645A]">Check rent, deposit and meals before you arrange a visit.</Text>
            </View>

            {/* Search Bar */}
            <View
              className="mx-5 mb-6 flex-row items-center gap-3 rounded-2xl bg-[#FFFDF8] px-3 py-2"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.06,
                shadowRadius: 6,
                elevation: 2,
              }}
            >
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Search PGs and neighbourhoods"
                onPress={() => router.push("/(root)/(tabs)/search")}
                className="min-h-12 flex-1 flex-row items-center gap-3 px-1"
              >
                <Ionicons name="search-outline" size={18} color="#9CA3AF" />
                <Text className="flex-1 text-sm text-[#65716A]">
                  Search PGs, neighbourhoods...
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Search PGs with filters"
                onPress={() =>
                  router.push("/(root)/(tabs)/search?openFilters=true")
                }
                className="w-12 h-12 bg-[#173d32] rounded-xl items-center justify-center"
              >
                <Ionicons name="options-outline" size={15} color="white" />
              </TouchableOpacity>
            </View>

            <View className="mx-5 mb-6">
              <Text className="mb-3 text-base font-bold text-[#162D26]">Browse by preference</Text>
              <View className="flex-row flex-wrap gap-2">
                {([
                  { key: "budget", label: "Up to ₹10,000" },
                  { key: "food", label: "Meals included in rent" },
                  { key: "private", label: "Private rooms" },
                  { key: "shared", label: "Shared rooms" },
                ] as const).map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    accessibilityRole="button"
                    accessibilityLabel={item.label}
                    onPress={() => openPreset(item.key)}
                    className="min-h-12 justify-center rounded-full border border-[#E2DBCD] bg-[#F5F0E6] px-4"
                  >
                    <Text className="text-sm font-semibold text-[#173d32]">{item.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View className="mx-5">
              <TouchableOpacity accessibilityRole="button" onPress={()=>router.push("/budget")} className="mb-3 min-h-12 justify-center">
                <Text className="text-base font-bold text-[#173D32] underline">Compare two rent quotes</Text>
              </TouchableOpacity>
              <DelhiPicker onChoose={area=>{
                const store=useFilterStore.getState();
                store.resetFilters();store.setSearch(area);router.push("/(root)/(tabs)/search");
              }}/>
            </View>

            {/* Featured Section */}
            {(loading || error || featured.some(row=>!hidden(row,exclusions))) && <View className="mb-6">
              <Text className="text-[#162D26] text-lg font-bold px-5 mb-4">
                Featured PGs
              </Text>

              {loading ? (
                <ActivityIndicator
                  size="small"
                  color="#173d32"
                  className="py-10"
                />
              ) : error ? (
                <View className="items-center px-5 py-6">
                  <Text className="text-center text-red-600">{error}</Text>
                  <TouchableOpacity
                    onPress={() => {
                      setRetryCount((count) => count + 1);
                    }}
                    className="mt-3 rounded-xl bg-[#173d32] px-4 py-2"
                  >
                    <Text className="font-semibold text-white">Try again</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <FlatList
                  data={featured.filter(row=>!hidden(row,exclusions))}
                  keyExtractor={(item) => item.id}
                  renderItem={({ item }) => <FeaturedCard property={item} />}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ paddingHorizontal: 20 }}
                  ListEmptyComponent={
                    <Text className="px-5 py-6 text-sm text-[#65716A]">
                      New featured PGs will appear here.
                    </Text>
                  }
                />
              )}
            </View>}

            {/* Recommended Header */}
            <View className="mx-5 mb-4 flex-row flex-wrap items-center justify-between">
              <Text className="text-lg font-bold text-[#162D26]">Delhi listings</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => openPreset("all")}>
                <Text className="font-semibold text-[#173d32]">Browse all</Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View className="px-5">
            <PropertyCard property={item} />
          </View>
        )}
        ListFooterComponent={<TouchableOpacity accessibilityRole="button" onPress={() => void openEnquiry("tiffin")} className="mx-5 mt-4 min-h-12 justify-center border-t border-[#CECBBE] py-3"><Text className="text-sm text-[#53645A]">Future dinner service</Text><Text className="font-semibold text-[#173D32] underline">Request tiffin updates</Text></TouchableOpacity>}
        ListEmptyComponent={
          !loading && !error && !featured.some(row=>!hidden(row,exclusions))
            ? () => (
                <View className="items-center py-10">
                  <Text className="text-[#65716A]">No PGs found yet</Text>
                  <Text className="mt-2 px-6 text-center text-sm text-[#65716A]">Tell us which area you want and what you can spend.</Text>
                  <TouchableOpacity accessibilityRole="button" onPress={() => void openEnquiry("housing")} className="mt-2 min-h-12 justify-center px-4"><Text className="font-semibold text-[#173D32] underline">Send a housing enquiry</Text></TouchableOpacity>
                </View>
              )
            : undefined
        }
      />
      <CompareTray />
    </SafeAreaView>
  );
}
