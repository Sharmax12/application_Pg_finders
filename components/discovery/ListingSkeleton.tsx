import { useEffect, useState } from "react";
import { Animated, Easing, View } from "react-native";
import { useReducedMotion } from "./primitives";
import { LAYOUT, MOTION } from "./tokens";

type Props = {
  cardWidth: number;
  gutter: number;
  minHeight: number;
};

export default function ListingSkeleton({
  cardWidth,
  gutter,
  minHeight,
}: Props) {
  const reduceMotion = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (reduceMotion) {
      pulse.setValue(1);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: MOTION.skeletonLowOpacity,
          duration: MOTION.skeletonPulseMs,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: MOTION.skeletonPulseMs,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduceMotion]);

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading Delhi listings"
      accessibilityState={{ busy: true }}
      style={{
        marginHorizontal: -gutter,
        paddingHorizontal: gutter,
        minHeight,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={{
          flexDirection: "row",
          gap: LAYOUT.cardGap,
          opacity: pulse,
        }}
      >
        {[0, 1].map((item) => (
          <View
            key={item}
            style={{ width: cardWidth }}
            className="overflow-hidden rounded-2xl border border-border bg-surface"
          >
            <View className="h-40 bg-mint" />
            <View className="gap-2 p-4">
              <View className="h-4 w-3/4 rounded bg-mint" />
              <View className="h-3 w-1/2 rounded bg-mint" />
              <View className="mt-1 h-5 w-1/3 rounded bg-mint" />
            </View>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
