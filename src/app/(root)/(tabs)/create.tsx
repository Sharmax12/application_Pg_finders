import { COLORS as THEME } from "../../../../lib/theme";
import {isDelhiCity} from "../../../../lib/delhi";
import { useSuperbase } from "../../../../hooks/useSuperbase";
import Ionicons from "@expo/vector-icons/Ionicons";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useUserStore } from "../../../../store/userStore";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const TYPES = ["single_room", "shared_room", "private_room", "entire_pg"] as const;
type PropertyType = (typeof TYPES)[number];

const MIN_PRICE = 1;
const MAX_PRICE = 999_999_999;

const inputClass =
  "bg-surface border border-border rounded-2xl px-4 py-3 text-heading";
const labelClass = "text-sm font-semibold text-body mb-1.5";
const sectionClass = "mb-5";

function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function Counter({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <View className="flex-1">
      <Text className={labelClass}>{label}</Text>
      <View className="flex-row items-center bg-surface border border-border rounded-2xl overflow-hidden">
        <TouchableOpacity
          onPress={() => onChange(Math.max(1, value - 1))}
          className="w-11 h-11 items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label.toLowerCase()}`}
        >
          <Ionicons name="remove" size={18} color={THEME.heading} />
        </TouchableOpacity>
        <Text className="flex-1 text-center text-heading font-bold text-base">
          {value}
        </Text>
        <TouchableOpacity
          onPress={() => onChange(value + 1)}
          className="w-11 h-11 items-center justify-center"
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label.toLowerCase()}`}
        >
          <Ionicons name="add" size={18} color={THEME.heading} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Toggle({
  label,
  value,
  onChange,
  description,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  description?: string;
}) {
  return (
    <TouchableOpacity
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      className={`flex-row items-center justify-between p-4 rounded-2xl border ${
        value ? "bg-mint border-border" : "bg-surface border-border"
      }`}
    >
      <View className="flex-1 mr-3">
        <Text className={`font-semibold ${value ? "text-primary" : "text-body"}`}>
          {label}
        </Text>
        {description && (
          <Text className="text-xs text-secondary mt-0.5">{description}</Text>
        )}
      </View>
      <View
        className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
          value ? "bg-primary border-primary" : "border-border"
        }`}
      >
        {value && <Ionicons name="checkmark" size={14} color={THEME.surface} />}
      </View>
    </TouchableOpacity>
  );
}

function ReportedSignal({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean | null;
  onChange: (value: boolean | null) => void;
}) {
  const options = [
    { label: "Not reported", value: null },
    { label: "Yes", value: true },
    { label: "No", value: false },
  ] as const;
  return (
    <View className={sectionClass}>
      <Text className={labelClass}>{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <TouchableOpacity
              key={option.label}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(option.value)}
              className={`min-h-12 flex-row items-center gap-1.5 rounded-full border px-4 ${
                selected
                  ? "border-secondary bg-mint"
                  : "border-border bg-surface"
              }`}
            >
              {selected && <Ionicons name="checkmark" size={16} color={THEME.primary} />}
              <Text className={`font-semibold ${selected ? "text-primary" : "text-body"}`}>
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text className="mt-1 text-xs text-secondary">Owner-reported; not independently verified.</Text>
    </View>
  );
}

interface FormState {
  title: string;
  description: string;
  price: string;
  securityDeposit: string;
  genderPreference: "any" | "male" | "female";
  foodIncluded: boolean;
  acIncluded: boolean | null;
  nearMetro: boolean | null;
  amenities: string;
  availableFrom: string;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  areaSqft: string;
  address: string;
  city: string;
  publisherKey: string;
  editorial: boolean;
  latitude: string;
  longitude: string;
  isFeatured: boolean;
  images: string[];
  localImages: string[];
}

const INITIAL_FORM: FormState = {
  title: "",
  description: "",
  price: "",
  securityDeposit: "",
  genderPreference: "any",
  foodIncluded: false,
  acIncluded: null,
  nearMetro: null,
  amenities: "",
  availableFrom: "",
  type: "private_room",
  bedrooms: 1,
  bathrooms: 1,
  areaSqft: "",
  address: "",
  city: "Delhi",
  publisherKey: "",
  editorial: false,
  latitude: "",
  longitude: "",
  isFeatured: false,
  images: [],
  localImages: [],
};

export default function CreatePropertyScreen() {
  const router = useRouter();
  const authSupabase = useSuperbase();
  const isAdmin = useUserStore((state) => state.isAdmin);
  const isAdminLoaded = useUserStore((state) => state.isAdminLoaded);
  const pendingImagePaths = useRef<Record<string, string>>({});
  const listingSaved = useRef(false);

  useEffect(() => {
    return () => {
      if (listingSaved.current) return;
      const paths = Object.values(pendingImagePaths.current);
      if (paths.length > 0) {
        void authSupabase.storage.from("property-images").remove(paths).catch((error) => {
          console.warn("Could not clean up unused listing photos:", error);
        });
      }
    };
  }, [authSupabase]);

  const [form, setForm] = useState<FormState>(INITIAL_FORM);

  // Loading states
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

  const updateForm = (fields: Partial<FormState>) =>
    setForm((prev) => ({ ...prev, ...fields }));

  // ─── Image Picker ──────────────────────────────────────────
  const handlePickImages = async () => {
    const remainingSlots = Math.max(0, 6 - form.images.length);
    if (remainingSlots === 0) {
      Alert.alert("Photo limit reached", "Choose up to six photos per listing.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: "images",
      allowsMultipleSelection: true,
      quality: 0.7,
      base64: true,
      selectionLimit: remainingSlots,
    });

    if (result.canceled) return;

    setUploadingImages(true);

    const uploadedUrls: string[] = [];
    const previewUris: string[] = [];

    for (const asset of result.assets.slice(0, remainingSlots)) {
      try {
        const mimeType = asset.mimeType?.startsWith("image/")
          ? asset.mimeType
          : "image/jpeg";
        const extension = (mimeType.split("/")[1] ?? "jpeg")
          .replace("jpeg", "jpg")
          .replace(/[^a-z0-9]/gi, "") || "jpg";
        const filename = `property_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2)}.${extension}`;

        if (!asset.base64) throw new Error("Image data was not available");
        const buffer = Uint8Array.from(atob(asset.base64), (c) => c.charCodeAt(0));

        const { error } = await authSupabase.storage
          .from("property-images")
          .upload(filename, buffer, {
            contentType: mimeType,
            upsert: false,
          });

        if (error) throw error;

        const { data: urlData } = authSupabase.storage
          .from("property-images")
          .getPublicUrl(filename);

        uploadedUrls.push(urlData.publicUrl);
        pendingImagePaths.current[urlData.publicUrl] = filename;
        previewUris.push(asset.uri);
      } catch (err) {
        console.error("Upload error:", err);
        Alert.alert("Upload Failed", "One or more images failed to upload.");
      }
    }

    updateForm({
      images: [...form.images, ...uploadedUrls],
      localImages: [...form.localImages, ...previewUris],
    });
    setUploadingImages(false);
  };

  const handleRemoveImage = (index: number) => {
    const imageUrl = form.images[index];
    const publicUrlMarker = "/storage/v1/object/public/property-images/";
    const objectPath = imageUrl?.includes(publicUrlMarker)
      ? decodeURIComponent(imageUrl.split(publicUrlMarker)[1]?.split("?")[0] ?? "")
      : "";
    if (imageUrl) delete pendingImagePaths.current[imageUrl];

    updateForm({
      images: form.images.filter((_, i) => i !== index),
      localImages: form.localImages.filter((_, i) => i !== index),
    });

    if (objectPath) {
      void authSupabase.storage.from("property-images").remove([objectPath]).then(({ error }) => {
        if (error) console.warn("Could not remove unused property image:", error.message);
      }).catch((error) => console.warn("Could not remove unused property image:", error));
    }
  };

  // ─── Location Detection ────────────────────────────────────
  const handleDetectLocation = async () => {
    setDetectingLocation(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Permission Denied",
          "Location permission is required to detect coordinates."
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      updateForm({
        latitude: String(location.coords.latitude),
        longitude: String(location.coords.longitude),
      });
    } catch {
      Alert.alert("Error", "Could not detect location. Enter manually.");
    } finally {
      setDetectingLocation(false);
    }
  };

  // ─── Submit ────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!isAdminLoaded || !isAdmin) {
      Alert.alert("Not authorized", "Only authorized listing administrators can create listings.");
      return;
    }

    if (!form.title.trim())
      return Alert.alert("Validation", "Title is required.");
    if (!form.price.trim())
      return Alert.alert("Validation", "Price is required.");

    const priceNum = Number(form.price);
    if (!Number.isFinite(priceNum) || priceNum < MIN_PRICE)
      return Alert.alert("Validation", "Price must be greater than ₹0.");
    if (priceNum > MAX_PRICE)
      return Alert.alert(
        "Validation",
        `Price cannot exceed ₹${MAX_PRICE.toLocaleString("en-IN")}.`
      );

    if (!form.address.trim())
      return Alert.alert("Validation", "Address is required.");
    if (!form.editorial && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(form.publisherKey.trim()))
      return Alert.alert("Check publisher code", "Use the same assigned public UUID for every listing from this publisher.");
    if (!isDelhiCity(form.city))
      return Alert.alert("Check the city", "Use Delhi or New Delhi for this launch. Put the neighbourhood in the address.");
    if (form.images.length === 0)
      return Alert.alert("Validation", "Please upload at least one image.");
    if (form.images.length > 6)
      return Alert.alert("Validation", "A listing can have no more than six photos.");

    const depositNum = form.securityDeposit.trim() ? Number(form.securityDeposit) : null;
    if (
      depositNum !== null && (!Number.isFinite(depositNum) ||
      depositNum < 0 ||
      depositNum > MAX_PRICE)
    ) {
      return Alert.alert("Validation", "Security deposit must be a valid non-negative amount.");
    }

    const areaNum = form.areaSqft.trim() ? Number(form.areaSqft) : null;
    if (areaNum !== null && (!Number.isFinite(areaNum) || areaNum <= 0))
      return Alert.alert("Validation", "Area must be a positive number.");

    const hasLatitude = form.latitude.trim() !== "";
    const hasLongitude = form.longitude.trim() !== "";
    if (hasLatitude !== hasLongitude)
      return Alert.alert("Validation", "Enter both latitude and longitude, or leave both empty.");

    const latitudeNum = hasLatitude ? Number(form.latitude) : null;
    const longitudeNum = hasLongitude ? Number(form.longitude) : null;
    if (
      (latitudeNum !== null &&
        (!Number.isFinite(latitudeNum) || latitudeNum < -90 || latitudeNum > 90)) ||
      (longitudeNum !== null &&
        (!Number.isFinite(longitudeNum) || longitudeNum < -180 || longitudeNum > 180))
    ) {
      return Alert.alert("Validation", "Enter valid map coordinates.");
    }

    const availableFrom = form.availableFrom.trim();
    if (availableFrom && !isValidDateOnly(availableFrom)) {
      return Alert.alert("Validation", "Availability date must be a valid YYYY-MM-DD date.");
    }

    setSubmitting(true);
    try {
      const { error } = await authSupabase.from("properties").insert({
        title: form.title.trim(),
        description: form.description.trim(),
        // Keep `price` populated during the transition from the old sale-listing schema.
        price: priceNum,
        type: "studio",
        monthly_rent: priceNum,
        security_deposit: depositNum,
        room_type: form.type,
        gender_preference: form.genderPreference,
        food_included: form.foodIncluded,
        ac_included: form.acIncluded,
        near_metro: form.nearMetro,
        amenities: form.amenities.split(",").map((value) => value.trim()).filter(Boolean).slice(0, 30),
        available_from: availableFrom || null,
        bedrooms: form.bedrooms,
        bathrooms: form.bathrooms,
        area_sqft: areaNum,
        address: form.address.trim(),
        city: form.city.trim(),
        publisher_key: form.editorial ? null : form.publisherKey.trim(),
        latitude: latitudeNum,
        longitude: longitudeNum,
        images: form.images,
        // These fields are protected by the admin-only RLS policies as well.
        is_featured: form.isFeatured,
        is_sold: false,
      });

      if (error) throw error;

      listingSaved.current = true;
      pendingImagePaths.current = {};
      setForm(INITIAL_FORM);
      Alert.alert("Success! 🎉", "Property listed successfully.", [
        { text: "OK", onPress: () => router.replace("/(root)/(tabs)") },
      ]);
    } catch (error) {
      console.error("Failed to create property:", error);
      Alert.alert(
        "Unable to create listing",
        "The listing was not saved. Check your connection and administrator access, then try again."
      );
    } finally {
      setSubmitting(false);
    }
  };


  if (!isAdminLoaded) {
    return (
      <SafeAreaView className="flex-1 bg-surface items-center justify-center">
        <ActivityIndicator size="large" color={THEME.primary} />
      </SafeAreaView>
    );
  }

  if (!isAdmin) {
    return (
      <SafeAreaView className="flex-1 bg-surface items-center justify-center px-6">
        <Ionicons name="shield-checkmark-outline" size={42} color={THEME.secondary} />
        <Text className="mt-4 text-lg font-bold text-heading">Administrator access required</Text>
        <Text className="mt-2 text-center text-sm text-secondary">
          Listing creation is restricted to authorised Habirove administrators.
        </Text>
        <TouchableOpacity
          onPress={() => router.replace("/(root)/(tabs)")}
          className="mt-6 rounded-xl bg-primary px-5 py-3"
        >
          <Text className="font-semibold text-surface">Back to home</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        {/* Header */}
        <View className="flex-row items-center px-5 pt-4 pb-3">
          <Text className="text-2xl font-bold text-heading flex-1">
            Add PG Listing
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Images */}
          <View className={sectionClass}>
            <Text className={labelClass}>
              Photos{" "}
              <Text className="text-secondary font-normal">(up to 6)</Text>
            </Text>

            <View className="flex-row flex-wrap gap-3">
              {form.localImages.map((uri, index) => (
                <View key={index} className="relative">
                  <Image
                    source={{ uri }}
                    className="w-24 h-24 rounded-2xl"
                    resizeMode="cover"
                  />
                  {index === 0 && (
                    <View className="absolute top-1 left-1 bg-primary px-1.5 py-0.5 rounded-full">
                      <Text className="text-surface text-[9px] font-bold">
                        COVER
                      </Text>
                    </View>
                  )}
                  <TouchableOpacity
                    onPress={() => handleRemoveImage(index)}
                    className="absolute -top-2 -right-2 w-5 h-5 bg-danger rounded-full items-center justify-center"
                  >
                    <Ionicons name="close" size={11} color={THEME.surface} />
                  </TouchableOpacity>
                </View>
              ))}

              {form.localImages.length < 6 && (
                <TouchableOpacity
                  onPress={handlePickImages}
                  disabled={uploadingImages}
                  className="w-24 h-24 rounded-2xl bg-surface border-2 border-dashed border-border items-center justify-center"
                >
                  {uploadingImages ? (
                    <ActivityIndicator size="small" color={THEME.primary} />
                  ) : (
                    <>
                      <Ionicons
                        name="camera-outline"
                        size={22}
                        color={THEME.secondary}
                      />
                      <Text className="text-secondary text-xs mt-1">Add</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Basic Info */}
          <View className={sectionClass}>
            <Text className={labelClass}>PG listing title</Text>
            <TextInput
              className={inputClass}
              placeholder="e.g. Furnished PG near NSUT"
              placeholderTextColor={THEME.secondary}
              value={form.title}
              onChangeText={(v) => updateForm({ title: v })}
            />
          </View>

          <View className={sectionClass}>
            <Text className={labelClass}>Description</Text>
            <TextInput
              className={`${inputClass} h-24`}
              placeholder="Describe the room, food, house rules, timings, and nearby landmarks..."
              placeholderTextColor={THEME.secondary}
              value={form.description}
              onChangeText={(v) => updateForm({ description: v })}
              multiline
              textAlignVertical="top"
            />
          </View>

          {/* Price */}
          <View className={sectionClass}>
            <Text className={labelClass}>Monthly rent (₹)</Text>
            <TextInput
              className={inputClass}
              placeholder="e.g. 15000 (monthly rent)"
              placeholderTextColor={THEME.secondary}
              value={form.price}
              onChangeText={(v) => updateForm({ price: v })}
              keyboardType="numeric"
            />
            <Text className="text-xs text-secondary mt-1.5 ml-1">
              Valid range: ₹1 – ₹{MAX_PRICE.toLocaleString("en-IN")}
            </Text>
          </View>

          <View className={sectionClass}>
            <Text className={labelClass}>Security deposit (₹)</Text>
            <TextInput
              className={inputClass}
              placeholder="Blank if unknown, 0 if waived"
              placeholderTextColor={THEME.secondary}
              value={form.securityDeposit}
              onChangeText={(v) => updateForm({ securityDeposit: v })}
              keyboardType="numeric"
            />
          </View>

          {/* Property Type */}
          <View className={sectionClass}>
            <Text className={labelClass}>Room type</Text>
            <View className="flex-row flex-wrap gap-2">
              {TYPES.map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => updateForm({ type: t })}
                  className={`px-4 py-2 rounded-full border ${
                    form.type === t
                      ? "bg-primary border-primary"
                      : "bg-surface border-border"
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold capitalize ${
                      form.type === t ? "text-surface" : "text-body"
                    }`}
                  >
                    {t.replace(/_/g, " ")}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className={sectionClass}>
            <Text className={labelClass}>Preferred residents</Text>
            <View className="flex-row flex-wrap gap-2">
              {(["any", "male", "female"] as const).map((preference) => (
                <TouchableOpacity
                  key={preference}
                  onPress={() => updateForm({ genderPreference: preference })}
                  className={`px-4 py-2 rounded-full border ${
                    form.genderPreference === preference
                      ? "bg-primary border-primary"
                      : "bg-surface border-border"
                  }`}
                >
                  <Text className={`text-sm font-semibold capitalize ${
                    form.genderPreference === preference ? "text-surface" : "text-body"
                  }`}>
                    {preference === "any" ? "Any" : preference === "male" ? "Men" : "Women"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View className={sectionClass}>
            <Toggle
              label="Food included"
              description="Meals are included in the monthly rent"
              value={form.foodIncluded}
              onChange={(v) => updateForm({ foodIncluded: v })}
            />
          </View>
          <ReportedSignal
            label="AC included in rent?"
            value={form.acIncluded}
            onChange={(acIncluded) => updateForm({ acIncluded })}
          />
          <ReportedSignal
            label="Near a metro station?"
            value={form.nearMetro}
            onChange={(nearMetro) => updateForm({ nearMetro })}
          />

          <View className={sectionClass}>
            <Text className={labelClass}>Available from (optional)</Text>
            <TextInput
              className={inputClass}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={THEME.secondary}
              value={form.availableFrom}
              onChangeText={(v) => updateForm({ availableFrom: v })}
              autoCapitalize="none"
            />
          </View>

          <View className={sectionClass}>
            <Text className={labelClass}>Amenities (comma-separated)</Text>
            <TextInput
              className={inputClass}
              placeholder="Wi-Fi, laundry, AC, attached bathroom"
              placeholderTextColor={THEME.secondary}
              value={form.amenities}
              onChangeText={(v) => updateForm({ amenities: v })}
              maxLength={1000}
            />
          </View>

          {/* Bedrooms / Bathrooms */}
          <View className="flex-row gap-4 mb-5">
            <Counter
              label="Bedrooms"
              value={form.bedrooms}
              onChange={(v) => updateForm({ bedrooms: v })}
            />
            <Counter
              label="Bathrooms"
              value={form.bathrooms}
              onChange={(v) => updateForm({ bathrooms: v })}
            />
          </View>

          <View className={sectionClass}>
            <Text className={labelClass}>Area (sq ft)</Text>
            <TextInput
              className={inputClass}
              placeholder="e.g. 1200"
              placeholderTextColor={THEME.secondary}
              value={form.areaSqft}
              onChangeText={(v) => updateForm({ areaSqft: v })}
              keyboardType="numeric"
            />
          </View>

          {/* Location */}
          <View className={sectionClass}>
            <Text className={labelClass}>Address</Text>
            <TextInput
              className={inputClass}
              placeholder="Street address"
              placeholderTextColor={THEME.secondary}
              value={form.address}
              onChangeText={(v) => updateForm({ address: v })}
            />
          </View>

          <View className={sectionClass}>
            <Text className={labelClass}>City</Text>
            <TextInput
              className={inputClass}
              placeholder="Delhi or New Delhi"
              placeholderTextColor={THEME.secondary}
              value={form.city}
              onChangeText={(v) => updateForm({ city: v })}
            />
          </View>

          <View className={sectionClass}>
            <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:form.editorial}}
              className="min-h-12 justify-center" onPress={()=>updateForm({editorial:!form.editorial})}>
              <Text className="text-base font-semibold text-primary">{form.editorial?"✓ ":"○ "}Habirove editorial listing</Text>
            </TouchableOpacity>
            {form.editorial?<Text>Only choose this for content produced by Habirove. Owner listings require a publisher code.</Text>:<>
            <Text className={labelClass}>Public publisher code</Text>
            <TextInput accessibilityLabel="Public publisher code" className={inputClass} value={form.publisherKey}
              onChangeText={publisherKey=>updateForm({publisherKey})} autoCapitalize="none" placeholder="Assigned UUID for owner listings"/>
            <Text className="mt-2 text-sm text-secondary">Reuse the same random code for the same owner. Never paste an account ID.</Text></>}
          </View>
          {/* Coordinates */}
          <View className={sectionClass}>
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className={labelClass}>Coordinates</Text>
              <TouchableOpacity
                onPress={handleDetectLocation}
                disabled={detectingLocation}
                className="flex-row items-center gap-1 bg-mint px-3 py-1.5 rounded-full"
              >
                {detectingLocation ? (
                  <ActivityIndicator size="small" color={THEME.primary} />
                ) : (
                  <Ionicons name="locate-outline" size={13} color={THEME.primary} />
                )}
                <Text className="text-primary text-xs font-semibold">
                  {detectingLocation ? "Detecting..." : "Use current location"}
                </Text>
              </TouchableOpacity>
            </View>

            <Text className="text-xs text-secondary mb-2">Use current location only when you are physically at the PG; otherwise enter the PG’s coordinates manually.</Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <TextInput
                  className={inputClass}
                  placeholder="Latitude"
                  placeholderTextColor={THEME.secondary}
                  value={form.latitude}
                  onChangeText={(v) => updateForm({ latitude: v })}
                  keyboardType="numeric"
                />
              </View>
              <View className="flex-1">
                <TextInput
                  className={inputClass}
                  placeholder="Longitude"
                  placeholderTextColor={THEME.secondary}
                  value={form.longitude}
                  onChangeText={(v) => updateForm({ longitude: v })}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* Toggles */}
          <View className="gap-3 mb-5">
            <Toggle
              label="Featured Property"
              description="Show this in the Featured section on home"
              value={form.isFeatured}
              onChange={(v) => updateForm({ isFeatured: v })}
            />
          </View>

          {/* Submit */}
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting || uploadingImages}
            className="bg-primary rounded-2xl py-4 items-center"
            style={{
              shadowColor: THEME.primary,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 8,
              elevation: 4,
              opacity: submitting || uploadingImages ? 0.7 : 1,
            }}
          >
            {submitting ? (
              <ActivityIndicator color={THEME.surface} />
            ) : (
              <Text className="text-surface font-bold text-base">
                Publish PG Listing
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}