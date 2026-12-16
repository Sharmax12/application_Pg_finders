import { clearSaveIntent } from "../../../../lib/saveIntent";
import { useCompareStore } from "../../../../store/compareStore";
import HiddenReset from "../../../../components/HiddenReset";
import { clearQuotes } from "../../../../store/localQuotes";
import { clearRecentSearches } from "../../../../lib/localProductStorage";
import {
  canContactHousingOnWhatsApp,
  openEmailHousingTeam,
  openSafetyChecklist,
  openWhatsAppHousing,
} from "../../../../lib/housingLinks";
import { useAuth, useUser } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useRouter } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

/* -------------------------------------------------------------------------- */
/*  Tokens (shared with the welcome screen)                                    */
/*  forest #173D32 · paper #FBF9F4 · card #FFFDF8 · ink #162D26 · gold #F0D8A5 */
/* -------------------------------------------------------------------------- */

const COLUMN = { maxWidth: 600, width: "100%", alignSelf: "center" } as const;
const GUTTER = 20;
const HOUSING_CONTEXT = { search: "", minPrice: null, maxPrice: null };

type IconName = keyof typeof Ionicons.glyphMap;

type Row = {
  icon: IconName;
  label: string;
  subtitle?: string;
  onPress: () => void;
  /** Opens another app or the browser, so it gets an "open" icon, not a chevron. */
  external?: boolean;
};

/* -------------------------------------------------------------------------- */
/*  Building blocks                                                            */
/* -------------------------------------------------------------------------- */

/** Fixed green title bar + scrolling green hero + cream body. */
function ScreenFrame({
  hero,
  children,
}: {
  hero: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-[#FBF9F4]">
      <View
        className="bg-[#173D32]"
        style={{ paddingTop: insets.top + 6, paddingHorizontal: GUTTER }}
      >
        <View style={COLUMN} className="min-h-11 justify-center pb-2">
          <Text
            accessibilityRole="header"
            className="text-xl font-bold text-[#FBF9F4]"
          >
            Profile
          </Text>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        <View
          className="bg-[#173D32]"
          style={{
            paddingHorizontal: GUTTER,
            paddingTop: 12,
            paddingBottom: 28,
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
          }}
        >
          <View style={COLUMN}>{hero}</View>
        </View>

        <View style={{ ...COLUMN, paddingHorizontal: GUTTER, paddingTop: 24 }}>
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

function ActionTile({
  icon,
  label,
  hint,
  onPress,
}: {
  icon: IconName;
  label: string;
  hint: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${hint}`}
      onPress={onPress}
      className="min-h-[96px] flex-1 justify-between rounded-2xl border border-[#E3DFD2] bg-[#FFFDF8] p-4"
    >
      <Ionicons name={icon} size={24} color="#173D32" />
      <View className="mt-3">
        <Text className="text-base font-bold text-[#162D26]">{label}</Text>
        <Text className="mt-0.5 text-xs leading-4 text-[#46564D]">{hint}</Text>
      </View>
    </TouchableOpacity>
  );
}

function MenuGroup({ title, rows }: { title: string; rows: Row[] }) {
  return (
    <View className="mb-6">
      <Text className="mb-2 px-1 text-sm font-semibold text-[#46564D]">
        {title}
      </Text>
      <View className="overflow-hidden rounded-2xl border border-[#E3DFD2] bg-[#FFFDF8]">
        {rows.map((row, index) => (
          <MenuItem key={row.label} row={row} last={index === rows.length - 1} />
        ))}
      </View>
    </View>
  );
}

function MenuItem({ row, last }: { row: Row; last: boolean }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={
        row.subtitle ? `${row.label}. ${row.subtitle}` : row.label
      }
      accessibilityHint={row.external ? "Opens in another app" : undefined}
      onPress={row.onPress}
      className={`min-h-14 flex-row items-center gap-3 px-4 py-3 ${
        last ? "" : "border-b border-[#EDE9DC]"
      }`}
    >
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EAF0EC]">
        <Ionicons name={row.icon} size={20} color="#173D32" />
      </View>
      <View className="flex-1">
        <Text className="text-base font-medium text-[#162D26]">
          {row.label}
        </Text>
        {row.subtitle ? (
          <Text className="mt-0.5 text-sm leading-5 text-[#46564D]">
            {row.subtitle}
          </Text>
        ) : null}
      </View>
      <Ionicons
        name={row.external ? "open-outline" : "chevron-forward"}
        size={row.external ? 18 : 18}
        color="#536B5F"
      />
    </TouchableOpacity>
  );
}

/* -------------------------------------------------------------------------- */
/*  Screen                                                                     */
/* -------------------------------------------------------------------------- */

export default function ProfileScreen() {
  const { user, isLoaded } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Light status-bar icons while the green title bar is on screen.
  useFocusEffect(
    useCallback(() => {
      if (!isLoaded) return;
      setStatusBarStyle("light");
      return () => setStatusBarStyle("auto");
    }, [isLoaded]),
  );

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut();
      await clearRecentSearches();
      clearQuotes();
      useCompareStore.getState().clear();
      await clearSaveIntent();
      router.replace("/");
    } catch (error) {
      console.error("Error signing out:", error);
      Alert.alert("Unable to sign out", "Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  };

  // Signing out wipes local data, so confirm first.
  const confirmSignOut = () =>
    Alert.alert(
      "Sign out of Habirove?",
      "Recent searches, rent quotes and your compare list on this device will be cleared.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign out",
          style: "destructive",
          onPress: () => void handleSignOut(),
        },
      ],
    );

  const handleUpdateProfileImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: "images",
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (result.canceled) return;

      setIsUpdating(true);

      const base64Image = result.assets[0].base64;
      if (!base64Image)
        throw new Error("The selected image could not be read.");
      const mimeType = result.assets[0].mimeType?.startsWith("image/")
        ? result.assets[0].mimeType
        : "image/jpeg";
      const dataUrl = `data:${mimeType};base64,${base64Image}`;

      await user?.setProfileImage({ file: dataUrl });

      Alert.alert("Success", "Profile picture updated successfully!");
    } catch (error) {
      console.error("Error updating profile image:", error);
      Alert.alert(
        "Error",
        "Failed to update profile picture. Please try again.",
      );
    } finally {
      setIsUpdating(false);
    }
  };

  /* Rows shared by both states */
  const whatsappRow: Row[] = canContactHousingOnWhatsApp
    ? [
        {
          icon: "logo-whatsapp",
          label: "Message on WhatsApp",
          subtitle: "Chat with the housing team",
          external: true,
          onPress: () => void openWhatsAppHousing(HOUSING_CONTEXT),
        },
      ]
    : [];

  const safetyRow: Row = {
    icon: "shield-checkmark-outline",
    label: "PG safety checklist",
    subtitle: "What to check before you visit or pay",
    external: true,
    onPress: () => void openSafetyChecklist(),
  };

  /* ------------------------------- Loading -------------------------------- */
  if (!isLoaded) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#FBF9F4]">
        <ActivityIndicator
          accessibilityLabel="Loading your profile"
          size="large"
          color="#173D32"
        />
      </SafeAreaView>
    );
  }

  /* ----------------------------- Signed out ------------------------------- */
  if (!user) {
    return (
      <ScreenFrame
        hero={
          <View>
            <View className="h-16 w-16 items-center justify-center rounded-2xl border border-[#5F7D70] bg-[#24503F]">
              <Ionicons name="heart-outline" size={30} color="#F0D8A5" />
            </View>
            <Text
              accessibilityRole="header"
              className="mt-5 text-[30px] font-bold leading-9 text-[#FBF9F4]"
            >
              Make your shortlist yours
            </Text>
            <Text className="mt-2 text-base leading-6 text-[#D3DED8]">
              Browse and save places on this device. Sign in when you want to
              sync your shortlist.
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.push("/sign-in")}
              className="mt-6 min-h-12 items-center justify-center rounded-2xl bg-[#FBF9F4] px-4"
            >
              <Text className="font-bold text-[#173D32]">Sign in</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => router.push("/sign-up")}
              className="mt-3 min-h-12 items-center justify-center rounded-2xl border border-[#8FA89C] px-4"
            >
              <Text className="font-bold text-white">Create an account</Text>
            </TouchableOpacity>
          </View>
        }
      >
        <MenuGroup
          title="No account needed"
          rows={[
            {
              icon: "information-circle-outline",
              label: "How Habirove works",
              subtitle: "What a listing is, and what it isn’t",
              onPress: () =>
                Alert.alert(
                  "How Habirove works",
                  "Browse live listings, compare rent and other costs, then contact the housing team or listing owner to confirm details. A listing is not a safety certification or booking.",
                ),
            },
            {
              icon: "calculator-outline",
              label: "Compare rent quotes",
              subtitle: "Rent, food, bills and travel side by side",
              onPress: () => router.push("/budget"),
            },
            safetyRow,
          ]}
        />

        <MenuGroup
          title="Help and privacy"
          rows={[
            {
              icon: "mail-outline",
              label: "Contact the housing team",
              subtitle: "Send us an email",
              external: true,
              onPress: () => void openEmailHousingTeam(HOUSING_CONTEXT),
            },
            ...whatsappRow,
            {
              icon: "lock-closed-outline",
              label: "Privacy and support",
              onPress: () => router.push("/privacy-policy"),
            },
          ]}
        />

        <HiddenReset />
      </ScreenFrame>
    );
  }

  /* ------------------------------ Signed in ------------------------------- */
  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") ||
    "Your account";
  const email =
    user.primaryEmailAddress?.emailAddress ??
    user.emailAddresses[0]?.emailAddress ??
    "No email address";

  return (
    <ScreenFrame
      hero={
        <View className="items-center">
          <View>
            <Image
              source={{ uri: user.imageUrl }}
              accessibilityLabel="Your profile photo"
              style={{
                width: 96,
                height: 96,
                borderRadius: 48,
                borderWidth: 3,
                borderColor: "#5F7D70",
                backgroundColor: "#24503F",
              }}
            />
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Choose a profile photo"
              onPress={handleUpdateProfileImage}
              disabled={isUpdating}
              style={{
                position: "absolute",
                right: -6,
                bottom: -6,
                width: 44,
                height: 44,
                borderRadius: 22,
                borderWidth: 3,
                borderColor: "#173D32",
                backgroundColor: "#FBF9F4",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {isUpdating ? (
                <ActivityIndicator size="small" color="#173D32" />
              ) : (
                <Ionicons name="camera" size={18} color="#173D32" />
              )}
            </TouchableOpacity>
          </View>
          <Text
            numberOfLines={2}
            className="mt-4 text-center text-2xl font-bold text-[#FBF9F4]"
          >
            {displayName}
          </Text>
          <Text
            numberOfLines={1}
            className="mt-1 text-center text-sm text-[#D3DED8]"
          >
            {email}
          </Text>
        </View>
      }
    >
      <View className="mb-6 flex-row gap-3">
        <ActionTile
          icon="heart-outline"
          label="Saved"
          hint="Your shortlist"
          onPress={() => router.push("/(root)/(tabs)/saved")}
        />
        <ActionTile
          icon="calculator-outline"
          label="Compare quotes"
          hint="Rent, food, bills, travel"
          onPress={() => router.push("/budget")}
        />
      </View>

      <MenuGroup
        title="Your account"
        rows={[
          {
            icon: "business-outline",
            label: "Habirove Owner",
            onPress: () => router.push("/(root)/owner"),
          },
          {
            icon: "settings-outline",
            label: "Settings",
            onPress: () => router.push("/settings"),
          },
          {
            icon: "lock-closed-outline",
            label: "Privacy policy",
            onPress: () => router.push("/privacy-policy"),
          },
        ]}
      />

      <MenuGroup
        title="Safety and help"
        rows={[
          safetyRow,
          {
            icon: "help-circle-outline",
            label: "Help and support",
            subtitle: "Email the housing team",
            external: true,
            onPress: () => void openEmailHousingTeam(HOUSING_CONTEXT),
          },
          ...whatsappRow,
        ]}
      />

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled: isSigningOut, busy: isSigningOut }}
        disabled={isSigningOut}
        onPress={confirmSignOut}
        className="min-h-12 flex-row items-center justify-center gap-2 rounded-2xl border border-[#E3C9C4] bg-[#FFFDF8] px-4"
      >
        {isSigningOut ? (
          <ActivityIndicator size="small" color="#9B2C2C" />
        ) : (
          <Ionicons name="log-out-outline" size={20} color="#9B2C2C" />
        )}
        <Text className="text-base font-semibold text-[#9B2C2C]">
          Sign out
        </Text>
      </TouchableOpacity>

      <View className="mt-4">
        <HiddenReset />
      </View>
    </ScreenFrame>
  );
}