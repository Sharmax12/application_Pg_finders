import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { isRoomId } from "./housingLinks";

const key = "habirove.pendingRoomSave";
let memory: string | null = null;

type SearchParam = string | string[] | undefined;

function hasFlag(value: SearchParam) {
  return value === "1" || (Array.isArray(value) && value.includes("1"));
}

function firstValue(value: SearchParam) {
  return Array.isArray(value) ? value[0] : value;
}

function isMealPlanId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export function afterAuthPath(
  id: unknown,
  returnSaved?: SearchParam,
  returnMeals?: SearchParam,
  mealPlan?: SearchParam,
):
  | "/"
  | `/(root)/(tabs)/saved`
  | `/(root)/(tabs)/meals`
  | `/(root)/(tabs)/meals?plan=${string}&subscribe=1`
  | `/property/${string}?resumeSave=1` {
  if (hasFlag(returnSaved)) {
    return "/(root)/(tabs)/saved";
  }

  if (hasFlag(returnMeals)) {
    const planId = firstValue(mealPlan);
    return isMealPlanId(planId)
      ? `/(root)/(tabs)/meals?plan=${planId}&subscribe=1`
      : "/(root)/(tabs)/meals";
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
