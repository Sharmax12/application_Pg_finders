import { useState } from "react";
import {
  Text,
  TouchableOpacity,
  TextInput,
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuotes } from "../store/localQuotes";
import { keys, newQuote, fieldCopy, quoteSummary } from "../lib/localBudget";
import { estimateLabel, quoteDecision } from "../lib/comparison";
import { openEnquiry } from "../lib/housingLinks";

export default function QuoteTool() {
  const router = useRouter();
  const { rooms, update } = useQuotes();
  const [i, select] = useState(0);
  const results = rooms.map(quoteSummary);
  const current = results[i];
  const decision = quoteDecision(
    results.map((q, n) => ({ title: n ? "Room B" : "Room A", costs: q.costs })),
  );
  return (
    <SafeAreaView className="flex-1 bg-[#FBF9F4]">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
        >
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/")
            }
            className="min-h-12 justify-center self-start"
          >
            <Text className="font-semibold text-[#173D32] underline">
              Back to housing
            </Text>
          </TouchableOpacity>
          <Text
            accessibilityRole="header"
            className="text-3xl font-bold text-[#162D26]"
          >
            Compare PG quotes
          </Text>
          <Text className="mb-5 mt-2 text-base leading-6 text-[#46564D]">
            Use your own numbers in rupees. Enter 0 for included costs and leave
            unknowns blank.
          </Text>
          <View className="rounded-2xl bg-[#173D32] p-4">
            {results.map(({ costs, errors }, n) => (
              <View key={n} className="mb-3">
                <Text className="text-base font-bold text-[#E6C37B]">
                  {n ? "Room B" : "Room A"}
                </Text>
                {errors.length ? (
                  <Text className="text-white">
                    Check {fieldCopy[errors[0]].toLowerCase()}
                  </Text>
                ) : costs.rent === null ? (
                  <Text className="text-white">Add rent to start</Text>
                ) : (
                  <>
                    <Text className="mt-1 text-xl font-bold text-white">
                      {estimateLabel(costs)} monthly
                    </Text>
                    <Text className="text-sm leading-5 text-[#F5F0E6]">
                      First month + deposit · {estimateLabel(costs, true)}
                    </Text>
                  </>
                )}
              </View>
            ))}
            {!!decision && (
              <Text
                accessibilityLiveRegion="polite"
                className="border-t border-[#82958D] pt-3 text-base font-semibold leading-6 text-white"
              >
                {decision}
              </Text>
            )}
          </View>
          <View className="my-4 flex-row gap-2">
            {["Room A", "Room B"].map((v, j) => (
              <TouchableOpacity
                key={v}
                accessibilityRole="button"
                accessibilityState={{ selected: i === j }}
                onPress={() => select(j)}
                className={
                  i === j
                    ? "min-h-12 flex-1 items-center justify-center rounded-lg bg-[#173D32]"
                    : "min-h-12 flex-1 items-center justify-center rounded-lg border border-[#85928B]"
                }
              >
                <Text
                  className={
                    i === j
                      ? "font-bold text-white"
                      : "font-semibold text-[#173D32]"
                  }
                >
                  {v}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {!!current.missing.length && (
            <Text className="mb-2 text-sm leading-5 text-[#80591E]">
              Still to check — {current.missing.join(", ")}.
            </Text>
          )}
          {keys.map((k) => (
            <View key={k} className="mb-2">
              <View className="flex-row items-center gap-3">
                <Text className="flex-1 text-base text-[#162D26]">
                  {fieldCopy[k]}
                </Text>
                <TextInput
                  inputMode="decimal"
                  accessibilityLabel={
                    (i ? "Room B " : "Room A ") + fieldCopy[k]
                  }
                  placeholder="Unknown"
                  maxLength={12}
                  value={rooms[i][k]}
                  onChangeText={(value) =>
                    update(i, { ...rooms[i], [k]: value })
                  }
                  placeholderTextColor="#58685E"
                  className="min-h-12 w-[42%] rounded-lg border border-[#89978F] bg-white px-3 text-right text-base text-[#162D26]"
                />
              </View>
              {current.errors.includes(k) && (
                <Text
                  accessibilityLiveRegion="polite"
                  className="text-sm text-red-800"
                >
                  Enter ₹0 to ₹1 crore with up to 2 decimals.
                </Text>
              )}
            </View>
          ))}
          <Text className="mt-3 text-sm leading-5 text-[#46564D]">
            Include the return fare to your campus or workplace. Check deposit
            deductions and one-time fees separately. Quotes stay in memory for
            this session.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => update(i, newQuote())}
            className="min-h-12 justify-center"
          >
            <Text className="font-semibold text-[#80591E] underline">
              Clear this room
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => void openEnquiry("housing")}
            className="mt-3 min-h-14 items-center justify-center rounded-xl bg-[#173D32] px-3"
          >
            <Text className="font-bold text-white">Ask about a Delhi PG</Text>
          </TouchableOpacity>
          <Text className="mt-2 text-sm text-[#46564D]">
            Your quote won’t be shared. Choose a budget range on the enquiry
            form.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
