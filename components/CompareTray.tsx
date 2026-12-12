import { useState } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { brand } from "../src/brand";
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { quoteDecision, comparisonCosts, estimateLabel, money, parseEstimate, COMPARE_LIMIT, type ExtraCost } from "../lib/comparison";
import { useCompareStore, type CompareEntry } from "../store/compareStore";

const extraFields: { key: ExtraCost; label: string }[] = [
  { key: "food", label: "Extra food / month" },
  { key: "electricity", label: "Electricity / month" },
  { key: "laundry", label: "Laundry / month" },
  { key: "other", label: "Travel and other costs" },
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
const labels = ["Monthly rent", "Security deposit", "Rent + deposit", "Room type", "Meals in rent", "Resident preference", "City", "Available from", "Amenities"];

export default function CompareTray() {
  const entries = useCompareStore((state) => state.entries);
  const remove = useCompareStore((state) => state.remove);
  const clear = useCompareStore((state) => state.clear);
  const setEstimate = useCompareStore((state) => state.setEstimate);
  const [visible, setVisible] = useState(false);
  const close = () => setVisible(false);
  const totals = entries.map(entry => ({
    id: entry.property.id,
    title: entry.property.title,
    costs: comparisonCosts(entry.property, entry.estimates),
    missing: extraFields.filter(({ key }) => !entry.estimates[key].trim()).map(({ label }) => label.replace(" / month", "").toLowerCase()),
  }));
  // Only rank when every selected stay has a complete monthly estimate.
  const decision = quoteDecision(totals);
  const allComplete = totals.length >= 2 && totals.every(item => item.costs.monthly !== null);
  const lowestMonthly = allComplete ? Math.min(...totals.map(item => item.costs.monthly!)) : null;
  if (entries.length === 0 && !visible) return null;

  return (
    <>
      {entries.length > 0 && (
        <View className="mx-4 mb-2 flex-row items-center gap-2 rounded-2xl bg-[#173d32] p-3">
          <View className="flex-1">
            <Text className="font-bold text-white">Habirove Compare · {entries.length}/{COMPARE_LIMIT}</Text>
            <Text className="mt-1 text-xs text-[#F5F0E6]">{entries.length < 2 ? "Select one more stay" : "See estimated monthly and upfront costs"}</Text>
          </View>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Clear comparison" onPress={clear} className="min-h-12 min-w-12 justify-center px-2 py-3">
            <Text className="text-xs font-semibold text-[#F5F0E6]">Clear</Text>
          </TouchableOpacity>
          <TouchableOpacity accessibilityRole="button" disabled={entries.length < 2} onPress={() => setVisible(true)} className={`min-h-12 justify-center rounded-xl bg-[#F5F0E6] px-3 py-3 ${entries.length < 2 ? "opacity-50" : ""}`}>
            <Text className="font-bold text-[#173d32]">Compare</Text>
          </TouchableOpacity>
        </View>
      )}
      <Modal visible={visible} animationType="slide" onRequestClose={close}>
        <SafeAreaView className="flex-1 bg-[#FBF9F4]">
          <View className="flex-row items-center justify-between border-b border-[#E2DBCD] px-4 py-3">
            <View className="flex-1">
              <Text className="text-xl font-bold text-[#173d32]">Habirove Compare</Text>
              <Text className="text-xs text-[#65716A]">{entries.length} shortlisted stays</Text>
            </View>
            <TouchableOpacity accessibilityRole="button" onPress={close} className="min-h-12 justify-center rounded-lg bg-[#F5F0E6] p-3">
              <Text className="font-semibold text-[#173d32]">Done</Text>
            </TouchableOpacity>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <Text className="mb-3 text-sm leading-5 text-[#46564D]">
              Compare the same charges for every room. Confirm the figures with the property manager before you visit.
            </Text>
            {entries.length > 0 && (
              <View className="mb-5 gap-3 rounded-3xl bg-[#173D32] p-5">
                <Text className="text-xs font-bold tracking-widest text-[#E6C37B]">COST OF LIVING</Text>
                <Text accessibilityRole="header" className="text-2xl font-bold text-[#FFFDF8]">Your move-in budget</Text>
                <Text className="text-sm leading-5 text-[#F5F0E6]">Use 0 for included charges. Leave unknowns blank. Add your return fare to the campus gate under travel.</Text>
                {!!decision && <Text accessibilityLiveRegion="polite" className="text-base font-semibold leading-6 text-white">{decision}</Text>}
                {totals.map(item => (
                  <View key={item.id} className="gap-2 rounded-2xl bg-[#FFFDF8] p-4">
                    <Text className="text-base font-bold text-[#162D26]" numberOfLines={2}>{item.title}</Text>
                    {!decision && lowestMonthly !== null && item.costs.monthly === lowestMonthly && (
                      <View className="flex-row items-center gap-1"><Ionicons name="checkmark-circle-outline" color={brand.colors.forest} size={16} /><Text className="text-xs font-semibold text-[#173D32]">Lowest estimated monthly cost{totals.filter(t => t.costs.monthly === lowestMonthly).length > 1 ? " (tie)" : ""}</Text></View>
                    )}
                    <View className="flex-row gap-2">
                      <View className="flex-1 rounded-xl bg-[#F5F0E6] p-3"><Text className="text-xs text-[#65716A]">Estimated monthly</Text><Text className="mt-1 text-lg font-bold text-[#173D32]">{estimateLabel(item.costs)}</Text></View>
                      <View className="flex-1 rounded-xl bg-[#F5F0E6] p-3"><Text className="text-xs text-[#65716A]">First month + deposit</Text><Text className="mt-1 text-lg font-bold text-[#173D32]">{estimateLabel(item.costs, true)}</Text></View>
                    </View>
                    <Text className="text-sm leading-5 text-[#46564D]">
                      {item.costs.invalid ? "Check the highlighted amounts." : item.missing.length ? "Still to check — " + item.missing.join(", ") + "." : "Monthly extras entered."}
                      {item.costs.deposit === null ? " Deposit unknown." : " Deposit " + money(item.costs.deposit) + "."}
                    </Text>
                  </View>
                ))}
                {!allComplete && totals.length >= 2 && <Text className="text-xs leading-5 text-[#F5F0E6]">Complete all monthly estimates to identify the lowest estimated monthly cost.</Text>}
              </View>
            )}
            <Text className="mb-2 text-lg font-bold text-[#162D26]">Side-by-side details</Text>
            <Text className="mb-3 text-xs text-[#65716A]">Swipe horizontally to view every selected stay and edit costs.</Text>
            {entries.length === 0 ? (
              <Text className="py-8 text-center text-[#46564D]">No stays selected. Close and add listings to compare.</Text>
            ) : (
              <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator>
                <View>
                  <View className="flex-row bg-[#F5F0E6]">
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
                    <View key={label} className={`flex-row border-b border-[#E2DBCD] ${i % 2 === 0 ? "bg-[#FBF9F4]" : "bg-[#FFFDF8]"}`}>
                      <View className="w-32 p-3"><Text className="text-xs font-semibold text-gray-700">{label}</Text></View>
                      {entries.map((entry) => (
                        <View key={entry.property.id} className="w-40 border-l border-[#E2DBCD] p-3">
                          <Text className="text-sm text-[#162D26]">{comparisonRows(entry)[i]}</Text>
                        </View>
                      ))}
                    </View>
                  ))}
                  <View className="bg-[#173d32] p-3"><Text className="font-bold text-white">Your estimated monthly extras (₹)</Text></View>
                  {extraFields.map(({ key, label }) => (
                    <View key={key} className="flex-row border-b border-[#E2DBCD]">
                      <View className="w-32 p-3"><Text className="text-xs font-semibold text-gray-700">{label}</Text></View>
                      {entries.map(({ property, estimates }) => {
                        const invalid = estimates[key].trim() !== "" && parseEstimate(estimates[key]) === null;
                        return (
                          <View key={property.id} className="w-40 border-l border-[#E2DBCD] p-2">
                            <TextInput
                              accessibilityLabel={`${label} for ${property.title}`}
                              value={estimates[key]}
                              onChangeText={(value) => setEstimate(property.id, key, value)}
                              placeholder="Unknown"
                              placeholderTextColor="#65716A"
                              keyboardType="decimal-pad"
                              maxLength={12}
                              className={`min-h-12 rounded-lg border p-2 text-[#162D26] ${invalid ? "border-red-500" : "border-gray-300"}`}
                            />
                            {invalid && <Text className="text-xs text-red-700">Enter ₹0–₹1 crore, up to 2 decimals.</Text>}
                          </View>
                        );
                      })}
                    </View>
                  ))}
                  {(["monthly", "firstMonth"] as const).map((key) => (
                    <View key={key} className="flex-row border-b border-white bg-[#F5F0E6]">
                      <View className="w-32 p-3"><Text className="font-bold text-[#173d32]">{key === "monthly" ? "Estimated monthly" : "Estimated first month"}</Text></View>
                      {entries.map((entry) => {
                        const costs = comparisonCosts(entry.property, entry.estimates);
                        return <View key={entry.property.id} className="w-40 border-l border-white p-3"><Text className="font-bold text-[#173d32]">{estimateLabel(costs, key === "firstMonth")}</Text></View>;
                      })}
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}
            <Text className="mt-4 text-xs leading-5 text-[#46564D]">
              Rent + deposit is only the known upfront subtotal. Enter 0 for costs that are included or do not apply; blank means unknown. Estimates exclude unentered charges, brokerage and other one-time fees. First-month estimate includes the deposit, which may be refundable.
            </Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}
