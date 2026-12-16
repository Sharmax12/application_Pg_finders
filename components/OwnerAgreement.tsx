import { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { sections } from "../lib/terms";

export default function OwnerAgreement({
  agreed,
  accept,
}: {
  agreed: boolean;
  accept: (b: boolean) => void;
}) {
  const [reading, read] = useState(false);
  return (
    <View className="mb-4 border-y border-border py-3">
      <Text className="text-base leading-6 text-heading">
        No false charges, abusive content or private resident details. We may
        remove listings and suspend publishers.
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ expanded: reading }}
        className="min-h-12 justify-center"
        onPress={() => read(!reading)}
      >
        <Text className="font-semibold text-primary underline">
          {reading ? "Close terms" : "Read Terms of Use"}
        </Text>
      </TouchableOpacity>
      {reading &&
        sections.map(({ heading, paragraphs }) => (
          <View key={heading}>
            <Text className="mb-2 text-base font-bold text-primary">
              {heading}
            </Text>
            {paragraphs.map((text, i) => (
              <Text key={i} className="mb-2 text-sm leading-5 text-secondary">
                {text}
              </Text>
            ))}
          </View>
        ))}
      <TouchableOpacity
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
        className="min-h-12 flex-row items-center gap-3"
        onPress={() => accept(!agreed)}
      >
        <Text className="text-xl font-bold text-primary">
          {agreed ? "☑" : "☐"}
        </Text>
        <Text className="flex-1 text-base font-semibold text-primary">
          I agree to the Terms of Use and have permission to share this listing.
        </Text>
      </TouchableOpacity>
    </View>
  );
}
