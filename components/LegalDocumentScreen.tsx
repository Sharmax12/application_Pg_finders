import { COLORS as THEME } from "../lib/theme";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { Image, Linking, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CONTACT_EMAILS } from "../lib/contactEmails";

export type LegalSection = {
  heading: string;
  paragraphs: string[];
};

type Props = {
  title: string;
  intro: string;
  sections: LegalSection[];
  contactEmail?: string;
  updated?: string;
};

export default function LegalDocumentScreen({
  title,
  intro,
  sections,
  contactEmail = CONTACT_EMAILS.support,
  updated = "12 December 2026",
}: Props) {
  const router = useRouter();

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <View className="flex-row items-center border-b border-border bg-surface px-5 py-3">
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={goBack}
          className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-canvas"
        >
          <Ionicons name="arrow-back" size={21} color={THEME.primary} />
        </TouchableOpacity>
        <Image source={require("../assets/images/habirove-icon.png")} style={{ width: 40, height: 40, borderRadius: 12, marginRight: 12 }} accessibilityLabel="Habirove logo" />
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-widest text-primary">
            Habirove
          </Text>
          <Text className="text-base font-bold text-heading">{title}</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 26, paddingBottom: 42 }}
      >
        <Text className="text-3xl font-bold leading-9 text-heading">{title}</Text>
        <Text className="mt-3 text-sm leading-6 text-secondary">{intro}</Text>
        <Text className="mt-3 text-xs text-secondary">Last updated: {updated}</Text>

        {sections.map((section, index) => (
          <View key={section.heading} className={index === 0 ? "mt-8" : "mt-6"}>
            <Text className="mb-2 text-lg font-bold text-heading">{section.heading}</Text>
            {section.paragraphs.map((paragraph, paragraphIndex) => (
              <Text
                key={paragraphIndex}
                className="mb-3 text-sm leading-6 text-secondary"
              >
                {paragraph}
              </Text>
            ))}
          </View>
        ))}

        <View className="mt-6 rounded-2xl border border-border bg-surface p-4">
          <Text className="text-sm font-semibold text-heading">Questions or requests?</Text>
          <Text className="mt-1 text-sm leading-5 text-secondary">
            Contact the Habirove team at {contactEmail}.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() =>
              Linking.openURL(
                `mailto:${contactEmail}?subject=${encodeURIComponent(title + " question")}`
              )
            }
            className="mt-3 flex-row items-center"
          >
            <Text className="text-sm font-semibold text-primary">Email support</Text>
            <Ionicons name="arrow-forward" size={15} color={THEME.primary} style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
