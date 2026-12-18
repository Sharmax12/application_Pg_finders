import { Platform, type ViewStyle } from "react-native";

export const SPACE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const LAYOUT = {
  maxColumn: 600,
  gutter: 20,
  cardMaxWidth: 344,
  cardGap: SPACE.md,
  cardColumnShare: 0.82,
  skeletonHeight: 260,
} as const;

export const COLUMN: ViewStyle = {
  maxWidth: LAYOUT.maxColumn,
  width: "100%",
  alignSelf: "center",
};

export const DISPLAY_FONT =
  Platform.select({ ios: "Georgia", android: "serif", default: "serif" }) ??
  "serif";

export const TYPE = {
  display: "text-[32px] leading-[40px] font-bold",
  title: "text-2xl font-bold",
  subtitle: "text-xl font-bold",
  body: "text-base leading-6",
  caption: "text-sm leading-5",
} as const;

export const MAX_FONT_SCALE = { chrome: 1.2, display: 1.3 } as const;

export const MOTION = {
  skeletonPulseMs: 800,
  skeletonLowOpacity: 0.55,
} as const;

export const ON_PRIMARY_BORDER = "rgba(255,255,255,0.5)";

export const QUICK_AREAS = ["NSUT Dwarka", "Dwarka", "Kakrola"] as const;
