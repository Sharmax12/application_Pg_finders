import { useRef, useState } from "react";
import { Alert, Text, TouchableOpacity, View } from "react-native";
import { supabase } from "../lib/superbase";
import { CONTACT_EMAILS } from "../lib/contactEmails";
import { changeHidden } from "../store/hiddenListings";
import type { Property } from "../types/types";
const reasons = [
  ["fee", "Misleading rent or deposit"],
  ["withdrawn", "Room unavailable"],
  ["harassment", "Harassment or pressure to pay"],
  ["content", "Offensive photo or description"],
  ["publisher", "Report this publisher"],
];
export default function ListingActions({ property }: { property: Property }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [result, tell] = useState("");
  const send = async (reason: string) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    tell("Sending report…");
    try {
      const { data, error } = await supabase.rpc("report_housing_listing", {
        p_room: property.id,
        p_reason: reason,
      });
      if (error || !data) throw new Error();
      setShow(false);
      tell(
        "Report received. Reference " +
          String(data).slice(0, 8).toUpperCase() +
          ".",
      );
    } catch {
      tell(
        "Report unconfirmed. Retry or contact " + CONTACT_EMAILS.support + " with room reference " +
          property.id +
          ".",
      );
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const block = () =>
    Alert.alert(
      property.publisher_key ? "Block this publisher?" : "Hide this room?",
      property.publisher_key
        ? "All rooms linked to this publisher will be hidden on this device. You can reset this in Profile."
        : "This room will be hidden on this device. You can reset this in Profile.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: property.publisher_key ? "Block" : "Hide",
          style: "destructive",
          onPress: () =>
            void changeHidden(property).catch(() =>
              Alert.alert(
                "Hidden for this session",
                "Device storage was unavailable.",
              ),
            ),
        },
      ],
    );
  return (
    <View className="mb-6 border-t border-border pt-4">
      <Text className="text-base font-bold text-heading">
        Something wrong?
      </Text>
      <TouchableOpacity
        accessibilityState={{ expanded: show }}
        accessibilityRole="button"
        className="min-h-12 justify-center"
        onPress={() => setShow(!show)}
      >
        <Text className="font-semibold text-primary underline">
          {show ? "Close report" : "Report listing or publisher"}
        </Text>
      </TouchableOpacity>
      {show && (
        <>
          <Text className="text-sm text-secondary">
            Choose a reason to send the room reference to Habirove for review.
          </Text>
          {reasons.map(([key, label]) => (
            <TouchableOpacity
              key={key}
              accessibilityRole="button"
              disabled={busy}
              className="min-h-12 justify-center border-b border-border"
              onPress={() => void send(key)}
            >
              <Text className="text-base text-primary">{label}</Text>
            </TouchableOpacity>
          ))}
        </>
      )}
      {!!result && (
        <Text
          accessibilityLiveRegion="polite"
          className="text-sm text-secondary"
        >
          {result}
        </Text>
      )}
      <TouchableOpacity
        accessibilityRole="button"
        disabled={busy}
        onPress={block}
        className="min-h-12 justify-center"
      >
        <Text className="font-semibold text-danger">
          {property.publisher_key ? "Block this publisher" : "Hide this room"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}
