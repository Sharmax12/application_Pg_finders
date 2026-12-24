import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { COLORS as THEME } from "../../lib/theme";
import { BrandMark, DecorativeIcon } from "./primitives";
import {
  COLUMN,
  DISPLAY_FONT,
  MAX_FONT_SCALE,
  ON_PRIMARY_BORDER,
  QUICK_AREAS,
  SPACE,
  TYPE,
} from "./tokens";

type Props = {
  isSignedIn: boolean;
  topInset: number;
  gutter: number;
  onAccountPress: () => void;
  onBrowse: (locality: string) => void;
};

export default function HeroSection({
  isSignedIn,
  topInset,
  gutter,
  onAccountPress,
  onBrowse,
}: Props) {
  const [searchText, setSearchText] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const submit = () => onBrowse(searchText);

  return (
    <View
      className="rounded-b-3xl bg-primary"
      style={{ paddingTop: topInset + SPACE.sm, paddingHorizontal: gutter }}
    >
      <View style={COLUMN}>
        <View className="flex-row items-center justify-between pb-3">
          <View className="flex-1 flex-row items-center gap-2.5 pr-3">
            <BrandMark size={36} />
            <Text
              className={`${TYPE.subtitle} text-surface`}
              maxFontSizeMultiplier={MAX_FONT_SCALE.chrome}
              numberOfLines={1}
            >
              Habirove
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isSignedIn ? "Open account" : "Sign in"}
            onPress={onAccountPress}
            className="min-h-12 justify-center rounded-full border px-4 active:opacity-70"
            style={{ borderColor: ON_PRIMARY_BORDER }}
          >
            <Text
              className="font-semibold text-surface"
              maxFontSizeMultiplier={MAX_FONT_SCALE.chrome}
            >
              {isSignedIn ? "Account" : "Sign in"}
            </Text>
          </Pressable>
        </View>

        <Text
          accessibilityRole="header"
          className={`${TYPE.display} text-surface`}
          maxFontSizeMultiplier={MAX_FONT_SCALE.display}
          style={{ fontFamily: DISPLAY_FONT }}
        >
          Find your place. Live better.
        </Text>
        <Text className={`mt-3 ${TYPE.body} text-on-primary`}>
          Explore accommodation and everyday services for student life in a new
          city.
        </Text>

        <View
          className={`mt-6 flex-row items-center rounded-2xl border-2 bg-surface py-1.5 pl-4 pr-1.5 ${
            searchFocused ? "border-accent" : "border-transparent"
          }`}
        >
          <TextInput
            accessibilityRole="search"
            accessibilityLabel="Search by college, area or PG name"
            autoCapitalize="words"
            autoCorrect={false}
            onBlur={() => setSearchFocused(false)}
            onChangeText={setSearchText}
            onFocus={() => setSearchFocused(true)}
            onSubmitEditing={submit}
            placeholder="Search college, area or PG name"
            placeholderTextColor={THEME.secondary}
            returnKeyType="search"
            value={searchText}
            className="min-h-12 flex-1 py-2 text-base text-heading"
          />
          {searchText.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              onPress={() => setSearchText("")}
              className="h-12 w-12 items-center justify-center active:opacity-70"
            >
              <DecorativeIcon
                name="close-circle"
                size={20}
                color={THEME.secondary}
              />
            </Pressable>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search Delhi PGs"
            onPress={submit}
            className="ml-2 h-12 w-12 items-center justify-center rounded-xl bg-primary active:opacity-80"
          >
            <DecorativeIcon name="search" size={22} color={THEME.surface} />
          </Pressable>
        </View>

        <View className="flex-row flex-wrap gap-2 pb-6 pt-3">
          {QUICK_AREAS.map((area) => (
            <Pressable
              key={area}
              accessibilityRole="button"
              accessibilityLabel={`Find PGs in ${area}`}
              onPress={() => onBrowse(area)}
              className="min-h-12 flex-row items-center gap-1.5 rounded-full border px-3 active:opacity-70"
              style={{ borderColor: ON_PRIMARY_BORDER }}
            >
              <DecorativeIcon
                name="location-outline"
                size={16}
                color={THEME.onPrimary}
              />
              <Text className="text-sm font-semibold text-surface">{area}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
