import { useState } from "react";
import { Text, TouchableOpacity, View, ScrollView } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { campuses, delhiAreas } from "../lib/delhi";

export default function DelhiPicker({
  onChoose,
}: {
  onChoose: (area: string) => void;
}) {
  const [zone, setZone] = useState(0);
  const [byCampus, toggle] = useState(false);
  return (
    <View className="mb-5">
      <View className="flex-row flex-wrap items-center justify-between">
        <Text
          accessibilityRole="header"
          className="text-lg font-bold text-[#162D26]"
        >
          {byCampus ? "Search by campus" : "Explore Delhi"}
        </Text>
        <TouchableOpacity
          className="min-h-12 justify-center"
          accessibilityRole="button"
          onPress={() => toggle(!byCampus)}
        >
          <Text className="font-semibold text-[#80591E] underline">
            {byCampus ? "Browse areas" : "Browse campuses"}
          </Text>
        </TouchableOpacity>
      </View>
      {!byCampus && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 18 }}
        >
          {delhiAreas.map(({ region }, i) => (
            <TouchableOpacity
              key={region}
              onPress={() => setZone(i)}
              accessibilityRole="button"
              accessibilityState={{ selected: zone === i }}
              className={
                zone === i
                  ? "min-h-12 justify-center border-b-2 border-[#173D32]"
                  : "min-h-12 justify-center border-b border-[#E2DBCD]"
              }
            >
              <Text
                className={
                  zone === i ? "font-bold text-[#173D32]" : "text-[#53645A]"
                }
              >
                {region}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
      <Text className="my-2 text-sm leading-5 text-[#53645A]">
        {byCampus
          ? "Search nearby areas. Confirm travel time to your gate."
          : "Search shortcuts only. Room availability varies by area."}
      </Text>
      <View className="flex-row flex-wrap">
        {(byCampus ? campuses.map((c) => c.name) : delhiAreas[zone].places).map(
          (area) => (
            <TouchableOpacity
              key={area}
              accessibilityRole="button"
              accessibilityLabel={"Find PGs in " + area}
              onPress={() => onChoose(area)}
              className="min-h-14 w-1/2 flex-row items-center justify-between border-b border-[#D7D7CB] pr-3"
            >
              <Text className="flex-1 py-2 text-base text-[#173D32]">
                {area}
              </Text>
              <Ionicons name="arrow-forward" color="#53645A" size={16} />
            </TouchableOpacity>
          ),
        )}
      </View>
    </View>
  );
}
