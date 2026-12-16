import { COLORS as THEME } from "../../../lib/theme";
import { useAuth } from "@clerk/expo";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSuperbase } from "../../../hooks/useSuperbase";
import { useUserStore } from "../../../store/userStore";
import { OWNER_COLUMNS, type OwnerSubmission } from "../../../lib/ownerSubmissions";

export default function OwnerReviewScreen() {
  const { userId } = useAuth();
  const router = useRouter();
  const client = useSuperbase();
  const isAdmin = useUserStore((state) => state.isAdmin);
  const ready = useUserStore((state) => state.isAdminLoaded);
  const [rows, setRows] = useState<OwnerSubmission[]>([]);
  const [notes, setNotes] = useState<Record<string,string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  const lock = useRef(false);
  useFocusEffect(useCallback(() => {
    let active = true;
    setRows([]);setNotes({});setMessage(reload>0?"Refreshing queue…":"");
    if (!ready || !isAdmin || !userId) { setLoading(false); return () => {active=false;}; }
    setLoading(true);
    void (async () => {
      try {
        const { data, error } = await client.from("owner_submissions").select(OWNER_COLUMNS)
          .eq("status","pending").neq("owner_clerk_id",userId).order("updated_at",{ascending:true}).limit(100);
        if (error) throw error;
        if (active) { setRows((data ?? []) as OwnerSubmission[]); setMessage(""); }
      } catch { if (active) setMessage("Couldn’t load the review queue. Reconnect and refresh."); }
      finally { if (active) setLoading(false); }
    })();
    return () => {active=false;};
  },[client,isAdmin,ready,userId,reload]));
  const decide = async (id: string, decision: "approved" | "changes_requested") => {
    if (!ready || !isAdmin || !userId || lock.current) return;
    const note = (notes[id] ?? "").trim();
    if (decision === "changes_requested" && !note) { setMessage("Name the field and the correction, such as “Deposit — confirm ₹6,500 or enter 0 if waived.”"); return; }
    lock.current=true;setBusy(id);setMessage("");
    try {
      const { error } = await client.rpc("review_owner_submission",{p_id:id,p_decision:decision,p_note:note});
      if (error) throw error;
      setRows((current)=>current.filter((row)=>row.id!==id));
      setMessage(decision === "approved" ? "Approved for publication. Verify and publish separately using the admin listing tool." : "Changes requested.");
    } catch {setMessage("Review failed. Refresh the queue and check your administrator access.");}
    finally {lock.current=false;setBusy(null);}
  };
  return <SafeAreaView className="flex-1 bg-canvas">
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:20,paddingBottom:40}}>
      <TouchableOpacity accessibilityRole="button" onPress={()=>router.replace("/(root)/owner")} className="self-start py-3"><Text className="font-semibold text-primary">Back to owner portal</Text></TouchableOpacity>
      <Text className="text-2xl font-bold text-primary">Owner moderation</Text>
      <Text className="mb-4 mt-2 text-body">Check the rent, deposit, electricity split and meal days. If anything is unclear, tell the owner which field to correct. Approval does not publish a room or confirm ownership.</Text>
      {!ready || loading ? <ActivityIndicator color={THEME.primary}/> : !isAdmin || !userId ? <Text>Administrator access required.</Text> : <>
        <TouchableOpacity accessibilityRole="button" className="mb-3 self-start rounded-xl bg-canvas p-3" onPress={()=>setReload(n=>n+1)}><Text className="font-semibold text-primary">Refresh queue</Text></TouchableOpacity>
        {!!message && <Text accessibilityLiveRegion="polite" className="mb-4 text-body">{message}</Text>}
        {rows.length===0 && !message && <Text className="text-body">No pending submissions.</Text>}
        {rows.map(row=><View key={row.id} className="mb-4 gap-2 rounded-2xl border border-border bg-surface p-4">
          <Text className="text-lg font-bold">{row.title}</Text>
          <Text>{row.address}, {row.city}</Text>
          <Text>Rent: ₹{row.monthly_rent} · Deposit: {row.security_deposit===null?"Not specified":"₹"+row.security_deposit}</Text>
          <Text>Room: {row.room_type.replace(/_/g," ")} · Residents: {row.gender_preference}</Text>
          <Text>Food: {row.food_included?"Included":"Not included"} · Available: {row.available_from??"Not specified"}</Text>
          <Text>Owner-reported: AC included {row.ac_included===null?"not stated":row.ac_included?"yes":"no"} · Near metro {row.near_metro===null?"not stated":row.near_metro?"yes":"no"}</Text>
          <Text>Amenities: {row.amenities||"Not specified"}</Text>
          <Text>{row.description||"No description provided"}</Text>
          <Text className="text-xs text-secondary">Submission: {row.id}</Text>
          <TextInput accessibilityLabel={`Review note for ${row.title}`} placeholder="Review note (required for changes)" value={notes[row.id]??""} onChangeText={value=>setNotes(current=>({...current,[row.id]:value}))} maxLength={1000} multiline className="rounded-xl border border-border p-3" />
          <TouchableOpacity accessibilityRole="button" disabled={busy!==null} onPress={()=>void decide(row.id,"approved")} className="rounded-xl bg-primary p-3"><Text className="text-center font-bold text-surface">Approve for publication</Text></TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={busy!==null} onPress={()=>void decide(row.id,"changes_requested")} className="rounded-xl border border-border p-3"><Text className="text-center font-semibold">Request changes</Text></TouchableOpacity>
        </View>)}
        {rows.length===100 && <Text className="text-body">Showing the oldest 100 pending submissions. Review these and refresh.</Text>}
      </>}
    </ScrollView>
  </SafeAreaView>;
}
