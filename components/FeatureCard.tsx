import CompareToggle from "./CompareToggle";
import ListingSummary from "./ListingSummary";
import { useRouter } from "expo-router";
import { TouchableOpacity, View } from "react-native";
import type { Property } from "../types/types";

export default function FeaturedCard({ property }: { property: Property }) {
  const router = useRouter();
  return (
    <View className="mr-4 w-72 overflow-hidden rounded-3xl border border-[#E2DBCD] bg-[#FFFDF8]">
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`View ${property.title}`} onPress={() => router.push(`/(root)/property/${property.id}`)} activeOpacity={0.85}>
        <ListingSummary property={property} />
      </TouchableOpacity>
      <View className="border-t border-[#E2DBCD] px-4 py-2"><CompareToggle property={property} /></View>
    </View>
  );
}
