import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AccessibilityInfo,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { COLORS as THEME } from "../../lib/theme";
import type { Property } from "../../types/types";
import PropertyCard from "../PropertyCard";
import ListingSkeleton from "./ListingSkeleton";
import { DecorativeIcon, TextLink } from "./primitives";
import { DISPLAY_FONT, LAYOUT, TYPE } from "./tokens";
import type { ListingState } from "./useWelcomeListings";

type Props = {
  state: ListingState;
  listings: Property[];
  cardWidth: number;
  gutter: number;
  onRetry: () => void;
  onBrowse: (locality: string) => void;
};

function useAnnounceListingState(state: ListingState, count: number) {
  const previous = useRef(state);

  useEffect(() => {
    if (previous.current === state) return;
    previous.current = state;
    if (state === "ready") {
      AccessibilityInfo.announceForAccessibility(
        count > 0
          ? `${count} recent ${count === 1 ? "listing" : "listings"} loaded`
          : "No recent listings yet",
      );
    } else if (state === "error") {
      AccessibilityInfo.announceForAccessibility(
        "Couldn’t load current listings",
      );
    }
  }, [state, count]);
}

type StatePanelProps = {
  icon: "cloud-offline-outline" | "home-outline";
  title: string;
  message: string;
  minHeight: number;
  children: ReactNode;
};

function StatePanel({
  icon,
  title,
  message,
  minHeight,
  children,
}: StatePanelProps) {
  return (
    <View
      className="justify-center rounded-2xl border border-border bg-surface p-5"
      style={{ minHeight }}
    >
      <DecorativeIcon name={icon} size={28} color={THEME.secondary} />
      <Text className="mt-2 text-base font-semibold text-heading">{title}</Text>
      <Text className="mt-1 text-sm leading-5 text-secondary">{message}</Text>
      <View className="mt-1 flex-row flex-wrap gap-x-6">{children}</View>
    </View>
  );
}

function BrowseAllTile({
  width,
  onPress,
}: {
  width: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Browse all listings"
      onPress={onPress}
      className="items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-3 active:opacity-70"
      style={{ width }}
    >
      <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
        <DecorativeIcon name="arrow-forward" size={22} color={THEME.surface} />
      </View>
      <Text className="text-center text-sm font-semibold text-heading">
        Browse all listings
      </Text>
    </Pressable>
  );
}

export default function ListingsSection({
  state,
  listings,
  cardWidth,
  gutter,
  onRetry,
  onBrowse,
}: Props) {
  const [reservedHeight, setReservedHeight] = useState<number>(
    LAYOUT.skeletonHeight,
  );
  useAnnounceListingState(state, listings.length);

  const browseAll = () => onBrowse("");

  return (
    <View>
      <View className="mb-4 flex-row items-end justify-between gap-3">
        <View className="flex-1">
          <Text
            accessibilityRole="header"
            className={`${TYPE.title} text-heading`}
            style={{ fontFamily: DISPLAY_FONT }}
          >
            Recent listings
          </Text>
          <Text className={`mt-1 ${TYPE.caption} text-secondary`}>
            Recently added PG listings in Delhi.
          </Text>
        </View>
        <TextLink label="Browse all" onPress={browseAll} />
      </View>

      {state === "loading" ? (
        <ListingSkeleton
          cardWidth={cardWidth}
          gutter={gutter}
          minHeight={reservedHeight}
        />
      ) : state === "error" ? (
        <StatePanel
          icon="cloud-offline-outline"
          title="Couldn’t load current listings"
          message="Check your connection and try again."
          minHeight={reservedHeight}
        >
          <TextLink label="Try again" role="button" onPress={onRetry} />
        </StatePanel>
      ) : listings.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={cardWidth + LAYOUT.cardGap}
          snapToAlignment="start"
          onContentSizeChange={(_, height) =>
            setReservedHeight((previous) =>
              Math.abs(previous - height) > 1 ? Math.ceil(height) : previous,
            )
          }
          style={{ marginHorizontal: -gutter }}
          contentContainerStyle={{
            paddingHorizontal: gutter,
            gap: LAYOUT.cardGap,
          }}
        >
          {listings.map((property) => (
            <View key={property.id} style={{ width: cardWidth }}>
              <PropertyCard property={property} showCompare={false} />
            </View>
          ))}
          <BrowseAllTile
            width={Math.round(cardWidth * 0.5)}
            onPress={browseAll}
          />
        </ScrollView>
      ) : (
        <StatePanel
          icon="home-outline"
          title="No listings yet"
          message="Search Delhi PG listings for more options."
          minHeight={reservedHeight}
        >
          <TextLink label="Browse all listings" onPress={browseAll} />
        </StatePanel>
      )}
    </View>
  );
}
