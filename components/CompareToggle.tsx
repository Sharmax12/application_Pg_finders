import { Text, TouchableOpacity } from "react-native";
import { COMPARE_LIMIT } from "../lib/comparison";
import { useCompareStore } from "../store/compareStore";
import type { Property } from "../types/types";

export default function CompareToggle({ property }: { property: Property }) {
  const selected = useCompareStore((state) => state.entries.some((item) => item.property.id === property.id));
  const full = useCompareStore((state) => state.entries.length >= COMPARE_LIMIT);
  const toggle = useCompareStore((state) => state.toggle);
  const disabled = !selected && (full || property.is_sold);
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={`${selected ? "Remove from comparison" : "Add to comparison"}: ${property.title}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={() => toggle(property)}
      className={`min-h-11 items-center justify-center rounded-lg px-2 py-2 ${selected ? "bg-[#173d32]" : "bg-[#f4efe0]"} ${disabled ? "opacity-40" : ""}`}
    >
      <Text className={`text-xs font-semibold ${selected ? "text-white" : "text-[#173d32]"}`}>
        {selected ? "Added ✓" : "Compare +"}
      </Text>
    </TouchableOpacity>
  );
}
