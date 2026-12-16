import { COLORS as THEME } from "../lib/theme";
import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { campuses, delhiAreas } from "../lib/delhi";
import type { CampusInventory } from "../lib/campusInventory";

export default function DelhiPicker({
  onChoose,
  inventory,
  loading,
  error,
  retry,
}: {
  onChoose: (area: string) => void;
  inventory: CampusInventory[] | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}) {
  const [zone, setZone] = useState(0);
  const [byCampus, toggle] = useState(true);
  const [showAllCampuses, setShowAllCampuses] = useState(false);
  const orderedCampuses = inventory ?? campuses.map((campus, initialIndex) => ({
    ...campus,
    count: 0,
    initialIndex,
  }));
  const visibleCampuses = showAllCampuses
    ? orderedCampuses
    : orderedCampuses.slice(0, 4);

  return (
    <View className="mb-6">
      <View className="flex-row flex-wrap items-center justify-between">
        <Text
          accessibilityRole="header"
          className="text-xl font-bold text-heading"
        >
          {byCampus ? "Campuses" : "Explore Delhi by area"}
        </Text>
        <TouchableOpacity
          className="min-h-12 justify-center px-2"
          accessibilityRole="button"
          onPress={() => toggle(!byCampus)}
        >
          <Text className="font-semibold text-primary underline">
            {byCampus ? "Browse areas" : "Browse campuses"}
          </Text>
        </TouchableOpacity>
      </View>

      {byCampus ? (
        <>
          <Text className="mb-3 text-sm leading-5 text-secondary">
            Pick a campus to search nearby areas. Check the actual route before
            you visit.
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {visibleCampuses.map((campus) => {
              const areas = campus.areas.filter(
                (area) => area.toLocaleLowerCase() !== campus.name.toLocaleLowerCase(),
              );
              return (
              <TouchableOpacity
                key={campus.name}
                accessibilityRole="button"
                accessibilityLabel={`Search ${campus.name}${areas.length ? ` in ${areas.join(", ")}` : ""}. ${campus.count} live listings`}
                onPress={() => onChoose(campus.name)}
                className="min-h-20 w-[48%] justify-center rounded-xl border border-border bg-surface px-3 py-2"
              >
                <Text className="font-semibold text-primary" numberOfLines={1}>
                  {campus.name}
                </Text>
                <Text className="mt-1 text-xs text-secondary" numberOfLines={2}>
                  {areas.length ? `Search ${areas.join(", ")}` : "Search this campus"}
                </Text>
                <Text className="mt-1 text-xs font-semibold text-primary">
                  {inventory === null
                    ? loading
                      ? "Loading live count…"
                      : "Live count unavailable"
                    : campus.count > 0
                      ? `${campus.count} live PG${campus.count === 1 ? "" : "s"}`
                      : "No listings yet"}
                </Text>
              </TouchableOpacity>
              );
            })}
          </View>
          {error && (
            <View className="mt-2 flex-row items-center justify-between">
              <Text accessibilityLiveRegion="polite" className="flex-1 text-sm text-secondary">
                Counts unavailable. Campus search is still available.
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={retry}
                className="min-h-12 justify-center px-2"
              >
                <Text className="font-semibold text-primary underline">Retry</Text>
              </TouchableOpacity>
            </View>
          )}
          {campuses.length > 4 && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityState={{ expanded: showAllCampuses }}
              onPress={() => setShowAllCampuses(!showAllCampuses)}
              className="min-h-12 justify-center self-start px-2"
            >
              <Text className="font-semibold text-primary underline">
                {showAllCampuses
                  ? "Show fewer campuses"
                  : `See all ${campuses.length} campuses`}
              </Text>
            </TouchableOpacity>
          )}
        </>
      ) : (
        <>
          <Text className="mb-2 text-sm leading-5 text-secondary">
            Choose an area to check current listings. Availability can change.
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {delhiAreas.map(({ region }, i) => (
              <TouchableOpacity
                key={region}
                onPress={() => setZone(i)}
                accessibilityRole="button"
                accessibilityState={{ selected: zone === i }}
                className={
                  zone === i
                    ? "min-h-12 justify-center rounded-full bg-primary px-4"
                    : "min-h-12 justify-center rounded-full border border-border bg-surface px-4"
                }
              >
                <Text
                  className={
                    zone === i
                      ? "font-bold text-surface"
                      : "font-semibold text-primary"
                  }
                >
                  {region}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View className="mt-2">
            {delhiAreas[zone].places.map((area) => (
              <TouchableOpacity
                key={area}
                accessibilityRole="button"
                accessibilityLabel={`Find PGs in ${area}`}
                onPress={() => onChoose(area)}
                className="min-h-14 flex-row items-center justify-between border-b border-border py-2"
              >
                <View>
                  <Text className="text-base font-semibold text-primary">
                    {area}
                  </Text>
                  <Text className="mt-1 text-xs text-secondary">
                  Search this area
                  </Text>
                </View>
                <Ionicons name="search-outline" color={THEME.primary} size={19} />
              </TouchableOpacity>
            ))}
          </View>
        </>
      )}
    </View>
  );
}
