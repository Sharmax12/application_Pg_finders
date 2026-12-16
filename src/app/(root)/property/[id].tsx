import { COLORS as THEME } from "../../../../lib/theme";
import ListingActions from "../../../../components/ListingActions";
import {hidden,useHidden} from "../../../../store/hiddenListings";
import { openEnquiry, roomLink } from "../../../../lib/housingLinks";
import { hasSaveIntent, clearSaveIntent } from "../../../../lib/saveIntent";
import { useSavedProperty } from "../../../../hooks/useSavedProperty";
import { useAuth } from "@clerk/expo";
import { useSuperbase as useSupabase } from "../../../../hooks/useSuperbase";
import ImageViewer from "../../../../components/ImageViewer";
import { formatPrice } from "../../../../lib/utils";
import { queryProperties } from "../../../../lib/propertyData";
import { ACTIVE_RENTAL_RELATION } from "../../../../lib/activeRentals";
import type { ListingVerificationStatus } from "../../../../lib/ownerVerification";
import {
  readLocalProductData,
  toggleGuestSaved,
} from "../../../../lib/localProductStorage";
import { supabase } from "../../../../lib/superbase";
import { useUserStore } from "../../../../store/userStore";
import type { Property } from "../../../../types/types";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Linking,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

const { width } = Dimensions.get("window");

export default function PropertyDetailScreen() {
  const { id, resumeSave } = useLocalSearchParams<{ id: string; resumeSave?: string }>();
  return <PropertyDetail key={id} id={id} resumeSave={resumeSave} />;
}

function PropertyDetail({ id, resumeSave }: { id: string; resumeSave?: string }) {
  const exclusions = useHidden(state=>state.keys);
  const { userId } = useAuth();
  const router = useRouter();
  const isAdmin = useUserStore((state) => state.isAdmin);

  const [property, setProperty] = useState<Property | null>(null);
  const [guestSaved, setGuestSaved] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [listingVerification, setListingVerification] =
    useState<ListingVerificationStatus | null>(null);
  const [verificationLoading, setVerificationLoading] = useState(true);
  const [verificationError, setVerificationError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const savedIntent = useRef<string | null>(null);
  const [saveNotice, setSaveNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [openingContact, setOpeningContact] = useState(false);
  const contactPending = useRef(false);

  const { isSaved, saveLoading, toggleSave, ensureSaved } = useSavedProperty(id ?? "");
  const saved = userId ? isSaved : guestSaved;
  const authSupabase = useSupabase();

  useEffect(() => {
    let isCurrent = true;

    const fetchProperty = async () => {
      try {
        const { data, error } = await queryProperties<Property>((columns) =>
          supabase
            .from(ACTIVE_RENTAL_RELATION)
            .select(columns)
            .eq("id", id)
            .maybeSingle(),
        );

        if (error) {
          throw error;
        }

        if (isCurrent) {
          setProperty(data);
        }
      } catch (fetchError) {
        console.error("Failed to fetch property details:", fetchError);
        if (isCurrent) {
          setLoadError(true);
          setProperty(null);
        }
      } finally {
        if (isCurrent) {
          setLoading(false);
        }
      }
    };

    void fetchProperty();

    return () => {
      isCurrent = false;
    };
  }, [id, attempt]);

  useEffect(() => {
    let isCurrent = true;
    void (async () => {
      try {
        const { data, error } = await supabase
          .from("listing_verification_status")
          .select("property_id,owner_status,listing_status,owner_verified_at,last_verified_at")
          .eq("property_id", id)
          .maybeSingle();
        if (error) throw error;
        if (isCurrent) {
          setListingVerification(data as ListingVerificationStatus | null);
        }
      } catch (error) {
        console.error("Could not load listing verification status:", error);
        if (isCurrent) setVerificationError(true);
      } finally {
        if (isCurrent) setVerificationLoading(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [id]);

  useEffect(() => {
    if (userId || !property || property.id !== id) return undefined;
    let active = true;
    void readLocalProductData()
      .then(({ data }) => {
        if (active) {
          setGuestSaved(data.guestSaved.some((item) => item.id === property.id));
        }
      })
      .catch((error: unknown) => {
        console.error("Could not read the guest shortlist:", error);
      });
    return () => {
      active = false;
    };
  }, [id, property, userId]);

  useEffect(() => {
    if ((property&&hidden(property,exclusions)) || !userId || resumeSave !== "1" || !property || property.id !== id || property.is_sold || savedIntent.current === id) return;
    savedIntent.current = id;
    let active = true;
    void (async () => {
      if (!await hasSaveIntent(id) || !active) return;
      try {
        if (await ensureSaved()) {
          await clearSaveIntent();
          if (active) setSaveNotice("Saved to your shortlist.");
        }
      } catch {
        if (active) setSaveNotice("We couldn’t save this room. Tap the heart to retry.");
      }
    })();
    return () => { active = false; savedIntent.current = null; };
  }, [userId, resumeSave, id, property, ensureSaved, exclusions]);

  const deleteProperty = async () => {
    try {
      const { error } = await authSupabase
        .from("properties")
        .delete()
        .eq("id", id);

      if (error) {
        throw error;
      }
      router.replace("/(root)/(tabs)");
    } catch (deleteError) {
      console.error("Failed to delete property:", deleteError);
      Alert.alert("Unable to delete property", "Please try again.");
    }
  };

  const handleDelete = () => {
    Alert.alert("Remove PG listing", "Are you sure you want to remove this PG listing?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          void deleteProperty();
        },
      },
    ]);
  };

  const markPropertySold = async () => {
    try {
      const { error } = await authSupabase
        .from("properties")
        .update({ is_sold: true })
        .eq("id", id);

      if (error) {
        throw error;
      }
      setProperty((prev) => (prev ? { ...prev, is_sold: true } : prev));
    } catch (updateError) {
      console.error("Failed to mark property as sold:", updateError);
      Alert.alert("Unable to update property", "Please try again.");
    }
  };

  const handleMarkSold = () => {
    Alert.alert("Mark unavailable", "Are you sure this PG is no longer available?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Mark unavailable",
        onPress: () => {
          void markPropertySold();
        },
      },
    ]);
  };

  const supportWhatsApp = (process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP ?? "").replace(/\D/g, "");
  const contactConfigured = /^[1-9]\d{9,14}$/.test(supportWhatsApp);

  const handleContact = async () => {
    if (contactPending.current || !property || !contactConfigured || property.is_sold) return;
    contactPending.current = true;
    setOpeningContact(true);
    const listingTitle = property.title ?? "a PG listing";
    const message = `Hi Habirove team, I'm interested in "${listingTitle}". Could you connect me with the owner or manager?`;
    const url = `https://wa.me/${supportWhatsApp}?text=${encodeURIComponent(message)}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Could not open WhatsApp", "Check your connection or try again. No booking or payment has been made.");
    } finally {
      contactPending.current = false;
      setOpeningContact(false);
    }
  };

  const handleToggleSave = async () => {
    if (!userId) {
      if (!property) return;
      try {
        const { data } = await toggleGuestSaved(property);
        const nextSaved = data.guestSaved.some((item) => item.id === property.id);
        setGuestSaved(nextSaved);
        setSaveNotice(nextSaved ? "Saved on this device." : "Removed from this device.");
      } catch (error) {
        console.error("Could not update the guest shortlist:", error);
        Alert.alert("Unable to save this place", "Please try again.");
      }
      return;
    }

    try {
      await toggleSave();
    } catch (error) {
      console.error("Failed to update saved property:", error);
      Alert.alert("Unable to update saved properties", "Please try again.");
    }
  };

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / width);
    setActiveIndex(index);
  };

  const goBack = () => router.canGoBack() ? router.back() : router.replace("/(root)/(tabs)/search");

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator accessibilityLabel="Loading room details" size="large" color={THEME.primary} />
      </View>
    );
  }

  if (property && hidden(property,exclusions)) return (
    <SafeAreaView className="flex-1 justify-center bg-canvas px-6">
      <Text accessibilityRole="header" className="text-2xl font-bold text-primary">This room is hidden</Text>
      <Text className="mt-2 text-base text-secondary">You can restore hidden rooms and publishers in Profile.</Text>
      <TouchableOpacity accessibilityRole="button" className="min-h-12 justify-center" onPress={goBack}><Text className="font-semibold text-primary underline">Back to housing</Text></TouchableOpacity>
    </SafeAreaView>
  );
  if (!property) {
    return (
      <SafeAreaView className="flex-1 justify-center bg-canvas px-6">
        <Text accessibilityRole="header" className="text-2xl font-bold text-primary">{loadError ? "Room details couldn’t load" : "This room is no longer listed"}</Text>
        <Text className="mt-2 text-base text-secondary">{loadError ? "Check your connection and try this room again." : "Explore other PGs, or tell us the area and budget you need."}</Text>
        {loadError && <TouchableOpacity accessibilityRole="button" onPress={() => { setLoading(true); setLoadError(false); setAttempt(v => v + 1); }} className="mt-4 min-h-12 justify-center"><Text className="font-bold text-primary underline">Retry room</Text></TouchableOpacity>}
        <TouchableOpacity accessibilityRole="button" onPress={() => router.replace("/(root)/(tabs)/search")} className="min-h-12 justify-center"><Text className="font-bold text-primary underline">Browse other PGs</Text></TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => void openEnquiry(loadError ? "listing" : "housing", id)} className="min-h-12 justify-center"><Text className="font-bold text-primary underline">Ask Habirove</Text></TouchableOpacity>
      </SafeAreaView>
    );
  }

  const safeImages = Array.isArray(property.images)
    ? property.images.filter((uri) => typeof uri === "string" && uri.length > 0)
    : [];
  const description = typeof property.description === "string" ? property.description : "";
  const coordinates =
    typeof property.latitude === "number" &&
    typeof property.longitude === "number" &&
    Number.isFinite(property.latitude) &&
    Number.isFinite(property.longitude) &&
    property.latitude >= -90 &&
    property.latitude <= 90 &&
    property.longitude >= -180 &&
    property.longitude <= 180
      ? { latitude: property.latitude, longitude: property.longitude }
      : null;
  const hasCoordinates = coordinates !== null;
  const mapUrl = coordinates
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coordinates.longitude - 0.003
      }%2C${coordinates.latitude - 0.003}%2C${coordinates.longitude + 0.003}%2C${coordinates.latitude + 0.003
      }&layer=mapnik&marker=${coordinates.latitude}%2C${coordinates.longitude}`
    : null;

  const isLongDesc = description.length > 150;
  const displayDesc =
    expanded || !isLongDesc ? description : description.slice(0, 150) + "...";

  return (
    <View className="flex-1 bg-surface">
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Image Carousel */}
        <View>
          <View style={{ opacity: property.is_sold ? 0.5 : 1 }}>
            <FlatList
              data={safeImages}
              keyExtractor={(_, i) => i.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    setImageViewerVisible(true);
                  }}
                >
                  <Image
                    source={{ uri: item }}
                    style={{ width, height: 300 }}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              )}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onScroll={onScroll}
              scrollEventThrottle={16}
            />
          </View>

          {!safeImages.length && <View className="h-40 items-center justify-end bg-canvas pb-4"><Text className="text-secondary">Room photos haven’t been added.</Text></View>}

          {/* Image count badge */}
          {safeImages.length > 0 && <View className="absolute bottom-3 right-4 bg-black/50 px-3 py-1 rounded-full">
            <Text className="text-surface text-xs font-medium">
              {activeIndex + 1}/{safeImages.length}
            </Text>
          </View>}

          {/* Dot indicators */}
          {safeImages.length > 1 && (
            <View className="absolute bottom-3 left-0 right-0 flex-row justify-center gap-1">
              {safeImages.map((_, i) => (
                <View
                  key={i}
                  className={`h-1.5 rounded-full ${
                    i === activeIndex ? "w-4 bg-surface" : "w-1.5 bg-surface/50"
                  }`}
                />
              ))}
            </View>
          )}

          {/* Back + Save buttons */}
          <SafeAreaView className="absolute top-0 left-0 right-0">
            <View className="flex-row items-center justify-between px-4 pt-2">
              <TouchableOpacity
                accessibilityRole="button" accessibilityLabel="Back to housing" onPress={goBack}
                className="w-12 h-12 bg-surface rounded-full items-center justify-center"
                style={{ elevation: 3 }}
              >
                <Ionicons name="arrow-back" size={20} color={THEME.heading} />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button" accessibilityLabel={saved ? "Remove from shortlist" : "Save this room"} accessibilityState={{ selected: saved, busy: Boolean(userId && saveLoading) }}
                onPress={handleToggleSave}
                disabled={Boolean(userId && saveLoading)}
                className="w-12 h-12 bg-surface rounded-full items-center justify-center"
                style={{ elevation: 3 }}
              >
                <Ionicons
                  name={saved ? "heart" : "heart-outline"}
                  size={20}
                  color={saved ? THEME.danger : THEME.heading}
                />
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </View>

        {/* Content */}
        <View
          className="px-5 pt-5 pb-8"
          style={{ opacity: property.is_sold ? 0.6 : 1 }}
        >
          {/* Badges */}
          <View className="flex-row gap-2 mb-3 flex-wrap">
            <View className="bg-canvas px-3 py-1 rounded-full">
              <Text className="text-primary text-xs font-semibold capitalize">
                {(property.room_type || "Room").replace(/_/g, " ")}
              </Text>
            </View>
            {property.is_featured && (
              <View className="bg-accent-wash px-3 py-1 rounded-full">
                <Text className="text-accent text-xs font-semibold">
                  ⭐ Featured
                </Text>
              </View>
            )}
            {property.is_sold && (
              <View className="bg-danger-surface px-3 py-1 rounded-full">
                <Text className="text-danger text-xs font-semibold">Unavailable</Text>
              </View>
            )}
          </View>

          {/* Title + Price */}
          <Text className="text-2xl font-bold text-heading mb-1">
            {property.title}
          </Text>
          <Text className="text-primary text-xl font-bold mb-1">
            {typeof property.monthly_rent === "number" ? `${formatPrice(property.monthly_rent)}/month` : "Rent not set"}
          </Text>
          <Text className="mb-4 text-xs leading-5 text-secondary">
            Owner-reported details. Confirm rent, charges and availability
            directly with the owner.
          </Text>

          <View className="mb-4 rounded-2xl border border-border bg-surface p-4">
            <View className="flex-row items-center gap-2">
              <Ionicons
                name={listingVerification?.listing_status === "verified" ? "shield-checkmark" : "shield-outline"}
                size={20}
                color={listingVerification?.listing_status === "verified" ? THEME.primary : THEME.secondary}
              />
              <Text className="font-semibold text-heading">
                {verificationLoading
                  ? "Checking verification status…"
                  : verificationError
                    ? "Verification status unavailable"
                    : "Verification status"}
              </Text>
            </View>
            {!verificationLoading && !verificationError ? (
              <>
                <Text className="ml-7 mt-2 text-sm text-body">
                  Owner identity: {listingVerification?.owner_status === "verified"
                    ? "Verified"
                    : listingVerification?.owner_status === "changes_requested"
                      ? "Changes requested"
                      : "Not verified"}
                </Text>
                <Text className="ml-7 mt-1 text-sm text-body">
                  Listing details: {listingVerification?.listing_status === "verified"
                    ? "Verified"
                    : listingVerification?.listing_status === "changes_requested"
                      ? "Changes requested"
                      : "Not verified"}
                </Text>
              </>
            ) : null}
            {!verificationLoading && !verificationError && listingVerification?.owner_verified_at ? (
              <Text className="ml-7 mt-1 text-xs text-secondary">
                Owner identity last verified {new Date(listingVerification.owner_verified_at).toLocaleDateString("en-IN")}
              </Text>
            ) : null}
            {!verificationLoading && !verificationError && listingVerification?.last_verified_at ? (
              <Text className="ml-7 mt-1 text-xs text-secondary">
                Listing last verified {new Date(listingVerification.last_verified_at).toLocaleDateString("en-IN")}
              </Text>
            ) : null}
            <Text className="mt-2 text-xs leading-5 text-secondary">
              Owner identity and listing details are verified separately. Neither status is a physical safety inspection.
            </Text>
            {verificationError ? (
              <Text className="mt-1 text-xs text-secondary">
                Confirm this information with Habirove before relying on it.
              </Text>
            ) : null}
          </View>

          {saveNotice ? <Text accessibilityLiveRegion="polite" className="mb-2 text-sm text-primary">{saveNotice}</Text> : null}
          <View className="mb-4 flex-row flex-wrap items-center gap-3">
            {!property.is_sold && <TouchableOpacity accessibilityRole="button" onPress={() => void openEnquiry("listing", id)} className="min-h-12 justify-center rounded-xl bg-primary px-4"><Text className="font-semibold text-surface">Enquire about this room</Text></TouchableOpacity>}
            <TouchableOpacity accessibilityRole="button" onPress={() => void Share.share({ message: roomLink(id) }).catch(() => Alert.alert("Couldn’t share the room", "Try again from this screen."))} className="min-h-12 justify-center px-2"><Text className="font-semibold text-primary underline">Share room</Text></TouchableOpacity>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => userId
              ? router.push({ pathname: "/(root)/owner-verification", params: { propertyId: id } })
              : router.push("/sign-in")}
            className="mb-5 min-h-12 justify-center rounded-xl border border-border px-4 py-3"
          >
            <Text className="text-center font-semibold text-primary">I manage this property — request verification</Text>
          </TouchableOpacity>

          {/* Specs Row */}
          <View className="flex-row justify-between bg-canvas rounded-2xl p-4 mb-5">
            <SpecItem
              icon="bed-outline"
              label="Beds"
              value={`${property.bedrooms}`}
            />
            <SpecItem
              icon="water-outline"
              label="Baths"
              value={`${property.bathrooms}`}
            />
            <SpecItem
              icon="expand-outline"
              label="Area"
              value={typeof property.area_sqft === "number" && property.area_sqft > 0 ? `${property.area_sqft} ft²` : "—"}
            />
            <SpecItem icon="home-outline" label="Room type" value={(property.room_type || "Room").replace(/_/g, " ")} />
          </View>

          <View className="flex-row flex-wrap gap-2 mb-5">
            <View className="bg-canvas rounded-xl px-3 py-2">
              <Text className="text-xs text-secondary">Security deposit</Text>
              <Text className="text-sm font-semibold text-heading">
                {typeof property.security_deposit === "number"
                  ? formatPrice(property.security_deposit)
                  : "Not specified"}
              </Text>
            </View>
            <View className="bg-canvas rounded-xl px-3 py-2">
              <Text className="text-xs text-secondary">Preference</Text>
              <Text className="text-sm font-semibold text-heading capitalize">
                {property.gender_preference === "any" ? "Any" : property.gender_preference}
              </Text>
            </View>
            <View className="bg-canvas rounded-xl px-3 py-2">
              <Text className="text-xs text-secondary">Meals in rent</Text>
              <Text className="text-sm font-semibold text-heading">
                {property.food_included === true ? "Included" : property.food_included === false ? "Separate" : "Ask the manager"}
              </Text>
            </View>
          </View>

          {!property.is_sold && (
            <View className="mb-5 border-y border-border py-4">
              <Text accessibilityRole="header" className="text-base font-bold text-primary">What about dinner?</Text>
              <Text className="mt-1 text-sm leading-5 text-secondary">
                {property.food_included === true
                  ? "Check which nights are covered and whether declining a meal changes the rent."
                  : property.food_included === false
                    ? "Budget separately for food. Include breakfast, lunch and weekends too."
                    : "Ask the manager which meals are included before estimating food costs."}
              </Text>
              <TouchableOpacity accessibilityRole="link" accessibilityHint="Opens a building interest form with the room reference. No subscription."
                onPress={() => void openEnquiry("tiffin", id)} className="min-h-12 justify-center">
                <Text className="font-semibold text-primary underline">Request tiffin updates for this PG</Text>
              </TouchableOpacity>
              <Text className="text-sm leading-5 text-secondary">Future service only. We’ll include the room reference in the form.</Text>
            </View>
          )}

          {property.available_from && (
            <View className="flex-row items-center gap-2 mb-5">
              <Ionicons name="calendar-outline" size={16} color={THEME.secondary} />
              <Text className="text-sm text-body">
                Owner-reported availability from {new Date(`${property.available_from}T00:00:00`).toLocaleDateString()}
              </Text>
            </View>
          )}

          {property.amenities?.length > 0 && (
            <View className="mb-5">
              <Text className="text-base font-bold text-heading mb-2">Amenities</Text>
              <View className="flex-row flex-wrap gap-2">
                {property.amenities.map((amenity) => (
                  <View key={amenity} className="bg-canvas px-3 py-1.5 rounded-full">
                    <Text className="text-xs font-medium text-primary">{amenity}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Description */}
          <Text className="text-base font-bold text-heading mb-2">
            Description
          </Text>
          <Text className="text-secondary text-sm leading-6 mb-1">
            {displayDesc}
          </Text>
          {isLongDesc && (
            <TouchableOpacity
              onPress={() => {
                setExpanded(!expanded);
              }}
            >
              <Text className="text-primary text-sm font-medium mb-5">
                {expanded ? "Show less" : "Read more"}
              </Text>
            </TouchableOpacity>
          )}

          <View className="mb-5" />

          {/* Location */}
          <Text className="text-base font-bold text-heading mb-2">
            Location
          </Text>
          <View className="flex-row items-center gap-2 mb-4">
            <Ionicons name="location-outline" size={16} color={THEME.secondary} />
            <Text className="text-secondary text-sm flex-1">
              {property.address}, {property.city}
            </Text>
          </View>

          {!property.is_sold&&<ListingActions property={property}/>}

          {/* Map Preview */}
          {hasCoordinates && mapUrl ? (
            <TouchableOpacity
              onPress={() => {
                router.push({
                  pathname: "/(root)/property/map",
                  params: {
                    latitude: String(property.latitude),
                    longitude: String(property.longitude),
                    title: property.title,
                    address: `${property.address}, ${property.city}`,
                  },
                });
              }}
              activeOpacity={0.9}
              className="rounded-2xl overflow-hidden mb-6"
              style={{ height: 200 }}
            >
              <WebView
                source={{ uri: mapUrl }}
                style={{ flex: 1 }}
                scrollEnabled={false}
                pointerEvents="none"
              />
              <View className="absolute bottom-3 right-3 bg-surface/90 px-3 py-1 rounded-full flex-row items-center gap-1">
                <Ionicons name="expand-outline" size={12} color={THEME.heading} />
                <Text className="text-body text-xs font-medium">Tap to expand</Text>
              </View>
            </TouchableOpacity>
          ) : (
            <View className="rounded-2xl bg-canvas items-center justify-center mb-6 px-5" style={{ height: 120 }}>
              <Ionicons name="location-outline" size={24} color={THEME.secondary} />
              <Text className="mt-2 text-center text-sm text-secondary">
                Map coordinates have not been added to this listing.
              </Text>
            </View>
          )}

          {contactConfigured && !property.is_sold && (
            <TouchableOpacity accessibilityRole="button" disabled={openingContact} onPress={() => void handleContact()} className="mb-4 min-h-12 justify-center">
              <Text className="font-semibold text-primary underline">{openingContact ? "Opening WhatsApp…" : "Message Habirove on WhatsApp"}</Text>
            </TouchableOpacity>
          )}

          {/* Admin Actions */}
          {isAdmin && (
            <View className="flex-row gap-3">
              {!property.is_sold && (
                <TouchableOpacity
                  onPress={handleMarkSold}
                  className="flex-1 flex-row items-center justify-center gap-2 bg-accent-wash py-4 rounded-2xl border border-accent"
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color={THEME.accent}
                  />
                  <Text className="text-accent font-semibold">
                    Mark unavailable
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={handleDelete}
                className="flex-1 flex-row items-center justify-center gap-2 bg-danger-surface py-4 rounded-2xl border border-danger-border"
              >
                <Ionicons name="trash-outline" size={18} color={THEME.danger} />
                <Text className="text-danger font-semibold">Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Image Viewer */}
      <ImageViewer
        images={safeImages.map((uri) => ({ uri }))}
        imageIndex={Math.min(activeIndex, Math.max(0, safeImages.length - 1))}
        visible={imageViewerVisible}
        onRequestClose={() => {
          setImageViewerVisible(false);
        }}
      />
    </View>
  );
}

function SpecItem({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
}) {
  return (
    <View className="items-center gap-1">
      <Ionicons name={icon} size={20} color={THEME.primary} />
      <Text className="text-heading font-bold text-sm">{value}</Text>
      <Text className="text-secondary text-xs">{label}</Text>
    </View>
  );
}
