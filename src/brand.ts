import { COLORS } from "../lib/theme";

export const brand = {
  name: "Habirove",
  headline: "Find your place.\nLive better.",
  tagline: "Beyond accommodation. Better everyday living.",
  colors: {
    forest: COLORS.primary,
    deep: COLORS.heading,
    ivory: COLORS.accentWash,
    paper: COLORS.canvas,
    ink: COLORS.heading,
    muted: COLORS.secondary,
    gold: COLORS.accent,
    lightGold: COLORS.onPrimary,
    line: COLORS.border,
    white: COLORS.surface,
  },
  radius: { card: 20, button: 14 },
} as const;
