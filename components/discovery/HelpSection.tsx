import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { openEnquiry, openSafetyChecklist } from "../../lib/housingLinks";
import { COLORS as THEME } from "../../lib/theme";
import { DecorativeIcon, TextLink } from "./primitives";
import { DISPLAY_FONT, SPACE, TYPE } from "./tokens";

export function HelpCard() {
  return (
    <View
      className="rounded-2xl border border-border bg-mint p-5"
      style={{ marginTop: SPACE.xxl }}
    >
      <View className="flex-row items-center gap-2.5">
        <DecorativeIcon
          name="help-circle-outline"
          size={24}
          color={THEME.primary}
        />
        <Text
          accessibilityRole="header"
          className={`${TYPE.subtitle} text-heading`}
          style={{ fontFamily: DISPLAY_FONT }}
        >
          Need a hand?
        </Text>
      </View>
      <Text className={`mt-2 ${TYPE.caption} text-body`}>
        Contact our housing team or read the visit checklist.
      </Text>
      <Text className={`mt-2 ${TYPE.caption} font-semibold text-heading`}>
        Listings aren’t safety certifications. Confirm availability and charges
        directly with the owner before paying.
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void openEnquiry("housing")}
        className="mt-4 min-h-12 items-center justify-center rounded-xl bg-primary px-4 active:opacity-80"
      >
        <Text className="font-bold text-surface">Contact housing support</Text>
      </Pressable>
      <TextLink
        label="Read the PG visit checklist"
        onPress={() => void openSafetyChecklist()}
        className="mt-2 self-start"
      />
    </View>
  );
}

const LEGAL_LINKS = [
  { label: "Terms of use", path: "/terms-of-use" },
  { label: "Privacy policy", path: "/privacy-policy" },
] as const;

export function LegalLinks() {
  const router = useRouter();

  return (
    <View
      className="flex-row flex-wrap gap-x-6 border-t border-border pt-2"
      style={{ marginTop: SPACE.xl }}
    >
      {LEGAL_LINKS.map((item) => (
        <TextLink
          key={item.path}
          tone="muted"
          label={item.label}
          onPress={() => router.push(item.path)}
        />
      ))}
    </View>
  );
}
