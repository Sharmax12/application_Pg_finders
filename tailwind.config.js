const colors = require("./lib/theme.json");

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      borderRadius: {
        xl: "14px",
        "2xl": "18px",
        "3xl": "20px",
      },
      colors: {
        primary: colors.primary,
        canvas: colors.canvas,
        surface: colors.surface,
        card: colors.surface,
        heading: colors.heading,
        body: colors.body,
        secondary: colors.secondary,
        mint: colors.mint,
        accent: colors.accent,
        border: colors.border,
        "on-primary": colors.onPrimary,
        "accent-wash": colors.accentWash,
        danger: colors.danger,
        "danger-surface": colors.dangerSurface,
        "danger-border": colors.dangerBorder,
      },
      fontFamily: {
        editorial: ["Georgia", "serif"],
      },
    },
  },

  plugins: [],
};
