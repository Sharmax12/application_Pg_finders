import { useState } from "react";
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { comparisonCosts, money, parseEstimate, COMPARE_LIMIT, type ExtraCost } from "../lib/comparison";
import { useCompareStore, type CompareEntry } from "../store/compareStore";

const extraFields: { key: ExtraCost; label: string }[] = [
  { key: "food", label: "Extra food / month" },
  { key: "electricity", label: "Electricity / month" },
  { key: "laundry", label: "Laundry / month" },
  { key: "other", label: "Other recurring costs" },
];

function comparisonRows(entry: CompareEntry): string[] {
  const { property, estimates } = entry;
  const costs = comparisonCosts(property, estimates);
  return [
    money(costs.rent), money(costs.deposit), money(costs.rentAndDeposit),
    property.room_type ? property.room_type.replace(/_/g, " ") : "Not specified",
    property.food_included === true ? "Included" : property.food_included === false ? "Not included" : "Not specified",
    property.gender_preference === "any" ? "Any" : property.gender_preference || "Not specified",
    property.city || "Not specified",
    property.available_from || "Not specified",
    Array.isArray(property.amenities) && property.amenities.length ? property.amenities.join(", ") : "Not specified",
  ];
}
const labels = ["Monthly rent", "Security deposit", "Rent + deposit", "Room type", "Food", "Resident preference", "City", "Available from", "Amenities"];

export default function CompareTray() {
  const entries = useCompareStore((state) => state.entries);
  const remove = useCompareStore((state) => state.remove);
  const clear = useCompareStore((state) => state.clear);
  const setEstimate = useCompareStore((state) => state.setEstimate);
  const [visible, setVisible] = useState(false);
  const close = () => setVisible(false);
  if (entries.length === 0 && !visible) return null;

  return (
    <>
      {entries.length > 0 && (
        <View className="mx-4 mb-2 flex-row items-center gap-2 rounded-2xl bg-[#173d32] p-3">
          <View className="flex-1">
            <Text className="font-bold text-white">Compare stays · {entries.length}/{COMPARE_LIMIT}</Text>
            <Text className="mt-1 text-xs text-[#f4efe0]">{entries.length < 2 ? "Select one more stay" : "See rent, deposits and living costs"}</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear comparison" onPress={clear} className="px-2 py-3">
            <Text className="text-xs font-semibold text-[#f4efe0]">Clear</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={entries.length < 2} onPress={() => setVisible(true)} className={`rounded-xl bg-[#f4efe0] px-3 py-3 ${entries.length < 2 ? "opacity-50" : ""}`}>
            <Text className="font-bold text-[#173d32]">Compare</Text>
          </TouchableOpacity>
        </View>
      )}
      <Modal visible={visible} animationType="slide" onRequestClose={close}>
        <SafeAreaView className="flex-1 bg-white">
          <View className="flex-row items-center justify-between border-b border-gray-200 px-4 py-3">
            <View className="flex-1">
              <Text className="text-xl font-bold text-[#173d32]">Habirove Compare</Text>
              <Text className="text-xs text-gray-600">{entries.length} shortlisted stays</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" onPress={close} className="rounded-lg bg-[#f4efe0] p-3">
              <Text className="font-semibold text-[#173d32]">Done</Text>
            </TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <Text className="mb-3 text-sm leading-5 text-gray-600">
              Compare listing information captured when selected. Confirm prices and availability with the property manager. Swipe sideways to see every stay.
            </Text>
            {entries.length === 0 ? (
              <Text className="py-8 text-center text-gray-600">No stays selected. Close and add listings to compare.</Text>
            ) : (
              <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator>
                <View>
                  <View className="flex-row bg-[#f4efe0]">
                    <View className="w-32 p-3"><Text className="font-bold text-[#173d32]">Listing details</Text></View>
                    {entries.map(({ property }) => (
                      <View key={property.id} className="w-40 border-l border-white p-3">
                        <Text className="font-bold text-[#173d32]">{property.title}</Text>
                        <TouchableOpacity accessibilityRole="button" accessibilityLabel={`Remove ${property.title}`} onPress={() => remove(property.id)} className="mt-2 py-2">
                          <Text className="text-xs font-semibold text-gray-700">Remove</Text>
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                  {labels.map((label, i) => (
                    <View key={label} className={`flex-row border-b border-gray-100 ${i % 2 === 0 ? "bg-gray-50" : "bg-white"}`}>
                      <View className="w-32 p-3"><Text className="text-xs font-semibold text-gray-700">{label}</Text></View>
                      {entries.map((entry) => (
                        <View key={entry.property.id} className="w-40 border-l border-gray-100 p-3">
                          <Text className="text-sm text-gray-900">{comparisonRows(entry)[i]}</Text>
                        </View>
                      ))}
                    </View>
                  ))}
                  <View className="bg-[#173d32] p-3"><Text className="font-bold text-white">Your estimated monthly extras (₹)</Text></View>
                  {extraFields.map(({ key, label }) => (
                    <View key={key} className="flex-row border-b border-gray-100">
                      <View className="w-32 p-3"><Text className="text-xs font-semibold text-gray-700">{label}</Text></View>
                      {entries.map(({ property, estimates }) => {
                        const invalid = estimates[key].trim() !== "" && parseEstimate(estimates[key]) === null;
                        return (
                          <View key={property.id} className="w-40 border-l border-gray-100 p-2">
                            <TextInput
                              accessibilityLabel={`${label} for ${property.title}`}
                              value={estimates[key]}
                              onChangeText={(value) => setEstimate(property.id, key, value)}
                              placeholder="Unknown"
                              keyboardType="decimal-pad"
                              maxLength={12}
                              className={`rounded-lg border p-2 text-gray-900 ${invalid ? "border-red-500" : "border-gray-300"}`}
                            />
                            {invalid && <Text className="text-xs text-red-700">Enter a valid non-negative amount.</Text>}
                          </View>
                        );
                      })}
                    </View>
                  ))}
                  {(["monthly", "firstMonth"] as const).map((key) => (
                    <View key={key} className="flex-row border-b border-white bg-[#f4efe0]">
                      <View className="w-32 p-3"><Text className="font-bold text-[#173d32]">{key === "monthly" ? "Estimated monthly" : "Estimated first month"}</Text></View>
                      {entries.map((entry) => {
                        const cost = comparisonCosts(entry.property, entry.estimates)[key];
                        return <View key={entry.property.id} className="w-40 border-l border-white p-3"><Text className="font-bold text-[#173d32]">{cost === null ? "Incomplete" : money(cost)}</Text></View>;
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}
            <Text className="mt-4 text-xs leading-5 text-gray-600">
              Rent + deposit is only the known upfront subtotal. Enter 0 for costs that are included or do not apply; blank means unknown. Estimates exclude unentered charges, brokerage and other one-time fees. First-month estimate includes the deposit, which may be refundable.
            </Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
