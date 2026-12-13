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
    <SafeAreaView className="flex-1 bg-[#FBF9F4]">
      <View className="flex-row items-center border-b border-[#E2DBCD] bg-[#FFFDF8] px-5 py-3">
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={goBack}
          className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-[#F5F0E6]"
        >
          <Ionicons name="arrow-back" size={21} color="#173D32" />
        </TouchableOpacity>
        <Image source={require("../assets/images/habirove-icon.png")} style={{ width: 40, height: 40, borderRadius: 12, marginRight: 12 }} accessibilityLabel="Habirove logo" />
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-widest text-[#173D32]">
            Habirove
          </Text>
          <Text className="text-base font-bold text-[#162D26]">{title}</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 26, paddingBottom: 42 }}
      >
        <Text className="text-3xl font-bold leading-9 text-[#162D26]">{title}</Text>
        <Text className="mt-3 text-sm leading-6 text-[#46564D]">{intro}</Text>
        <Text className="mt-3 text-xs text-[#65716A]">Last updated: {updated}</Text>

        {sections.map((section, index) => (
          <View key={section.heading} className={index === 0 ? "mt-8" : "mt-6"}>
            <Text className="mb-2 text-lg font-bold text-[#162D26]">{section.heading}</Text>
            {section.paragraphs.map((paragraph, paragraphIndex) => (
              <Text
                key={paragraphIndex}
                className="mb-3 text-sm leading-6 text-[#46564D]"
              >
                {paragraph}
              </Text>
            ))}
          </View>
        ))}

        <View className="mt-6 rounded-2xl border border-[#E2DBCD] bg-[#FFFDF8] p-4">
          <Text className="text-sm font-semibold text-[#162D26]">Questions or requests?</Text>
          <Text className="mt-1 text-sm leading-5 text-[#46564D]">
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
            <Text className="text-sm font-semibold text-[#173D32]">Email support</Text>
            <Ionicons name="arrow-forward" size={15} color="#173D32" style={{ marginLeft: 6 }} />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
