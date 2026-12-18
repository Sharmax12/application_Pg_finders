import Ionicons from "@expo/vector-icons/Ionicons";
import { useEffect, useState, type ComponentProps } from "react";
import { AccessibilityInfo, Image, Pressable, Text } from "react-native";

export function DecorativeIcon(props: ComponentProps<typeof Ionicons>) {
  return (
    <Ionicons
      {...props}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

type TextLinkProps = {
  label: string;
  onPress: () => void;
  role?: "link" | "button";
  tone?: "primary" | "muted";
  className?: string;
};

export function TextLink({
  label,
  onPress,
  role = "link",
  tone = "primary",
  className = "",
}: TextLinkProps) {
  const textClass =
    tone === "muted"
      ? "text-sm text-secondary underline"
      : "text-base font-semibold text-primary underline";

  return (
    <Pressable
      accessibilityRole={role}
      onPress={onPress}
      className={`min-h-12 justify-center active:opacity-70 ${className}`}
    >
      <Text className={textClass}>{label}</Text>
    </Pressable>
  );
}

const BRAND_ICON = require("../../assets/images/habirove-icon.png");

export function BrandMark({ size }: { size: number }) {
  return (
    <Image
      source={BRAND_ICON}
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
      }}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no"
    />
  );
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduced(enabled);
      })
      .catch((error: unknown) => {
        console.error("Could not read the reduced-motion preference:", error);
      });
    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return reduced;
}
