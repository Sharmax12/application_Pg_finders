import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { isRoomId } from "./housingLinks";

const key = "habirove.pendingRoomSave";
let memory: string | null = null;

export function afterAuthPath(
  id: unknown,
  returnSaved?: string | string[],
): "/" | `/(root)/(tabs)/saved` | `/property/${string}?resumeSave=1` {
  if (returnSaved === "1" || (Array.isArray(returnSaved) && returnSaved.includes("1"))) {
    return "/(root)/(tabs)/saved";
  }
  return isRoomId(id) ? `/property/${id}?resumeSave=1` : "/";
}

export async function rememberSave(id: string) {
  if (!isRoomId(id)) return;
  const value = JSON.stringify({ id, until: Date.now() + 30 * 60 * 1000 });
  memory = value;
  try {
    if (Platform.OS === "web") globalThis.sessionStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
  } catch { /* The current session still holds the action if storage is unavailable. */ }
}

export async function hasSaveIntent(id: string) {
  try {
    const value = memory ?? (Platform.OS === "web" ? globalThis.sessionStorage.getItem(key) : await SecureStore.getItemAsync(key));
    const intent = value ? JSON.parse(value) : null;
    return intent?.id === id && intent.until > Date.now();
  } catch { return false; }
}

export async function clearSaveIntent() {
  memory = null;
  try {
    if (Platform.OS === "web") globalThis.sessionStorage.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  } catch { /* A replay can only reassert the same save. */ }
}
