import { COLORS as THEME } from "../../../lib/theme";
import {
  OWNER_VERIFICATION_COLUMNS,
  verificationDecisionNeedsNote,
  type OwnerVerificationRequest,
  type VerificationDecision,
  type VerificationReviewStatus,
} from "../../../lib/ownerVerification";
import { useSuperbase } from "../../../hooks/useSuperbase";
import { useAuth } from "@clerk/expo";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useUserStore } from "../../../store/userStore";

const BUCKET = "owner-verification-documents";
type SignedEvidence = {
  requestId: string;
  urls: { label: string; url: string }[];
};

const statusLabel: Record<VerificationReviewStatus, string> = {
  pending: "Awaiting review",
  verified: "Verified",
  changes_requested: "Changes requested",
  rejected: "Rejected",
};

const DECISIONS: { value: VerificationDecision; label: string }[] = [
  { value: "unchanged", label: "No change" },
  { value: "verified", label: "Verify" },
  { value: "changes_requested", label: "Request changes" },
  { value: "rejected", label: "Reject" },
];

export default function OwnerVerificationReviewScreen() {
  const { userId } = useAuth();
  const router = useRouter();
  const client = useSuperbase();
  const isAdmin = useUserStore((state) => state.isAdmin);
  const ready = useUserStore((state) => state.isAdminLoaded);
  const [rows, setRows] = useState<OwnerVerificationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [evidence, setEvidence] = useState<SignedEvidence | null>(null);
  const [evidenceLoading, setEvidenceLoading] = useState(false);
  const [evidenceError, setEvidenceError] = useState("");
  const [ownerDecision, setOwnerDecision] = useState<VerificationDecision>("unchanged");
  const [listingDecision, setListingDecision] = useState<VerificationDecision>("unchanged");
  const [note, setNote] = useState("");
  const lock = useRef(false);
  const evidenceLoadId = useRef(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setRows([]);
      const refreshing = reload > 0;
      if (refreshing) {
        setMessage((current) => current || "Refreshing verification queue…");
      } else {
        setMessage("");
      }
      if (!ready || !isAdmin || !userId) {
        setLoading(false);
        return () => {
          active = false;
        };
      }

      setLoading(true);
      void (async () => {
        try {
          const { data, error } = await client
            .from("owner_verification_requests")
            .select(OWNER_VERIFICATION_COLUMNS)
            .or("owner_status.eq.pending,listing_status.eq.pending")
            .neq("owner_clerk_id", userId)
            .order("created_at", { ascending: true })
            .limit(50);
          if (error) throw error;
          if (active) {
            setRows((data ?? []) as OwnerVerificationRequest[]);
            setMessage((current) =>
              current === "Refreshing verification queue…"
                ? "Verification queue refreshed."
                : current,
            );
          }
        } catch (loadError) {
          console.error("Could not load the verification review queue:", loadError);
          if (active) setMessage("Couldn’t load the verification queue. Reconnect and refresh.");
        } finally {
          if (active) setLoading(false);
        }
      })();

      return () => {
        active = false;
      };
    }, [client, isAdmin, ready, reload, userId]),
  );

  const openEvidence = async (row: OwnerVerificationRequest) => {
    if (selectedId === row.id) {
      evidenceLoadId.current += 1;
      setSelectedId(null);
      setEvidence(null);
      setEvidenceLoading(false);
      return;
    }

    const loadId = evidenceLoadId.current + 1;
    evidenceLoadId.current = loadId;
    setSelectedId(row.id);
    setEvidence(null);
    setEvidenceError("");
    setEvidenceLoading(true);
    setOwnerDecision("unchanged");
    setListingDecision("unchanged");
    setNote("");
    try {
      const entries = [
        { label: "Owner identity document", path: row.identity_document_path },
        { label: "Ownership or management evidence", path: row.authority_document_path },
        ...row.property_photo_paths.map((path, index) => ({
          label: `Property photo ${index + 1}`,
          path,
        })),
      ];
      const urls = await Promise.all(
        entries.map(async ({ label, path }) => {
          const { data, error } = await client.storage
            .from(BUCKET)
            .createSignedUrl(path, 300);
          if (error) throw error;
          return { label, url: data.signedUrl };
        }),
      );
      if (evidenceLoadId.current === loadId) {
        setEvidence({ requestId: row.id, urls });
      }
    } catch (loadError) {
      console.error("Could not open private verification evidence:", loadError);
      if (evidenceLoadId.current === loadId) {
        setEvidenceError("Evidence could not be opened. Check your admin access and retry.");
      }
    } finally {
      if (evidenceLoadId.current === loadId) setEvidenceLoading(false);
    }
  };

  const review = async (row: OwnerVerificationRequest) => {
    if (!ready || !isAdmin || !userId || lock.current) return;
    if (ownerDecision === "unchanged" && listingDecision === "unchanged") {
      setMessage("Choose an owner identity or listing decision before saving.");
      return;
    }
    if (verificationDecisionNeedsNote(ownerDecision, listingDecision) && !note.trim()) {
      setMessage("Add a reviewer note when requesting changes or rejecting evidence.");
      return;
    }

    lock.current = true;
    setBusy(row.id);
    setMessage("");
    try {
      const { error } = await client.rpc("review_owner_verification", {
        p_request_id: row.id,
        p_owner_decision: ownerDecision,
        p_listing_decision: listingDecision,
        p_note: note.trim(),
      });
      if (error) throw error;
      evidenceLoadId.current += 1;
      setSelectedId(null);
      setEvidence(null);
      setReload((current) => current + 1);
      setMessage("Review saved. Listing verification status is separate from owner identity.");
    } catch (reviewError) {
      console.error("Could not save the verification review:", reviewError);
      setMessage("Review not saved. Refresh the queue and check your administrator access.");
    } finally {
      lock.current = false;
      setBusy(null);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      >
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => router.replace("/(root)/owner")}
          className="self-start py-3"
        >
          <Text className="font-semibold text-primary">Back to owner portal</Text>
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-primary">Verification review</Text>
        <Text className="mb-4 mt-2 leading-5 text-body">
          Review identity and ownership evidence separately from listing verification. Verification does not certify physical safety.
        </Text>

        {!ready || loading ? (
          <ActivityIndicator color={THEME.primary} />
        ) : !isAdmin || !userId ? (
          <Text className="text-body">Administrator access required.</Text>
        ) : (
          <>
            <TouchableOpacity
              accessibilityRole="button"
              className="mb-3 self-start rounded-xl bg-surface px-4 py-3"
              onPress={() => setReload((current) => current + 1)}
            >
              <Text className="font-semibold text-primary">Refresh queue</Text>
            </TouchableOpacity>
            {message ? (
              <Text accessibilityLiveRegion="polite" className="mb-3 text-body">{message}</Text>
            ) : null}
            {rows.length === 0 && !message ? (
              <Text className="text-body">No pending verification requests.</Text>
            ) : null}

            {rows.map((row) => (
              <View key={row.id} className="mb-4 rounded-2xl border border-border bg-surface p-4">
                <Text className="text-lg font-bold text-heading">{row.listing_title}</Text>
                <Text className="mt-1 text-sm text-body">{row.listing_address}, {row.listing_city}</Text>
                <Text className="mt-1 text-xs text-secondary">Listing {row.property_id}</Text>
                <Text className="mt-1 text-xs text-secondary">Request {row.id}</Text>
                <Text className="mt-1 text-xs text-secondary">
                  Submitted {new Date(row.created_at).toLocaleDateString("en-IN")}
                </Text>
                <Text className="mt-3 font-semibold text-body">Owner identity: {statusLabel[row.owner_status]}</Text>
                <Text className="mt-1 font-semibold text-body">Listing: {statusLabel[row.listing_status]}</Text>
                {row.review_note ? <Text className="mt-2 text-sm text-body">Previous note: {row.review_note}</Text> : null}

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityState={{ expanded: selectedId === row.id }}
                  onPress={() => void openEvidence(row)}
                  className="mt-3 min-h-12 justify-center rounded-xl border border-border px-4 py-3"
                >
                  <Text className="font-semibold text-primary">
                    {selectedId === row.id ? "Close evidence" : "Review private evidence"}
                  </Text>
                </TouchableOpacity>

                {selectedId === row.id ? (
                  <View className="mt-3 border-t border-border pt-3">
                    {evidenceLoading ? <ActivityIndicator color={THEME.primary} /> : null}
                    {evidenceError ? <Text accessibilityRole="alert" className="text-danger">{evidenceError}</Text> : null}
                    {evidence?.requestId === row.id ? evidence.urls.map((item) => (
                      <View key={item.url} className="mb-4">
                        <Text className="mb-2 text-sm font-semibold text-body">{item.label}</Text>
                        <Image
                          source={{ uri: item.url }}
                          accessibilityLabel={item.label}
                          resizeMode="contain"
                          className="w-full rounded-xl bg-canvas"
                          style={{ height: 190 }}
                        />
                      </View>
                    )) : null}

                    <ReviewChoices
                      label="Owner identity decision"
                      value={ownerDecision}
                      onChange={setOwnerDecision}
                    />
                    <ReviewChoices
                      label="Listing verification decision"
                      value={listingDecision}
                      onChange={setListingDecision}
                    />
                    <TextInput
                      accessibilityLabel="Reviewer note"
                      accessibilityHint="Required when requesting changes or rejecting evidence"
                      value={note}
                      onChangeText={setNote}
                      maxLength={1000}
                      multiline
                      placeholder="Reviewer note (required for changes or rejection)"
                      className="mb-3 min-h-20 rounded-xl border border-border bg-canvas p-3 text-body"
                    />
                    <TouchableOpacity
                      accessibilityRole="button"
                      disabled={busy !== null || evidenceLoading || !evidence}
                      onPress={() => void review(row)}
                      className="min-h-12 items-center justify-center rounded-xl bg-primary px-4 py-3"
                    >
                      <Text className="font-bold text-surface">{busy === row.id ? "Saving review…" : "Save review"}</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
            {rows.length === 50 ? (
              <Text className="text-sm text-secondary">Showing the oldest 50 pending requests. Review these and refresh.</Text>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ReviewChoices({
  label,
  value,
  onChange,
}: {
  label: string;
  value: VerificationDecision;
  onChange: (decision: VerificationDecision) => void;
}) {
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-semibold text-body">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {DECISIONS.map((decision) => {
          const selected = value === decision.value;
          return (
            <TouchableOpacity
              key={decision.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onChange(decision.value)}
              className={`min-h-11 justify-center rounded-full border px-3 ${
                selected ? "border-secondary bg-mint" : "border-border bg-surface"
              }`}
            >
              <Text className={`text-xs font-semibold ${selected ? "text-primary" : "text-body"}`}>
                {decision.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
