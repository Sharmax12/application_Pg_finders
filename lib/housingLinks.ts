import { Alert } from "react-native";
import { openBrowserAsync } from "expo-web-browser";

const site = "https://www.habirove.com";
export const isRoomId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(value);

export function roomLink(id: string) {
  return site + "/property/" + encodeURIComponent(id);
}

export async function openEnquiry(kind: "housing" | "listing" | "tiffin", listing?: string) {
  const params = new URLSearchParams({ kind });
  if ((kind === "listing" || kind === "tiffin") && isRoomId(listing)) params.set("listing", listing);
  try {
    await openBrowserAsync(site + "/enquire/?" + params.toString(), { toolbarColor: "#173D32" });
  } catch {
    Alert.alert("Couldn’t open the enquiry", "Check your connection and try again. You can also visit habirove.com/housing/.");
  }
}
