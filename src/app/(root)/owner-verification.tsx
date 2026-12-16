import { COLORS as THEME } from "../../../lib/theme";
import {
  ownerVerificationPayload,
  OWNER_VERIFICATION_COLUMNS,
  type OwnerVerificationRequest,
  type VerificationReviewStatus,
} from "../../../lib/ownerVerification";
import { useSuperbase } from "../../../hooks/useSuperbase";
import { useAuth } from "@clerk/expo";
import * as ImagePicker from "expo-image-picker";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const BUCKET = "owner-verification-documents";
type EvidenceAsset = ImagePicker.ImagePickerAsset;

const statusLabel: Record<VerificationReviewStatus, string> = {
  pending: "Awaiting admin review",
  verified: "Verified",
  changes_requested: "Changes requested",
  rejected: "Not approved",
};

function mimeDetails(asset: EvidenceAsset): { mimeType: string; extension: string } {
  const mimeType = asset.mimeType?.toLowerCase();
  if (mimeType === "image/jpeg") return { mimeType, extension: "jpg" };
  if (mimeType === "image/png") return { mimeType, extension: "png" };
  if (mimeType === "image/webp") return { mimeType, extension: "webp" };
  throw new Error("Choose a JPEG, PNG or WebP image.");
}

async function pickEvidence(): Promise<EvidenceAsset | null> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    quality: 0.65,
    base64: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset?.base64) throw new Error("The selected image could not be read. Choose another image.");
  mimeDetails(asset);
  return asset;
}

function DecisionStatus({ status }: { status: VerificationReviewStatus }) {
  const verified = status === "verified";
  return (
    <Text className={`mt-1 text-sm font-semibold ${verified ? "text-primary" : "text-body"}`}>
      {statusLabel[status]}
    </Text>
  );
}

export default function OwnerVerificationScreen() {
  const { propertyId } = useLocalSearchParams<{ propertyId?: string }>();
  const { isLoaded, userId } = useAuth();
  const router = useRouter();
  const client = useSuperbase();
  const [requests, setRequests] = useState<OwnerVerificationRequest[]>([]);
  const [identity, setIdentity] = useState<EvidenceAsset | null>(null);
  const [authority, setAuthority] = useState<EvidenceAsset | null>(null);
  const [propertyPhotos, setPropertyPhotos] = useState<EvidenceAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setRequests([]);
      setError("");
      const refreshing = reload > 0;
      if (refreshing) {
        setMessage((current) => current || "Refreshing verification history…");
      } else {
        setMessage("");
      }
      if (!userId || !propertyId) {
        setLoading(false);
        return () => {
          active = false;
        };
      }

      setLoading(true);
      void (async () => {
        try {
          const { data, error: queryError } = await client
            .from("owner_verification_requests")
            .select(OWNER_VERIFICATION_COLUMNS)
            .eq("owner_clerk_id", userId)
            .eq("property_id", propertyId)
            .order("created_at", { ascending: false });
          if (queryError) throw queryError;
          if (active) {
            setRequests((data ?? []) as OwnerVerificationRequest[]);
            setMessage((current) =>
              current === "Refreshing verification history…"
                ? "Verification history refreshed."
                : current,
            );
          }
        } catch (queryError) {
          console.error("Could not load owner verification requests:", queryError);
          if (active) setError("Couldn’t load your verification history. Reconnect and refresh.");
        } finally {
          if (active) setLoading(false);
        }
      })();

      return () => {
        active = false;
      };
    }, [client, propertyId, reload, userId]),
  );

  const chooseEvidence = async (
    label: string,
    setter: (asset: EvidenceAsset) => void,
  ) => {
    if (busy) return;
    try {
      setError("");
      const asset = await pickEvidence();
      if (asset) setter(asset);
    } catch (pickError) {
      console.error(`Could not choose ${label} evidence:`, pickError);
      setError(pickError instanceof Error ? pickError.message : `Couldn’t choose ${label} evidence.`);
    }
  };

  const addPropertyPhoto = async () => {
    if (busy || propertyPhotos.length >= 6) return;
    try {
      setError("");
      const asset = await pickEvidence();
      if (asset) setPropertyPhotos((current) => [...current, asset].slice(0, 6));
    } catch (pickError) {
      console.error("Could not choose a property photo:", pickError);
      setError(pickError instanceof Error ? pickError.message : "Couldn’t choose a property photo.");
    }
  };

  const submit = async () => {
    if (!userId || !propertyId || busy) return;
    if (!identity || !authority || propertyPhotos.length === 0) {
      setError("Add identity evidence, proof you can manage this property, and at least one property photo.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");
    const requestKey = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14).padEnd(12, "0")}`;
    const uploadedPaths: string[] = [];

    const upload = async (asset: EvidenceAsset, filename: string) => {
      const { mimeType } = mimeDetails(asset);
      if (!asset.base64) throw new Error("One selected image could not be read. Choose it again.");
      const path = `${userId}/${requestKey}/${filename}`;
      const bytes = Uint8Array.from(atob(asset.base64), (character) => character.charCodeAt(0));
      const { error: uploadError } = await client.storage
        .from(BUCKET)
        .upload(path, bytes, { contentType: mimeType, upsert: false });
      if (uploadError) throw uploadError;
      uploadedPaths.push(path);
      return path;
    };

    try {
      const identityDetails = mimeDetails(identity);
      const authorityDetails = mimeDetails(authority);
      const identityPath = await upload(identity, `identity.${identityDetails.extension}`);
      const authorityPath = await upload(authority, `authority.${authorityDetails.extension}`);
      const photoPaths: string[] = [];
      for (let index = 0; index < propertyPhotos.length; index += 1) {
        const asset = propertyPhotos[index];
        const details = mimeDetails(asset);
        photoPaths.push(
          await upload(asset, `property_${index + 1}.${details.extension}`),
        );
      }

      const payload = ownerVerificationPayload({
        ownerId: userId,
        propertyId,
        requestKey,
        identityPath,
        authorityPath,
        propertyPhotoPaths: photoPaths,
      });
      const { error: submitError } = await client.rpc(
        "submit_owner_verification",
        payload,
      );
      if (submitError) throw submitError;

      uploadedPaths.length = 0;
      setIdentity(null);
      setAuthority(null);
      setPropertyPhotos([]);
      setMessage("Submitted for review. Owner identity and listing verification are reviewed separately.");
      setReload((current) => current + 1);
    } catch (submitError) {
      console.error("Owner verification submission failed:", submitError);
      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await client.storage
          .from(BUCKET)
          .remove(uploadedPaths);
        if (cleanupError) {
          console.error("Could not clean up an incomplete verification upload:", cleanupError);
        }
      }
      setError(
        "Couldn’t confirm the request. Refresh review history before retrying; if it is still missing, check that the listing is available.",
      );
    } finally {
      setBusy(false);
    }
  };

  const pendingRequest = requests.some(
    (request) =>
      request.owner_status === "pending" || request.listing_status === "pending",
  );

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      >
        <TouchableOpacity
          accessibilityRole="button"
          disabled={busy}
          onPress={() => router.canGoBack() ? router.back() : router.replace("/(root)/(tabs)/search")}
          className="self-start py-3"
        >
          <Text className="font-semibold text-primary">Back to listing</Text>
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-primary">Verify this listing</Text>
        <Text className="mb-5 mt-2 leading-5 text-body">
          Listing reference: {propertyId || "not provided"}. Submit only for a property you own or are authorized to manage.
        </Text>

        {!isLoaded || loading ? (
          <ActivityIndicator color={THEME.primary} />
        ) : !userId ? (
          <TouchableOpacity
            accessibilityRole="button"
            className="min-h-12 items-center justify-center rounded-xl bg-primary px-4"
            onPress={() => router.push("/sign-in")}
          >
            <Text className="font-bold text-surface">Sign in to request verification</Text>
          </TouchableOpacity>
        ) : !propertyId ? (
          <Text className="text-body">Open a listing and choose “I manage this property” to start a request.</Text>
        ) : (
          <>
            <View className="mb-5 rounded-2xl border border-border bg-surface p-4">
              <Text className="text-lg font-bold text-heading">Your review history</Text>
              {error ? (
                <Text accessibilityRole="alert" className="mt-2 text-danger">{error}</Text>
              ) : requests.length === 0 ? (
                <Text className="mt-2 text-sm text-secondary">No verification request for this listing yet.</Text>
              ) : (
                requests.map((request) => (
                  <View key={request.id} className="mt-3 border-t border-border pt-3">
                    <Text className="text-sm font-semibold text-body">Owner identity</Text>
                    <DecisionStatus status={request.owner_status} />
                    <Text className="mt-2 text-sm font-semibold text-body">Listing verification</Text>
                    <DecisionStatus status={request.listing_status} />
                    {request.review_note ? (
                      <Text className="mt-2 text-sm text-body">Reviewer note: {request.review_note}</Text>
                    ) : null}
                    <Text className="mt-1 text-xs text-secondary">
                      Submitted {new Date(request.created_at).toLocaleDateString("en-IN")}
                    </Text>
                  </View>
                ))
              )}
              {error ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  className="mt-3 self-start rounded-xl bg-canvas px-4 py-3"
                  onPress={() => setReload((current) => current + 1)}
                >
                  <Text className="font-semibold text-primary">Refresh</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {pendingRequest ? (
              <Text className="mb-4 rounded-xl bg-mint p-4 text-sm leading-5 text-primary">
                A request is already being reviewed. You can submit new evidence after the review team requests changes.
              </Text>
            ) : (
              <>
                <Text className="mb-4 text-sm leading-5 text-body">
                  Upload an identity document, proof of ownership or management authority, and one to six property photos. Evidence is stored in a private bucket and is not included in public listing data. Images must be JPEG, PNG or WebP, up to 5 MB each.
                </Text>
                <Text className="mb-4 text-xs leading-5 text-secondary">
                  Do not upload resident documents, payment details, or information you are not authorized to share. Owner identity verification, listing verification and physical safety inspection are separate; verification is not a safety certification.
                </Text>

                <EvidencePicker
                  title="Owner identity document"
                  asset={identity}
                  disabled={busy}
                  onPick={() => void chooseEvidence("identity", setIdentity)}
                  onRemove={() => setIdentity(null)}
                />
                <EvidencePicker
                  title="Ownership or management authority"
                  asset={authority}
                  disabled={busy}
                  onPick={() => void chooseEvidence("authority", setAuthority)}
                  onRemove={() => setAuthority(null)}
                />
                <View className="mb-5">
                  <Text className="mb-2 text-sm font-semibold text-body">
                    Property photos ({propertyPhotos.length}/6)
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {propertyPhotos.map((asset, index) => (
                      <View key={`${asset.uri}-${index}`} className="relative">
                        <Image
                          source={{ uri: asset.uri }}
                          accessibilityLabel={`Selected property photo ${index + 1}`}
                          className="h-24 w-24 rounded-xl"
                        />
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`Remove property photo ${index + 1}`}
                          disabled={busy}
                          onPress={() => setPropertyPhotos((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                          className="absolute right-1 top-1 rounded-full bg-surface px-2 py-1"
                        >
                          <Text className="font-bold text-danger">×</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                    {propertyPhotos.length < 6 ? (
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel="Add property photo"
                        disabled={busy}
                        onPress={() => void addPropertyPhoto()}
                        className="h-24 w-24 items-center justify-center rounded-xl border border-border bg-surface"
                      >
                        <Text className="text-center font-semibold text-primary">Add photo</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>

                {error ? <Text accessibilityRole="alert" className="mb-3 text-danger">{error}</Text> : null}
                {message ? <Text accessibilityLiveRegion="polite" className="mb-3 text-primary">{message}</Text> : null}
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy }}
                  disabled={busy}
                  onPress={() => void submit()}
                  className="min-h-12 items-center justify-center rounded-xl bg-primary px-4 py-3"
                >
                  <Text className="font-bold text-surface">{busy ? "Uploading evidence…" : "Submit for review"}</Text>
                </TouchableOpacity>
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function EvidencePicker({
  title,
  asset,
  disabled,
  onPick,
  onRemove,
}: {
  title: string;
  asset: EvidenceAsset | null;
  disabled: boolean;
  onPick: () => void;
  onRemove: () => void;
}) {
  return (
    <View className="mb-5">
      <Text className="mb-2 text-sm font-semibold text-body">{title}</Text>
      <View className="flex-row items-center gap-3">
        {asset ? (
          <Image
            source={{ uri: asset.uri }}
            accessibilityLabel={`Selected ${title}`}
            className="h-20 w-20 rounded-xl"
          />
        ) : null}
        <TouchableOpacity
          accessibilityRole="button"
          disabled={disabled}
          onPress={onPick}
          className="min-h-12 justify-center rounded-xl border border-border bg-surface px-4 py-3"
        >
          <Text className="font-semibold text-primary">{asset ? "Choose another image" : "Choose image"}</Text>
        </TouchableOpacity>
        {asset ? (
          <TouchableOpacity
            accessibilityRole="button"
            disabled={disabled}
            onPress={onRemove}
            className="min-h-12 justify-center px-2"
          >
            <Text className="font-semibold text-danger">Remove</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}
