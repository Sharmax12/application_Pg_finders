import { COLORS as THEME } from "./theme";
import { Alert, Linking } from "react-native";
import * as Clipboard from "expo-clipboard";
import { openBrowserAsync } from "expo-web-browser";
import { formatPrice } from "./utils";
import { trackDiscoveryEvent } from "./analytics";
import { CONTACT_EMAILS } from "./contactEmails";

const site = "https://www.habirove.com";
const supportEmail = CONTACT_EMAILS.support;
const supportWhatsApp = (process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP ?? "").replace(/\D/g, "");
export const canContactHousingOnWhatsApp = /^[1-9]\d{9,14}$/.test(supportWhatsApp);
export const isRoomId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(value);

export function roomLink(id: string) {
  return site + "/property/" + encodeURIComponent(id);
}

export async function openSafetyChecklist() {
  const url = site + "/guides/pg-safety-checklist/";
  try {
    await openBrowserAsync(url, { toolbarColor: THEME.primary });
  } catch (error) {
    console.error("Could not open the PG safety checklist:", error);
    Alert.alert(
      "Unable to open the checklist",
      "Check your connection or visit habirove.com/guides/pg-safety-checklist/.",
    );
  }
}

export async function openEnquiry(kind: "housing" | "listing" | "tiffin", listing?: string) {
  const params = new URLSearchParams({ kind });
  if ((kind === "listing" || kind === "tiffin") && isRoomId(listing)) params.set("listing", listing);
  try {
    await openBrowserAsync(site + "/enquire/?" + params.toString(), { toolbarColor: THEME.primary });
  } catch (error) {
    console.error("Could not open the Habirove enquiry form:", error);
    Alert.alert("Couldn’t open the enquiry", "Check your connection and try again. You can also visit habirove.com/housing/.");
  }
}

type HousingRequest = {
  search: string;
  minPrice: number | null;
  maxPrice: number | null;
};

function housingRequestText(request: HousingRequest): string {
  const budget =
    request.minPrice !== null && request.maxPrice !== null
      ? `${formatPrice(request.minPrice)}–${formatPrice(request.maxPrice)} per month`
      : request.minPrice !== null
        ? `from ${formatPrice(request.minPrice)} per month`
        : request.maxPrice !== null
          ? `up to ${formatPrice(request.maxPrice)} per month`
          : "not specified";
  return [
    "Hello Habirove, I am looking for a PG.",
    `Campus or area: ${request.search.trim() || "not specified"}`,
    `Monthly budget: ${budget}`,
    "Please let me know if you have any relevant information.",
  ].join("\n");
}

export async function openEmailHousingTeam(request: HousingRequest): Promise<void> {
  const subject = "Habirove housing request";
  const body = housingRequestText(request);
  const emailUrl = `mailto:${supportEmail}?${new URLSearchParams({
    subject,
    body,
  }).toString()}`;
  void trackDiscoveryEvent("email_draft_tapped");

  try {
    await Linking.openURL(emailUrl);
  } catch (emailError) {
    console.error("Could not open an email draft:", emailError);
    try {
      await Clipboard.setStringAsync(`${subject}\n\n${body}`);
      Alert.alert(
        "Email app unavailable",
        "We copied the request details. Paste them into an email, or use the Habirove enquiry form.",
        [
          { text: "Open enquiry form", onPress: () => void openEnquiry("housing") },
          { text: "Close", style: "cancel" },
        ],
      );
    } catch (clipboardError) {
      console.error("Could not copy the housing request:", clipboardError);
      Alert.alert(
        "Email app unavailable",
        `Please use the Habirove enquiry form or email ${supportEmail} directly.`,
        [{ text: "Open enquiry form", onPress: () => void openEnquiry("housing") }],
      );
    }
  }
}

export async function openWhatsAppHousing(request: HousingRequest): Promise<void> {
  if (!canContactHousingOnWhatsApp) {
    await openEnquiry("housing");
    return;
  }
  const url = `https://wa.me/${supportWhatsApp}?text=${encodeURIComponent(housingRequestText(request))}`;
  try {
    await openBrowserAsync(url, { toolbarColor: THEME.primary });
  } catch (error) {
    console.error("Could not open WhatsApp housing contact:", error);
    Alert.alert(
      "Could not open WhatsApp",
      "You can use the Habirove enquiry form instead.",
      [{ text: "Open enquiry form", onPress: () => void openEnquiry("housing") }],
    );
  }
}
