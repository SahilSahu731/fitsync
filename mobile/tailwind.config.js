/** @type {import('tailwindcss').Config} */
module.exports = {
  content: {
    relative: true,
    files: ["./src/**/*.{js,jsx,ts,tsx}"],
  },
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        sans: ["GoogleSans_400Regular"],
        "sans-medium": ["GoogleSans_500Medium"],
        "sans-semibold": ["GoogleSans_600SemiBold"],
        "sans-bold": ["GoogleSans_700Bold"],
        display: ["BarlowCondensed_700Bold"],
        "display-heavy": ["BarlowCondensed_800ExtraBold"],
        "display-italic": ["BarlowCondensed_800ExtraBold_Italic"],
        "display-black": ["BarlowCondensed_900Black_Italic"],
      },
      colors: {
        bg: "#000000",
        panel: "#111311",
        elevated: "#1B1E1B",
        border: "#2A2E29",
        brand: "#C5F460",
        "brand-deep": "#8CC32E",
        "brand-ink": "#0B1400",
        ink: "#FFFFFF",
        muted: "#A3A3A3",
        subtle: "#6E736C",
        amber: "#FFC83D",
        teal: "#5EEAD4",
        violet: "#8C9BFF",
        coral: "#FF7A59",
        danger: "#FF5A5F",
      },
      borderRadius: {
        card: "28px",
      },
    },
  },
  plugins: [],
};
