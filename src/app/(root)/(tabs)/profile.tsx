import {clearSaveIntent} from "../../../../lib/saveIntent";
import {useCompareStore} from "../../../../store/compareStore";
import HiddenReset from "../../../../components/HiddenReset";
import {clearQuotes} from "../../../../store/localQuotes";
import { useAuth, useUser } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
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

export default function ProfileScreen() {
  const { user, isLoaded } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);

  const handleSignOut = async () => {
    try {
      await signOut();
      clearQuotes();useCompareStore.getState().clear();await clearSaveIntent();
      router.replace("/");
    } catch (error) {
      console.error("Error signing out:", error);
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
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#173D32" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView className="flex-1 bg-white px-6">
        <ScrollView contentContainerStyle={{flexGrow:1,alignItems:"center",justifyContent:"center",paddingVertical:18}}>
          <View className="h-20 w-20 items-center justify-center rounded-3xl bg-[#f4efe0]">
            <Ionicons name="person-outline" size={38} color="#173d32" />
          </View>
          <Text className="mt-5 text-2xl font-bold text-gray-900">
            Make your shortlist yours
          </Text>
          <Text className="mt-2 max-w-sm text-center text-base leading-6 text-gray-500">
            Sign in to save PGs, compare them later and manage your account.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            className="mt-7 w-full items-center rounded-2xl bg-[#173d32] py-4"
          >
            <Text className="font-bold text-white">Sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => router.push("/sign-up")}
            className="mt-3 w-full items-center rounded-2xl border border-[#d7bc85] bg-white py-4"
          >
            <Text className="font-bold text-[#173d32]">Create an account</Text>
          </TouchableOpacity>
          <HiddenReset/>
          <TouchableOpacity accessibilityRole="link" onPress={()=>router.push("/privacy-policy")} className="min-h-12 justify-center"><Text className="font-semibold text-[#173D32] underline">Privacy and support</Text></TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]"><ScrollView contentContainerStyle={{paddingBottom:28}}>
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
        <Text className="text-xl font-bold text-gray-800">
          {user.firstName} {user.lastName}
        </Text>
        <Text className="text-gray-500 mt-1">
          {user.primaryEmailAddress?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? "No email address"}
        </Text>
      </View>

      {/* Menu Items */}
      <View className="px-6 gap-2">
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
          icon="settings-outline"
          label="Settings"
          onPress={() => router.push("/settings")}
        />
        <MenuItem
          icon="help-circle-outline"
          label="Help & Support"
          onPress={() =>
            Linking.openURL(
              "mailto:aniruddhsharma669@gmail.com?subject=Help%20%26%20Support%20-%20Habirove"
            ).catch(()=>Alert.alert("Contact Habirove","Email aniruddhsharma669@gmail.com for help."))
          }
        />
      </View>

      {/* Sign Out */}
      <View className="px-6 mt-auto mb-8">
        <TouchableOpacity
          onPress={handleSignOut}
          className="flex-row items-center justify-center gap-2 py-4 mt-3"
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
      className="flex-row items-center gap-4 border-b border-[#D7D7CB] px-1 py-4"
    >
      <Ionicons name={icon} size={22} color="#6B7280" />
      <Text className="flex-1 text-gray-700 font-medium text-base">
        {label}
      </Text>
      <Ionicons name="chevron-forward" size={18} color="#D1D5DB" />
    </TouchableOpacity>
  );
}
