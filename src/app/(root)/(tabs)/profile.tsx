import {clearSaveIntent} from "../../../../lib/saveIntent";
import {useCompareStore} from "../../../../store/compareStore";
import HiddenReset from "../../../../components/HiddenReset";
import {clearQuotes} from "../../../../store/localQuotes";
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
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { user, isLoaded } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      await clearRecentSearches();
      clearQuotes();useCompareStore.getState().clear();await clearSaveIntent();
      router.replace("/");
    } catch (error) {
      console.error("Error signing out:", error);
      Alert.alert("Unable to sign out", "Please try again.");
    }
  };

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
      if (!base64Image) throw new Error("The selected image could not be read.");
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
        "Failed to update profile picture. Please try again."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  if (!isLoaded) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#FBF9F4]">
        <ActivityIndicator size="large" color="#173D32" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView className="flex-1 bg-[#FBF9F4]">
        <ScrollView contentContainerStyle={{flexGrow:1,paddingHorizontal:20,paddingVertical:24,justifyContent:"center"}}>
          <View className="items-center">
          <View className="h-20 w-20 items-center justify-center rounded-3xl border border-[#89978F] bg-[#F5F0E6]">
            <Ionicons name="person-outline" size={38} color="#173d32" />
          </View>
          <Text className="mt-5 text-center text-2xl font-bold text-[#162D26]">
            Make your shortlist yours
          </Text>
          <Text className="mt-2 max-w-sm text-center text-base leading-6 text-[#46564D]">
            Browse and save places on this device. Sign in when you want to sync your shortlist.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            className="mt-6 min-h-12 w-full items-center justify-center rounded-2xl bg-[#173d32] px-4"
          >
            <Text className="font-bold text-white">Sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/sign-up")}
            className="mt-3 min-h-12 w-full items-center justify-center rounded-2xl border border-[#536B5F] bg-[#FFFDF8] px-4"
          >
            <Text className="font-bold text-[#173d32]">Create an account</Text>
          </TouchableOpacity>
          </View>
          <View className="mt-7 overflow-hidden rounded-2xl border border-[#89978F] bg-[#FFFDF8] px-4">
            <MenuItem
              icon="information-circle-outline"
              label="How Habirove works"
              onPress={() =>
                Alert.alert(
                  "How Habirove works",
                  "Browse live listings, compare rent and other costs, then contact the housing team or listing owner to confirm details. A listing is not a safety certification or booking.",
                )
              }
            />
            <MenuItem
              icon="shield-checkmark-outline"
              label="PG safety checklist"
              onPress={() => void openSafetyChecklist()}
            />
            <MenuItem
              icon="calculator-outline"
              label="Compare rent quotes"
              onPress={() => router.push("/budget")}
            />
            <MenuItem
              icon="mail-outline"
              label="Contact the housing team"
              onPress={() => void openEmailHousingTeam({ search: "", minPrice: null, maxPrice: null })}
            />
            {canContactHousingOnWhatsApp && (
              <MenuItem
                icon="logo-whatsapp"
                label="Message on WhatsApp"
                onPress={() => void openWhatsAppHousing({ search: "", minPrice: null, maxPrice: null })}
              />
            )}
            <MenuItem
              icon="lock-closed-outline"
              label="Privacy and support"
              onPress={() => router.push("/privacy-policy")}
            />
          </View>
          <View className="mt-4"><HiddenReset /></View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]"><ScrollView contentContainerStyle={{paddingHorizontal:20,paddingBottom:28}}>
      {/* Avatar + Name */}
      <View className="items-center py-8">
        <View className="relative">
          <Image
            source={{ uri: user.imageUrl }}
            className="w-24 h-24 rounded-full mb-4"
          />
          <TouchableOpacity
            accessibilityRole="button" accessibilityLabel="Choose a profile photo"
            onPress={handleUpdateProfileImage}
            disabled={isUpdating}
            className="absolute bottom-3 right-0 h-12 w-12 items-center justify-center bg-[#173d32] rounded-full"
          >
            {isUpdating ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Ionicons name="camera" size={16} color="white" />
            )}
          </TouchableOpacity>
        </View>
        <Text className="text-xl font-bold text-[#162D26]">
          {user.firstName} {user.lastName}
        </Text>
        <Text className="mt-1 text-[#46564D]">
          {user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? "No email address"}
        </Text>
      </View>

      {/* Menu Items */}
      <View className="gap-2">
        <MenuItem
          icon="heart-outline"
          label="Saved Properties"
          onPress={() => router.push("/(root)/(tabs)/saved")}
        />
        <MenuItem
          icon="business-outline"
          label="Habirove Owner"
          onPress={() => router.push("/(root)/owner")}
        />
        <HiddenReset/>
        <MenuItem icon="calculator-outline" label="Compare rent quotes" onPress={()=>router.push("/budget")} />
        <MenuItem
          icon="shield-checkmark-outline"
          label="PG safety checklist"
          onPress={() => void openSafetyChecklist()}
        />
        <MenuItem
          icon="lock-closed-outline"
          label="Privacy Policy"
          onPress={() => router.push("/privacy-policy")}
        />
        <MenuItem
          icon="settings-outline"
          label="Settings"
          onPress={() => router.push("/settings")}
        />
        <MenuItem icon="help-circle-outline" label="Help & Support" onPress={() => void openEmailHousingTeam({ search: "", minPrice: null, maxPrice: null })} />
        {canContactHousingOnWhatsApp && (
          <MenuItem
            icon="logo-whatsapp"
            label="Message on WhatsApp"
            onPress={() => void openWhatsAppHousing({ search: "", minPrice: null, maxPrice: null })}
          />
        )}
      </View>

      {/* Sign Out */}
      <View className="mt-auto mb-8">
        <TouchableOpacity
          accessibilityRole="button"
          onPress={handleSignOut}
          className="min-h-12 flex-row items-center justify-center gap-2 border-t border-[#89978F] py-4 mt-3"
        >
          <Ionicons name="log-out-outline" size={20} color="#EF4444" />
          <Text className="text-red-800 font-semibold text-base">Sign Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView></SafeAreaView>
  );
}

function MenuItem({
  icon,
  label,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button" onPress={onPress}
      className="min-h-12 flex-row items-center gap-4 border-b border-[#89978F] px-1 py-4"
    >
      <Ionicons name={icon} size={22} color="#46564D" />
      <Text className="flex-1 font-medium text-base text-[#162D26]">
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={18} color="#536B5F" />
    </TouchableOpacity>
  );
}
