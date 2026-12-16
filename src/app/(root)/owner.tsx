import { COLORS as THEME } from "../../../lib/theme";
import OwnerAgreement from "../../../components/OwnerAgreement";
import { useAuth } from "@clerk/expo";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Alert, ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSuperbase } from "../../../hooks/useSuperbase";
import { useUserStore } from "../../../store/userStore";
import { blankOwnerForm, formFromSubmission, OWNER_COLUMNS, ownerPayload, PREFERENCES, ROOM_TYPES, statusLabel, type OwnerForm, type OwnerSubmission } from "../../../lib/ownerSubmissions";

const button = "min-h-12 justify-center rounded-xl bg-primary px-4 py-3 items-center";
function Field({ label, value, onChange, numeric = false, maxLength = 300, multiline = false }: {
  label: string; value: string; onChange: (value: string) => void; numeric?: boolean; maxLength?: number; multiline?: boolean;
}) {
  return <View className="mb-3"><Text className="mb-1 text-sm font-semibold text-body">{label}</Text>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={maxLength}
      keyboardType={numeric ? "decimal-pad" : "default"} multiline={multiline}
      className="min-h-12 rounded-xl border border-border bg-surface p-3 text-heading" />
  </View>;
}
function Choices<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly T[]; value: T | null; onChange: (value: T) => void;
}) {
  return <View className="mb-4"><Text className="mb-2 text-sm font-semibold text-body">{label}</Text>
    <View className="flex-row flex-wrap gap-2">{options.map((option) => (
      <TouchableOpacity key={option} accessibilityRole="button" accessibilityState={{ selected: option === value }}
        onPress={() => onChange(option)} className={`min-h-12 justify-center rounded-xl px-3 py-3 ${option === value ? "bg-primary" : "bg-canvas"}`}>
        <Text className={`capitalize ${option === value ? "text-surface" : "text-primary"}`}>{option.replace(/_/g, " ")}</Text>
      </TouchableOpacity>
    ))}</View>
  </View>;
}
export default function OwnerScreen() {
  const { isLoaded, userId } = useAuth();
  const router = useRouter();
  const client = useSuperbase();
  const isAdmin = useUserStore((state) => state.isAdmin);
  const [rows, setRows] = useState<OwnerSubmission[]>([]);
  const [form, setForm] = useState<OwnerForm | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [agreed, accept] = useState(false);
  const submitLock = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    setRows([]);
    accept(false);
    setForm(null);
    setEditing(null);
    setError("");
    setNotice(reload > 0 ? "Checking for updates…" : "");
    if (!userId) { setLoading(false); return () => { active = false; }; }
    setLoading(true);
    void (async () => {
      try {
        const { data, error: failure } = await client.from("owner_submissions").select(OWNER_COLUMNS)
          .eq("owner_clerk_id", userId).order("updated_at", { ascending: false });
        if (failure) throw failure;
        if (active) { setRows((data ?? []) as OwnerSubmission[]); setNotice(reload > 0 ? "Submissions refreshed." : ""); }
      } catch {
        if (active) {setNotice("");setError("Couldn’t load submissions. Reconnect and tap Refresh.");}
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [client, userId, reload]));
  const patch = (change: Partial<OwnerForm>) => setForm((current) => current ? { ...current, ...change } : current);
  const save = async (status: "draft" | "pending") => {
    if (!form || !userId || submitLock.current) return;
    setError(""); setNotice("");
    if (!agreed) {setError("Read and accept the posting rules before saving or submitting."); return;}
    let payload;
    try { payload = ownerPayload(form, status); }
    catch (e) { setError(e instanceof Error ? e.message : "Check the listing details."); return; }
    submitLock.current = true; setBusy(true);
    try {
      const query = editing ? client.from("owner_submissions").update(payload).eq("id", editing).eq("owner_clerk_id", userId)
        .in("status", ["draft", "changes_requested"]) : client.from("owner_submissions").insert(payload);
      const { data, error: failure } = await query.select(OWNER_COLUMNS).single();
      if (failure || !data) throw failure ?? new Error("Submission was not saved");
      const row = data as OwnerSubmission;
      setRows((current) => [row, ...current.filter((item) => item.id !== row.id)]);
      setForm(null); setEditing(null); accept(false);
      setNotice(status === "pending" ? "Submitted for review. It is not public yet." : "Draft saved.");
    } catch { setError("Save unconfirmed. Keep these details and check your submissions before sending again."); }
    finally { submitLock.current = false; setBusy(false); }
  };

  return <SafeAreaView className="flex-1 bg-canvas">
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <TouchableOpacity accessibilityRole="button" onPress={() => router.replace("/(root)/(tabs)/profile")} className="self-start py-3"><Text className="font-semibold text-primary">Back to profile</Text></TouchableOpacity>
      <View className="mb-5 rounded-3xl bg-primary p-5"><Text className="text-2xl font-bold text-surface">Habirove Owner</Text>
        <Text className="mt-2 leading-5 text-on-primary">Submit accommodation details, update drafts and track moderation. A reviewed submission is not a public listing.</Text></View>
      {!isLoaded || loading ? <ActivityIndicator color={THEME.primary} /> : !userId ? <TouchableOpacity className={button} onPress={() => router.push("/sign-in")}><Text className="font-bold text-surface">Sign in to list a property</Text></TouchableOpacity> : <>
        {!!error && !form && <Text accessibilityLiveRegion="polite" className="mb-3 text-danger">{error}</Text>}
        {!!notice && <Text accessibilityLiveRegion="polite" className="mb-3 text-primary">{notice}</Text>}
        {!form ? <>
          <View className="mb-4 flex-row gap-2">
            <TouchableOpacity accessibilityRole="button" className={button + " flex-1"} onPress={() => { setEditing(null); setForm(blankOwnerForm()); setError(""); setNotice(""); }}><Text className="font-bold text-surface">New submission</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" className="rounded-xl border border-border px-4 py-3" onPress={() => setReload((n) => n+1)}><Text>Refresh</Text></TouchableOpacity>
          </View>
          {isAdmin && <>
            <TouchableOpacity accessibilityRole="button" className="mb-3 rounded-xl bg-canvas p-4" onPress={() => router.push("/(root)/owner-review")}><Text className="font-bold text-primary">Admin moderation queue</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" className="mb-4 rounded-xl bg-canvas p-4" onPress={() => router.push("/(root)/owner-verification-review")}><Text className="font-bold text-primary">Owner and listing verification queue</Text></TouchableOpacity>
          </>}
          <Text className="mb-3 text-lg font-bold text-heading">Your submissions</Text>
          {rows.length === 0 && !error && <Text className="text-body">No submissions yet. Add your first accommodation above.</Text>}
          {rows.map((row) => <View key={row.id} className="mb-3 rounded-2xl border border-border bg-surface p-4">
            <Text className="text-lg font-bold text-heading">{row.title}</Text>
            <Text className="text-body">{row.city} · ₹{row.monthly_rent.toLocaleString("en-IN")}/month</Text>
            <Text className="mt-2 font-semibold text-primary">{statusLabel[row.status]}</Text>
            {row.status === "approved" && <Text className="mt-2 text-sm text-secondary">Publication is a separate step. Check the public listing before sharing it.</Text>}
            {row.status === "pending" && <Text className="mt-2 text-sm text-secondary">No action needed. Refresh to check for a reviewer’s reply.</Text>}
            {!!row.review_note && <Text className="mt-2 text-sm text-body">Reviewer: {row.review_note}</Text>}
            {(row.status === "draft" || row.status === "changes_requested") && <TouchableOpacity accessibilityRole="button" className="mt-3 rounded-xl bg-canvas p-3" onPress={() => {setForm(formFromSubmission(row)); setEditing(row.id); setError(""); setNotice("");}}><Text className="font-semibold text-primary">{row.status === "changes_requested" ? "Review changes and edit" : "Edit submission"}</Text></TouchableOpacity>}
            {row.status === "approved" && <TouchableOpacity accessibilityRole="button" className="mt-3 rounded-xl bg-canvas p-3" onPress={() => {setForm(formFromSubmission(row)); setEditing(null); setError(""); setNotice("New revision request. Mention the previous approval in the description.");}}><Text className="font-semibold text-primary">Prepare a revision request</Text></TouchableOpacity>}
          </View>)}
        </> : <>
          <Text className="mb-4 text-lg font-bold text-heading">{editing ? "Edit submission" : "New accommodation submission"}</Text>
          {editing && !!rows.find(row => row.id === editing)?.review_note &&
            <Text className="mb-4 text-base text-accent">Requested changes — {rows.find(row => row.id === editing)?.review_note}</Text>}
          <Text className="mb-4 text-sm leading-5 text-secondary">To save a draft, enter a name, address, city and rent, and choose whether meals are included. Leave the deposit blank if unknown. Use 0 if none.</Text>
          <Field label="Listing name" value={form.title} onChange={(title) => patch({title})} maxLength={120} />
          <Field label="Address" value={form.address} onChange={(address) => patch({address})} />
          <Field label="City" value={form.city} onChange={(city) => patch({city})} maxLength={100} />
          <Field label="Monthly rent (₹)" value={form.rent} onChange={(rent) => patch({rent})} numeric maxLength={12} />
          <Field label="Security deposit (₹, optional)" value={form.deposit} onChange={(deposit) => patch({deposit})} numeric maxLength={12} />
          <Choices label="Room type" options={ROOM_TYPES} value={form.room} onChange={(room) => patch({room})} />
          <Choices label="Resident preference" options={PREFERENCES} value={form.preference} onChange={(preference) => patch({preference})} />
          <Choices label="Meals included?" options={["yes","no"] as const} value={form.food === null ? null : form.food ? "yes" : "no"} onChange={(food) => patch({food: food === "yes"})} />
          <Choices label="Air conditioning included in rent?" options={["not_reported","yes","no"] as const} value={form.acIncluded === null ? "not_reported" : form.acIncluded ? "yes" : "no"} onChange={(value) => patch({acIncluded: value === "not_reported" ? null : value === "yes"})} />
          <Choices label="Near a metro station?" options={["not_reported","yes","no"] as const} value={form.nearMetro === null ? "not_reported" : form.nearMetro ? "yes" : "no"} onChange={(value) => patch({nearMetro: value === "not_reported" ? null : value === "yes"})} />
          <Field label="Available from (YYYY-MM-DD, optional)" value={form.available} onChange={(available) => patch({available})} maxLength={10} />
          <Field label="Amenities (comma-separated)" value={form.amenities} onChange={(amenities) => patch({amenities})} maxLength={1000} multiline />
          <Text className="mb-2 text-sm text-secondary">Include meal days, electricity rates, any meter split and one-time fees in the description.</Text>
          <Field label="Description" value={form.description} onChange={(description) => patch({description})} maxLength={2000} multiline />
          <Text className="mb-3 text-xs leading-5 text-body">After your listing is published, open it and choose “I manage this property — request verification” to submit identity, authority and property-photo evidence. Do not add personal documents or private resident information to this submission.</Text>
          <OwnerAgreement agreed={agreed} accept={accept} />
          {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" className="mb-3 text-danger">{error}</Text>}
          <TouchableOpacity disabled={busy} accessibilityRole="button" className={button} onPress={() => void save("pending")}><Text className="font-bold text-surface">{busy ? "Saving…" : "Submit for review"}</Text></TouchableOpacity>
          <TouchableOpacity disabled={busy} accessibilityRole="button" className="mt-3 rounded-xl border border-primary p-3 items-center" onPress={() => void save("draft")}><Text className="font-bold text-primary">Save draft</Text></TouchableOpacity>
          <TouchableOpacity disabled={busy} accessibilityRole="button" onPress={() => Alert.alert("Discard unsaved changes?","Changes since the last successful save will be lost.",[
            {text:"Keep editing",style:"cancel"},{text:"Discard",style:"destructive",onPress:()=>{setForm(null);setEditing(null);accept(false);setError("");setNotice("")}}
          ])} className="mt-3 p-3 items-center"><Text className="text-body">Discard unsaved changes</Text></TouchableOpacity>
        </>}
      </>}
    </ScrollView>
  </SafeAreaView>;
}
