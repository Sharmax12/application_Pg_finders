import { COLORS as THEME } from "../../../lib/theme";
import Constants from "expo-constants";
import AccountDeletion from "../../../components/AccountDeletion";
import {clearQuotes} from "../../../store/localQuotes";
import {clearSaveIntent} from "../../../lib/saveIntent";
import { clearRecentSearches } from "../../../lib/localProductStorage";
import { CONTACT_EMAILS } from "../../../lib/contactEmails";
import {useCompareStore} from "../../../store/compareStore";
import { useAuth, useUser } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import { Children, isValidElement, cloneElement, useRef, useState, type ReactNode, type ReactElement } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SUPPORT_EMAIL = CONTACT_EMAILS.support;

export default function SettingsScreen() {
  const router = useRouter();
  const { user, isLoaded } = useUser();
  const { signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const signOutPending = useRef(false);

  const contactSupport = async () => {
    try {
      await Linking.openURL(
        `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Habirove support")}`
      );
    } catch {
      Alert.alert("Could not open your email app", `You can email us directly at ${SUPPORT_EMAIL}.`);
    }
  };

  const confirmSignOut = () => {
    Alert.alert("Sign out of Habirove?", "You can sign back in at any time.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          if (signOutPending.current) return;
          signOutPending.current = true;
          setSigningOut(true);
          try {
            await signOut();
            await clearRecentSearches();
            clearQuotes();useCompareStore.getState().clear();await clearSaveIntent();
            router.replace("/");
          } catch (error) {
            console.error("Sign out failed:", error);
            Alert.alert("Unable to sign out", "Please try again.");
          } finally {
            signOutPending.current = false;
            setSigningOut(false);
          }
        },
      },
    ]);
  };

  if (!isLoaded) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-canvas">
        <ActivityIndicator size="large" color={THEME.primary} accessibilityLabel="Loading your account" />
        <Text className="mt-3 text-sm text-secondary">Loading your account…</Text>
      </SafeAreaView>
    );
  }

  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Habirove member";
  const email = user?.primaryEmailAddress?.emailAddress ?? user?.emailAddresses[0]?.emailAddress ?? "No email address";

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 36 }}
      >
        <View className="mb-6 flex-row items-center">
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={() => router.back()}
            className="mr-3 h-12 w-12 items-center justify-center rounded-full bg-surface"
          >
            <Ionicons name="arrow-back" size={21} color={THEME.primary} />
          </TouchableOpacity>
          <View className="flex-1">
            <Text accessibilityRole="header" className="text-2xl font-bold text-heading">Settings</Text>
            <Text className="mt-1 text-sm text-secondary">Manage your account and app information.</Text>
          </View>
        </View>

        <View className="mb-7 flex-row items-center rounded-2xl border border-border bg-surface p-4">
          {user?.imageUrl ? (
            <Image source={{ uri: user.imageUrl }} className="h-14 w-14 rounded-full" />
          ) : (
            <View className="h-14 w-14 items-center justify-center rounded-full bg-canvas">
              <Ionicons name="person-outline" size={24} color={THEME.primary} />
            </View>
          )}
          <View className="ml-3 min-w-0 flex-1">
            <Text className="text-base font-bold text-heading">{fullName}</Text>
            <Text numberOfLines={2} className="mt-1 text-sm text-secondary">{email}</Text>
          </View>
        </View>

        <SettingsSection title="Your account">
          <SettingsRow
            icon="person-circle-outline"
            title="Profile"
            description="View your account and profile photo"
            onPress={() => router.push("/(root)/(tabs)/profile")}
          />
          <SettingsRow
            icon="heart-outline"
            title="Saved places"
            description="Return to properties you bookmarked"
            onPress={() => router.push("/(root)/(tabs)/saved")}
          />
        </SettingsSection>

        <SettingsSection title="Help and support">
          <SettingsRow
            icon="mail-outline"
            title="Contact support"
            description={SUPPORT_EMAIL}
            onPress={() => void contactSupport()}
          />
        </SettingsSection>

        <SettingsSection title="About and legal">
          <SettingsRow icon="information-circle-outline" title="About us" description="Our mission and the story behind Habirove" onPress={() => router.push("/about-us")} />
          <SettingsRow
            icon="shield-checkmark-outline"
            title="Privacy Policy"
            description="How account and app information is handled"
            onPress={() => router.push("/privacy-policy")}
          />
          <SettingsRow
            icon="document-text-outline"
            title="Terms of Use"
            description="Rules for using Habirove"
            onPress={() => router.push("/terms-of-use")}
          />
        </SettingsSection>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={confirmSignOut}
          disabled={signingOut}
          accessibilityState={{ disabled: signingOut, busy: signingOut }}
          className="mt-2 flex-row items-center justify-center rounded-xl border border-danger-border bg-surface py-4"
        >
          {signingOut ? (
            <ActivityIndicator size="small" color={THEME.danger} />
          ) : (
            <Ionicons name="log-out-outline" size={19} color={THEME.danger} />
          )}
          <Text className="ml-2 text-base font-semibold text-danger">
            {signingOut ? "Signing out…" : "Sign out"}
          </Text>
        </TouchableOpacity>

        {user&&<AccountDeletion key={user.id}/>}
        <Text className="mt-6 text-center text-xs text-secondary">Habirove · Version {Constants.expoConfig?.version}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="mb-6">
      <Text accessibilityRole="header" className="mb-3 text-base font-semibold text-heading">{title}</Text>
      <View className="overflow-hidden rounded-2xl border border-border bg-surface px-4">
        {Children.toArray(children).map((child, index, items) =>
          isValidElement(child) ? cloneElement(child as ReactElement<{ last?: boolean }>, { last: index === items.length - 1 }) : child
        )}
      </View>
    </View>
  );
}

function SettingsRow({
  icon,
  title,
  description,
  onPress,
  last = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
  last?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      accessibilityLabel={title}
      accessibilityHint={description}
      className={`min-h-[56px] flex-row items-center py-4 ${last ? "" : "border-b border-border"}`}
    >
      <View className="h-10 w-10 items-center justify-center rounded-lg bg-canvas">
        <Ionicons name={icon} size={20} color={THEME.primary} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-base font-semibold text-heading">{title}</Text>
        <Text className="mt-1 text-sm leading-5 text-secondary">{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={THEME.secondary} />
    </TouchableOpacity>
  );
}
