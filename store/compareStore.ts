import { create } from "zustand";
import type { Property } from "../types/types";
import { COMPARE_LIMIT, emptyEstimates, type Estimates, type ExtraCost } from "../lib/comparison";

export type CompareEntry = { property: Property; estimates: Estimates };

type CompareState = {
  entries: CompareEntry[];
  toggle: (property: Property) => void;
  remove: (id: string) => void;
  clear: () => void;
  setEstimate: (id: string, key: ExtraCost, value: string) => void;
};

export const useCompareStore = create<CompareState>((set) => ({
  entries: [],
  toggle: (property) => set((state) => {
    if (state.entries.some((item) => item.property.id === property.id)) {
      return { entries: state.entries.filter((item) => item.property.id !== property.id) };
    }
    if (property.is_sold || state.entries.length >= COMPARE_LIMIT) return state;
    return { entries: [...state.entries, { property, estimates: emptyEstimates() }] };
  }),
  remove: (id) => set((state) => ({
    entries: state.entries.filter((item) => item.property.id !== id),
  })),
  clear: () => set({ entries: [] }),
  setEstimate: (id, key, value) => set((state) => ({
    entries: state.entries.map((item) => item.property.id === id
      ? { ...item, estimates: { ...item.estimates, [key]: value } }
      : item),
  })),
}));
