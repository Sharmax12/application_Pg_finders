import { useState, useRef } from "react";
import { Text, TouchableOpacity, View, Alert, Linking } from "react-native";
import { useSuperbase } from "../hooks/useSuperbase";

export const deletionPage = "https://www.habirove.com/delete-account/";
const duration = process.env.EXPO_PUBLIC_DELETION_DAYS;
export default function AccountDeletion() {
  const client = useSuperbase();
  const [review, open] = useState(false);
  const [busy, set] = useState(false),
    [receipt, saved] = useState(""),
    [error, tell] = useState("");
  const pending = useRef(false);
  const send = async () => {
    if (pending.current || receipt) return;
    pending.current = true;
    set(true);
    tell("");
    try {
      const { data, error } = await client.rpc("request_account_deletion");
      if (error || typeof data !== "string" || !data) throw new Error();
      saved(data);
    } catch {
      tell(
        "We couldn’t confirm your request. Retry to check the same request, or use the web form.",
      );
    } finally {
      pending.current = false;
      set(false);
    }
  };
  const confirm = () =>
    Alert.alert(
      "Permanently delete your account?",
      "This requests permanent removal of your account and associated data. The team will email you when complete.",
      [
        { text: "Keep account", style: "cancel" },
        {
          text: "Request deletion",
          style: "destructive",
          onPress: () => void send(),
        },
      ],
    );
  return (
    <View className="mt-5">
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: review }}
        onPress={() => open(!review)}
        className="min-h-12 justify-center"
      >
        <Text className="text-base font-bold text-red-800">Delete account</Text>
      </TouchableOpacity>
      {review && (
        <View className="gap-3">
          <Text className="text-base leading-6 text-[#46564D]">
            We’ll remove your Habirove sign-in, profile photo, saved PGs, owner
            submissions and linked personal data. We may keep records required
            by law. Deletion is permanent.
          </Text>
          {duration && /^[1-9]\d?$/.test(duration) && (
            <Text className="text-base text-[#46564D]">
              Allow up to {duration} days. We’ll email you when deletion is
              complete.
            </Text>
          )}
          {receipt ? (
            <Text
              selectable
              accessibilityLiveRegion="polite"
              className="font-semibold text-[#173D32]"
            >
              Request received. Deletion is pending. Reference {receipt}
            </Text>
          ) : (
            <TouchableOpacity
              accessibilityRole="button"
              disabled={busy}
              onPress={confirm}
              className="min-h-12 items-center justify-center rounded-xl bg-red-800 px-3"
            >
              <Text className="font-semibold text-white">
                {busy ? "Checking request…" : "Request permanent deletion"}
              </Text>
            </TouchableOpacity>
          )}
          {!!error && (
            <Text accessibilityLiveRegion="polite" className="text-red-800">
              {error}
            </Text>
          )}
          <TouchableOpacity
            accessibilityRole="link"
            className="min-h-12 justify-center"
            onPress={() =>
              void Linking.openURL(deletionPage).catch(() =>
                tell("Visit habirove.com/delete-account/ to request deletion."),
              )
            }
          >
            <Text className="font-semibold text-[#173D32] underline">
              Open web deletion form
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}
