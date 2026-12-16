import { COLORS as THEME } from "../../../../lib/theme";
import { hidden, useHidden } from "../../../../store/hiddenListings";
import CompareTray from "../../../../components/CompareTray";
import { useAuth } from "@clerk/expo";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import PropertyCard from "../../../../components/PropertyCard";
import { useSuperbase } from "../../../../hooks/useSuperbase";
import { queryProperties } from "../../../../lib/propertyData";
import { ACTIVE_RENTAL_RELATION } from "../../../../lib/activeRentals";
import { syncGuestSavedForUser } from "../../../../lib/savedPropertySync";
import {
  readLocalProductData,
  removeGuestSaved,
  removeSavedDataForUser,
  replaceSavedSnapshotsForUser,
} from "../../../../lib/localProductStorage";
import { trackDiscoveryEvent } from "../../../../lib/analytics";
import type { Property } from "../../../../types/types";

function mergeProperties(...groups: Property[][]): Property[] {
  const byId = new Map<string, Property>();
  for (const group of groups) {
    for (const property of group) byId.set(property.id, property);
  }
  return [...byId.values()];
}

export default function Saved() {
  const exclusions = useHidden((state) => state.keys);
  const { userId } = useAuth();
  const router = useRouter();
  const authSupabase = useSuperbase();
  const [properties, setProperties] = useState<Property[]>([]);
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [propertyOwnerKey, setPropertyOwnerKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [storagePersistent, setStoragePersistent] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let isCurrent = true;

      const loadSavedProperties = async () => {
        const requestAttempt = retryCount + 1;
        setLoading(true);
        setError(null);
        setNotice(null);
        const ownerKey = userId ?? "guest";
        setPropertyOwnerKey(ownerKey);
        setProperties([]);
        setPendingIds([]);

        try {
          const local = await readLocalProductData();
          if (!isCurrent) return;
          setStoragePersistent(local.persistent);

          if (!userId) {
            setProperties(local.data.guestSaved);
            setPendingIds([]);
            setLoading(false);
            return;
          }

          const initialSnapshots =
            local.data.savedSnapshotsByUser[userId] ?? [];
          const initialPending =
            local.data.pendingSavedByUser[userId] ?? [];
          setProperties(mergeProperties(initialSnapshots, initialPending));
          setPendingIds(initialPending.map((property) => property.id));

          const syncResult = await syncGuestSavedForUser(userId, authSupabase);
          if (!isCurrent) return;
          if (syncResult.failed > 0) {
            setNotice(
              syncResult.added > 0
                ? `${syncResult.added} saved place${syncResult.added === 1 ? "" : "s"} added to your account. ${syncResult.failed} place${syncResult.failed === 1 ? "" : "s"} could not sync and remain on this device.`
                : `${syncResult.failed} place${syncResult.failed === 1 ? "" : "s"} could not sync and remain on this device.`,
            );
          } else if (syncResult.added > 0) {
            setNotice(
              `${syncResult.added} saved place${syncResult.added === 1 ? "" : "s"} added to your account.`,
            );
          } else if (syncResult.synced > 0) {
            setNotice("Your saved places are already on this account.");
          }

          const refreshedLocal = await readLocalProductData();
          if (!isCurrent) return;
          setStoragePersistent(refreshedLocal.persistent);
          const pending =
            refreshedLocal.data.pendingSavedByUser[userId] ?? [];
          setPendingIds(pending.map((property) => property.id));
          setProperties(
            mergeProperties(
              refreshedLocal.data.savedSnapshotsByUser[userId] ?? [],
              pending,
            ),
          );

          const { data: savedRows, error: savedError } = await authSupabase
            .from("saved_properties")
            .select("property_id")
            .eq("user_clerk_id", userId);
          if (savedError) throw savedError;

          const propertyIds = [
            ...new Set(
              (savedRows ?? [])
                .map((row: { property_id: string }) => row.property_id)
                .filter(Boolean),
            ),
          ];
          if (propertyIds.length === 0) {
            await replaceSavedSnapshotsForUser(userId, []);
            if (isCurrent) setProperties(pending);
            return;
          }

          const { data, error: propertyError } = await queryProperties<
            Property[]
          >((columns) =>
            authSupabase
              .from(ACTIVE_RENTAL_RELATION)
              .select(columns)
              .in("id", propertyIds),
          );
          if (propertyError) throw propertyError;

          const byId = new Map(
            ((data ?? []) as Property[]).map((property) => [
              property.id,
              property,
            ]),
          );
          const liveProperties = propertyIds
            .map((propertyId) => byId.get(propertyId))
            .filter((property): property is Property => Boolean(property));
          await replaceSavedSnapshotsForUser(userId, liveProperties);
          if (isCurrent) setProperties(mergeProperties(liveProperties, pending));
        } catch (loadError) {
          console.error(
            `Failed to load saved properties (attempt ${requestAttempt}):`,
            loadError,
          );
          if (isCurrent) {
            setError(
              "Saved places could not refresh. Showing any places cached on this device.",
            );
          }
        } finally {
          if (isCurrent) setLoading(false);
        }
      };

      void loadSavedProperties();
      return () => {
        isCurrent = false;
      };
    }, [authSupabase, retryCount, userId]),
  );

  const visibleProperties =
    propertyOwnerKey === (userId ?? "guest")
      ? properties.filter((property) => !hidden(property, exclusions))
      : [];
  const handleSignInToSync = () => {
    void trackDiscoveryEvent("guest_save_signin");
    router.push({ pathname: "/sign-in", params: { returnSaved: "1" } });
  };
  const removeSavedProperty = async (id: string) => {
    try {
      if (userId) {
        const { error: deleteError } = await authSupabase
          .from("saved_properties")
          .delete()
          .eq("user_clerk_id", userId)
          .eq("property_id", id);
        if (deleteError) throw deleteError;
        await removeSavedDataForUser(userId, id);
      } else {
        await removeGuestSaved(id);
      }
      setProperties((current) =>
        current.filter((property) => property.id !== id),
      );
      setPendingIds((current) => current.filter((pendingId) => pendingId !== id));
    } catch (removeError) {
      console.error("Failed to remove a saved property:", removeError);
      setError("Could not remove this saved place. Please try again.");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <FlatList
        data={visibleProperties}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ padding: 20, paddingBottom: 100, flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View>
            {pendingIds.includes(item.id) && (
              <Text className="mb-1 text-xs font-semibold text-accent">
                Not synced yet · listing availability may have changed
              </Text>
            )}
            <PropertyCard
              property={item}
              showSave={!error && !pendingIds.includes(item.id)}
              onUnsave={() => {
                setProperties((current) =>
                  current.filter((property) => property.id !== item.id),
                );
              }}
            />
            {pendingIds.includes(item.id) && (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => void removeSavedProperty(item.id)}
                className="mb-4 min-h-12 justify-center self-start px-2"
              >
                <Text className="font-semibold text-primary underline">
                  Remove from shortlist
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
        ListHeaderComponent={
          <View className="mb-5">
            <Text className="text-2xl font-bold text-heading">Saved places</Text>
            <Text className="mt-1 text-sm leading-5 text-secondary">
              {userId
                ? "Your account places are kept separate from other accounts on this device."
                : "Saved on this device. Sign in when you want to sync your shortlist."}
            </Text>
            {error && (
              <Text accessibilityLiveRegion="polite" className="mt-3 text-sm text-accent">
                {error}
              </Text>
            )}
            {notice && (
              <Text accessibilityLiveRegion="polite" className="mt-3 text-sm font-semibold text-primary">
                {notice}
              </Text>
            )}
            {!storagePersistent && (
              <Text accessibilityLiveRegion="polite" className="mt-2 text-sm text-accent">
                Device storage is unavailable. Changes are only kept in memory until the app closes.
              </Text>
            )}
            {!userId && properties.length > 0 && (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={handleSignInToSync}
                className="mt-4 min-h-12 items-center justify-center rounded-xl bg-primary px-4"
              >
                <Text className="font-bold text-surface">Sign in to sync shortlist</Text>
              </TouchableOpacity>
            )}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View className="flex-1 items-center justify-center py-16">
              <ActivityIndicator size="large" color={THEME.primary} />
              <Text className="mt-3 text-secondary">Loading saved places…</Text>
            </View>
          ) : !userId ? (
            <View accessibilityLiveRegion="polite" className="items-center justify-center py-16">
              <Ionicons name="heart-outline" size={42} color={THEME.secondary} />
              <Text className="mt-3 text-lg font-semibold text-heading">
                No saved places yet
              </Text>
              <Text className="mt-1 max-w-xs text-center text-secondary">
                Tap a listing heart to keep a local shortlist. You can browse without an account.
              </Text>
            </View>
          ) : error ? (
            <View className="items-center justify-center py-16">
              <Ionicons name="cloud-offline-outline" size={40} color={THEME.secondary} />
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setRetryCount((count) => count + 1)}
                className="mt-3 min-h-12 justify-center rounded-xl bg-primary px-4"
              >
                <Text className="font-semibold text-surface">Try again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View accessibilityLiveRegion="polite" className="items-center justify-center py-16">
              <Ionicons name="heart-outline" size={40} color={THEME.secondary} />
              <Text className="mt-3 font-semibold text-heading">
                No saved places yet
              </Text>
              <Text className="mt-1 text-center text-secondary">
                Open a listing and save interesting places to compare later.
              </Text>
            </View>
          )
        }
      />
      <CompareTray />
    </SafeAreaView>
  );
}
