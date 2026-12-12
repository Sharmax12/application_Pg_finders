import { create } from "zustand";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import type { Property } from "../types/types";
import { useCompareStore } from "./compareStore";

type Source = Pick<Property, "id" | "publisher_key">;
export const sourceKey = (p: Source) =>
  p.publisher_key ? "publisher." + p.publisher_key : "room." + p.id;
export const hidden = (p: Source, keys: string[]) =>
  keys.includes(sourceKey(p)) || keys.includes("room." + p.id);
const name = "habirove.hidden.v1";
type State = { keys: string[]; ready: boolean };
export const useHidden = create<State>(() => ({ keys: [], ready: false }));
let loading: Promise<void> | null = null;
export function readHidden() {
  return (loading ??= (async () => {
    try {
      const raw =
        Platform.OS === "web"
          ? globalThis.localStorage.getItem(name)
          : await SecureStore.getItemAsync(name);
      const keys: unknown = JSON.parse(raw || "[]");
      if (Array.isArray(keys) && keys.every((v) => typeof v === "string"))
        useHidden.setState({ keys });
    } catch {
      /* Keep session-only controls usable if device storage is unavailable. */
    } finally {
      useHidden.setState({ ready: true });
    }
  })());
}
let writing = Promise.resolve();
export async function changeHidden(source?: Source) {
  await readHidden();
  const key = source && sourceKey(source);
  const keys = key ? [...new Set([...useHidden.getState().keys, key])] : [];
  useHidden.setState({ keys });
  const tray = useCompareStore.getState();
  tray.entries.forEach(({ property }) => {
    if (hidden(property, keys)) tray.remove(property.id);
  });
  const job = writing.then(async () => {
    if (Platform.OS === "web")
      globalThis.localStorage.setItem(name, JSON.stringify(keys));
    else await SecureStore.setItemAsync(name, JSON.stringify(keys));
  });
  writing = job.catch(() => {});
  return job;
}
