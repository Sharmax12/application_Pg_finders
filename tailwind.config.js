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
      colors: {
        primary: "#173D32",
        accent: "#80591E",
        card: "#FFFDF8",
      },
    },
  },

  plugins: [],
};
