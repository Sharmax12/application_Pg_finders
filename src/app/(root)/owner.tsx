import { useAuth } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSuperbase } from "../../../hooks/useSuperbase";
import { useUserStore } from "../../../store/userStore";
import { blankOwnerForm, formFromSubmission, OWNER_COLUMNS, ownerPayload, PREFERENCES, ROOM_TYPES, statusLabel, type OwnerForm, type OwnerSubmission, type OwnerStatus } from "../../../lib/ownerSubmissions";

const button = "rounded-xl bg-[#173d32] px-4 py-3 items-center";
function Field({ label, value, onChange, numeric = false, maxLength = 300, multiline = false }: {
  label: string; value: string; onChange: (value: string) => void; numeric?: boolean; maxLength?: number; multiline?: boolean;
}) {
  return <View className="mb-3"><Text className="mb-1 text-sm font-semibold text-[#46564D]">{label}</Text>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={maxLength}
      keyboardType={numeric ? "decimal-pad" : "default"} multiline={multiline}
      className="rounded-xl border border-[#E2DBCD] bg-[#FFFDF8] p-3 text-[#162D26]" />
  </View>;
}
function Choices<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly T[]; value: T | null; onChange: (value: T) => void;
}) {
  return <View className="mb-4"><Text className="mb-2 text-sm font-semibold text-[#46564D]">{label}</Text>
    <View className="flex-row flex-wrap gap-2">{options.map((option) => (
      <TouchableOpacity key={option} accessibilityRole="button" accessibilityState={{ selected: option === value }}
        onPress={() => onChange(option)} className={`rounded-xl px-3 py-3 ${option === value ? "bg-[#173d32]" : "bg-[#F5F0E6]"}`}>
        <Text className={`capitalize ${option === value ? "text-white" : "text-[#173d32]"}`}>{option.replace(/_/g, " ")}</Text>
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
  const [filter, setFilter] = useState<OwnerStatus | "all">("all");
  const statuses: { key: OwnerStatus; label: string }[] = [
    { key: "draft", label: "Drafts" },
    { key: "pending", label: "In review" },
    { key: "changes_requested", label: "Needs changes" },
    { key: "approved", label: "Approved" },
  ];
  const visibleRows = filter === "all" ? rows : rows.filter(row => row.status === filter);
  const submitLock = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    setRows([]);
    setFilter("all");
    setForm(null);
    setEditing(null);
    setError("");
    setNotice("");
    if (!userId) { setLoading(false); return () => { active = false; }; }
    setLoading(true);
    void (async () => {
      try {
        const { data, error: failure } = await client.from("owner_submissions").select(OWNER_COLUMNS)
          .eq("owner_clerk_id", userId).order("updated_at", { ascending: false });
        if (failure) throw failure;
        if (active) setRows((data ?? []) as OwnerSubmission[]);
      } catch {
        if (active) setError("Unable to load your submissions. Check your connection or ask support whether the owner portal is enabled.");
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [client, userId, reload]));
  const patch = (change: Partial<OwnerForm>) => setForm((current) => current ? { ...current, ...change } : current);
  const save = async (status: "draft" | "pending") => {
    if (!form || !userId || submitLock.current) return;
    setError(""); setNotice("");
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
      setForm(null); setEditing(null); setFilter("all");
      setNotice(status === "pending" ? "Submitted for review. It is not public yet." : "Draft saved.");
    } catch { setError("Could not save the submission. It may have changed or the owner portal may not be enabled. Refresh and try again."); }
    finally { submitLock.current = false; setBusy(false); }
  };

  return <SafeAreaView className="flex-1 bg-[#FBF9F4]">
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <TouchableOpacity accessibilityRole="button" onPress={() => router.replace("/(root)/(tabs)/profile")} className="self-start py-3"><Text className="font-semibold text-[#173d32]">Back to profile</Text></TouchableOpacity>
      <View className="mb-5 gap-2 rounded-3xl bg-[#173d32] p-6">
        <Text className="text-xs font-bold tracking-widest text-[#E6C37B]">HABIROVE OWNERS</Text>
        <Text accessibilityRole="header" className="text-3xl font-bold text-[#FFFDF8]">Your property workspace.</Text>
        <Text className="leading-6 text-[#F5F0E6]">Create accommodation submissions, manage revisions and track review progress. Approval does not mean a property is publicly listed.</Text>
      </View>
      {!isLoaded || loading ? <ActivityIndicator color="#173d32" /> : !userId ? <TouchableOpacity className={button} onPress={() => router.push("/sign-in")}><Text className="font-bold text-white">Sign in to list a property</Text></TouchableOpacity> : <>
        {!!error && <Text accessibilityLiveRegion="polite" className="mb-3 text-red-700">{error}</Text>}
        {!!notice && <Text accessibilityLiveRegion="polite" className="mb-3 text-[#173d32]">{notice}</Text>}
        {!form ? <>
          {!error && <View className="mb-5 gap-3">
            <View className="flex-row items-center justify-between">
              <Text accessibilityRole="header" className="text-xl font-bold text-[#162D26]">Submission overview</Text>
              <Text className="text-xs text-[#65716A]">{rows.length} loaded</Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {statuses.map(item => (
                <TouchableOpacity key={item.key} accessibilityRole="button" accessibilityLabel={`Filter ${item.label}`} accessibilityState={{ selected: filter === item.key }}
                  onPress={() => setFilter(filter === item.key ? "all" : item.key)}
                  className={`min-w-[46%] flex-1 rounded-2xl border p-4 ${filter === item.key ? "border-[#173D32] bg-[#173D32]" : "border-[#E2DBCD] bg-[#FFFDF8]"}`}>
                  <Text className={`text-xs font-semibold ${filter === item.key ? "text-[#F5F0E6]" : "text-[#65716A]"}`}>{item.label}</Text>
                  <Text className={`mt-2 text-3xl font-bold ${filter === item.key ? "text-white" : "text-[#173D32]"}`}>{rows.filter(row => row.status === item.key).length}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {filter !== "all" && <TouchableOpacity accessibilityRole="button" onPress={() => setFilter("all")} className="self-start py-2"><Text className="font-semibold text-[#173D32]">Show all submissions</Text></TouchableOpacity>}
            <Text className="text-xs leading-5 text-[#65716A]">Counts reflect loaded submissions, not live listings or occupancy.</Text>
          </View>}
          <View className="mb-4 flex-row gap-2">
            <TouchableOpacity accessibilityRole="button" className={button + " flex-1"} onPress={() => { setEditing(null); setForm(blankOwnerForm()); setError(""); setNotice(""); }}><Text className="font-bold text-white">New submission</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" className="rounded-xl border border-gray-300 px-4 py-3" onPress={() => setReload((n) => n+1)}><Text>Refresh</Text></TouchableOpacity>
          </View>
          {isAdmin && <TouchableOpacity accessibilityRole="button" className="mb-4 rounded-xl bg-[#F5F0E6] p-4" onPress={() => router.push("/(root)/owner-review")}><Text className="font-bold text-[#173d32]">Admin moderation queue</Text></TouchableOpacity>}
          <Text className="mb-3 text-lg font-bold text-[#162D26]">{filter === "all" ? "Your submissions" : statusLabel[filter]}</Text>
          {visibleRows.length === 0 && !error && <View className="items-center gap-2 rounded-2xl border border-[#E2DBCD] bg-[#FFFDF8] p-6"><Ionicons name="business-outline" size={28} color="#65716A"/><Text className="text-center text-[#65716A]">{filter === "all" ? "No submissions yet. Add your first accommodation above." : "No submissions with this status."}</Text></View>}
          {visibleRows.map((row) => <View key={row.id} className="mb-3 rounded-2xl border border-[#E2DBCD] bg-[#FFFDF8] p-4">
            <Text className="text-lg font-bold text-[#162D26]">{row.title}</Text>
            <Text className="text-[#46564D]">{row.city} · ₹{row.monthly_rent.toLocaleString("en-IN")}/month</Text>
            <View className="mt-3 self-start rounded-full bg-[#F5F0E6] px-3 py-2"><Text className="text-xs font-semibold text-[#173D32]">{statusLabel[row.status]}</Text></View>
            <Text className="mt-2 text-sm text-[#46564D]">Deposit: {row.security_deposit === null ? "Not specified" : "₹" + row.security_deposit.toLocaleString("en-IN")} · {row.food_included ? "Meals included" : "Meals not included"}</Text>
            <Text className="mt-1 text-xs text-[#65716A]">Available from: {row.available_from || "Not specified"}</Text>
            {!!row.review_note && <Text className="mt-2 text-sm text-[#46564D]">Reviewer: {row.review_note}</Text>}
            {(row.status === "draft" || row.status === "changes_requested") && <TouchableOpacity accessibilityRole="button" className="mt-3 rounded-xl bg-[#F5F0E6] p-3" onPress={() => {setForm(formFromSubmission(row)); setEditing(row.id); setError(""); setNotice("");}}><Text className="font-semibold text-[#173d32]">Edit submission</Text></TouchableOpacity>}
            {row.status === "approved" && <TouchableOpacity accessibilityRole="button" className="mt-3 rounded-xl bg-[#F5F0E6] p-3" onPress={() => {setForm(formFromSubmission(row)); setEditing(null); setError(""); setNotice("New revision request. Mention the previous approval in the description.");}}><Text className="font-semibold text-[#173d32]">Prepare a revision request</Text></TouchableOpacity>}
          </View>)}
        </> : <>
          <Text className="mb-4 text-lg font-bold text-[#162D26]">{editing ? "Edit submission" : "New accommodation submission"}</Text>
          <Field label="Listing name" value={form.title} onChange={(title) => patch({title})} maxLength={120} />
          <Field label="Address" value={form.address} onChange={(address) => patch({address})} />
          <Field label="City" value={form.city} onChange={(city) => patch({city})} maxLength={100} />
          <Field label="Monthly rent (₹)" value={form.rent} onChange={(rent) => patch({rent})} numeric maxLength={12} />
          <Field label="Security deposit (₹, optional)" value={form.deposit} onChange={(deposit) => patch({deposit})} numeric maxLength={12} />
          <Choices label="Room type" options={ROOM_TYPES} value={form.room} onChange={(room) => patch({room})} />
          <Choices label="Resident preference" options={PREFERENCES} value={form.preference} onChange={(preference) => patch({preference})} />
          <Choices label="Meals included?" options={["yes","no"] as const} value={form.food === null ? null : form.food ? "yes" : "no"} onChange={(food) => patch({food: food === "yes"})} />
          <Field label="Available from (YYYY-MM-DD, optional)" value={form.available} onChange={(available) => patch({available})} maxLength={10} />
          <Field label="Amenities (comma-separated)" value={form.amenities} onChange={(amenities) => patch({amenities})} maxLength={1000} multiline />
          <Field label="Description" value={form.description} onChange={(description) => patch({description})} maxLength={2000} multiline />
          <Text className="mb-3 text-xs leading-5 text-[#46564D]">Photos and ownership verification are handled by the admin team for this version. Do not include personal identity documents or private resident information.</Text>
          <TouchableOpacity disabled={busy} accessibilityRole="button" className={button} onPress={() => void save("pending")}><Text className="font-bold text-white">{busy ? "Saving…" : "Submit for review"}</Text></TouchableOpacity>
          <TouchableOpacity disabled={busy} accessibilityRole="button" className="mt-3 rounded-xl border border-[#173d32] p-3 items-center" onPress={() => void save("draft")}><Text className="font-bold text-[#173d32]">Save draft</Text></TouchableOpacity>
          <TouchableOpacity disabled={busy} accessibilityRole="button" onPress={() => {setForm(null);setEditing(null);setError("");}} className="mt-3 p-3 items-center"><Text className="text-[#46564D]">Cancel</Text></TouchableOpacity>
        </>}
      </>}
    </ScrollView>
  </SafeAreaView>;
}
